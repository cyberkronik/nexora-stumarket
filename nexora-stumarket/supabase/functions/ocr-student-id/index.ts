import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OCR_SPACE_API_KEY = Deno.env.get("OCR_SPACE_API_KEY")!;

const SIGNED_URL_TTL_SECONDS = 300;
const AI_TIMEOUT_MS = 25_000;

interface ReqBody {
  verification_id: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // ------------------------------------------------------------------
    // 1. Require a bearer token. Fail fast if absent.
    // ------------------------------------------------------------------
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json({ error: "unauthorized" }, 401);
    }

    // ------------------------------------------------------------------
    // 2. Identify the caller from their own JWT.
    // ------------------------------------------------------------------
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return json({ error: "unauthorized" }, 401);
    }
    const callerId = userData.user.id;

    // ------------------------------------------------------------------
    // 3. Parse body — only verification_id is accepted.
    // ------------------------------------------------------------------
    const { verification_id } = (await req.json().catch(() => ({}))) as ReqBody;
    if (!verification_id || typeof verification_id !== "string") {
      return json({ error: "verification_id required" }, 400);
    }

    // ------------------------------------------------------------------
    // 4. Load the row with the USER-scoped client first.
    // ------------------------------------------------------------------
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    let row:
      | {
          id: string;
          user_id: string;
          id_front_path: string | null;
          ocr_status: string | null;
        }
      | null = null;

    const { data: ownRow } = await userClient
      .from("seller_verifications")
      .select("id, user_id, id_front_path, ocr_status")
      .eq("id", verification_id)
      .maybeSingle();

    if (ownRow) {
      row = ownRow;
    } else {
      // Not the caller's row — allow admins only.
      const { data: prof } = await admin
        .from("profiles")
        .select("role")
        .eq("id", callerId)
        .maybeSingle();

      if (prof?.role !== "admin") {
        return json({ error: "not found" }, 404);
      }

      const { data: anyRow, error: adminErr } = await admin
        .from("seller_verifications")
        .select("id, user_id, id_front_path, ocr_status")
        .eq("id", verification_id)
        .maybeSingle();

      if (adminErr || !anyRow) return json({ error: "not found" }, 404);
      row = anyRow;
    }

    if (!row) return json({ error: "not found" }, 404);

    if (!row.id_front_path) {
      await admin
        .from("seller_verifications")
        .update({ ocr_status: "failed" })
        .eq("id", row.id);
      return json({ error: "no image on file" }, 400);
    }

    // ------------------------------------------------------------------
    // 5. Idempotency: skip if OCR is already running or done.
    // ------------------------------------------------------------------
    if (row.ocr_status === "processing" || row.ocr_status === "done") {
      return json({ ok: true, skipped: true, ocr_status: row.ocr_status });
    }

    const { data: claimed } = await admin
      .from("seller_verifications")
      .update({ ocr_status: "processing" })
      .eq("id", row.id)
      .in("ocr_status", ["pending", "failed", null] as any)
      .select("id")
      .maybeSingle();

    if (!claimed) {
      return json({ ok: true, skipped: true });
    }

    // ------------------------------------------------------------------
    // 6. Sign the image URL. Path comes from the DB row, never the client.
    // ------------------------------------------------------------------
    const { data: signed, error: sErr } = await admin.storage
      .from("student-ids")
      .createSignedUrl(row.id_front_path, SIGNED_URL_TTL_SECONDS);

    if (sErr || !signed?.signedUrl) {
      await admin
        .from("seller_verifications")
        .update({ ocr_status: "failed" })
        .eq("id", row.id);
      return json({ error: "image unavailable" }, 500);
    }

    // ------------------------------------------------------------------
    // 7. Call OCR.space with the signed URL.
    // ------------------------------------------------------------------
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    let aiRes: Response;
    try {
      aiRes = await fetch("https://api.ocr.space/parse/image", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "apikey": OCR_SPACE_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: signed.signedUrl,
          language: "eng",
          isOverlayRequired: false,
          OCREngine: 2,
          scale: true,
          isTable: false,
          detectOrientation: true,
        }),
      });
    } catch (err) {
      console.error("OCR.space fetch failed", err);
      await admin
        .from("seller_verifications")
        .update({ ocr_status: "failed" })
        .eq("id", row.id);
      return json({ error: "ocr failed" }, 502);
    } finally {
      clearTimeout(timeoutId);
    }

    if (!aiRes.ok) {
      const t = await aiRes.text();
      console.error("OCR.space error", aiRes.status, t);
      await admin
        .from("seller_verifications")
        .update({ ocr_status: "failed" })
        .eq("id", row.id);
      return json({ error: "ocr failed" }, 502);
    }

    // ------------------------------------------------------------------
    // 8. Parse and persist.
    // ------------------------------------------------------------------
    const aiJson = await aiRes.json();

    // OCR.space returns the extracted text in ParsedResults[0].ParsedText
    const parsedText = aiJson?.ParsedResults?.[0]?.ParsedText ?? "";
    const raw = String(parsedText).trim();

    // Try to extract a student number from the OCR'd text.
    // UFS student numbers are typically 10 digits (e.g., 2021709759).
    const studentNumberMatch = raw.match(/\b(20\d{8})\b/);
    const extractedStudentNumber = studentNumberMatch ? studentNumberMatch[1] : "";

    // For the full name, we take the first non-empty line that doesn't look like
    // a student number or a date.
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 2);

    const extractedName =
      lines
        .find(
          (l) =>
            !/^\d+$/.test(l) && // not just digits
            !/\d{4,}/.test(l) && // no long digit sequences (student numbers)
            !/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(l), // not a date
        )
        ?.slice(0, 200) ?? "";

    const finalStatus =
      extractedName || extractedStudentNumber ? "done" : "failed";

    await admin
      .from("seller_verifications")
      .update({
        extracted_name: extractedName,
        extracted_student_number: extractedStudentNumber,
        ocr_status: finalStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);

    return json({
      ok: true,
      extracted_name: extractedName,
      extracted_student_number: extractedStudentNumber,
      ocr_status: finalStatus,
      raw_text: raw, // include for debugging — remove in production if desired
    });
  } catch (e) {
    console.error("ocr-student-id error", e);
    return json({ error: "internal" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}