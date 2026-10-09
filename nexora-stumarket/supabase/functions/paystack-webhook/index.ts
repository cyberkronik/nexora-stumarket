// Paystack webhook: verifies signature and marks orders as paid.
// Safe to retry: DB-level idempotency (unique payment_reference index +
// row lock + early-return when already paid) guarantees that repeated
// deliveries cannot double-credit an order. This handler additionally
// retries the RPC on *transient* errors with exponential backoff, while
// failing fast on permanent errors (bad signature, reference conflict).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { createHmac } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-paystack-signature",
};

// Errors raised by mark_order_paid that must NOT be retried.
const PERMANENT_ERROR_PATTERNS = [
  /access denied/i,
  /order not found/i,
  /already applied to a different order/i,
];

const isPermanentError = (msg: string) =>
  PERMANENT_ERROR_PATTERNS.some((re) => re.test(msg));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Structured JSON logger — one line per event, easy to query in log search.
type LogLevel = "info" | "warn" | "error";
function log(level: LogLevel, message: string, fields: Record<string, unknown>) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    handler: "paystack-webhook",
    message,
    ...fields,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

async function recordAttempt(
  admin: ReturnType<typeof createClient>,
  row: {
    request_id: string;
    event_type: string;
    reference: string;
    order_id: string | null;
    attempt: number;
    outcome: string;
    http_status?: number | null;
    error_message?: string | null;
    retried: boolean;
    duration_ms?: number | null;
    payload?: unknown;
  },
) {
  try {
    await admin.from("webhook_attempts").insert({
      request_id: row.request_id,
      event_type: row.event_type,
      reference: row.reference || null,
      order_id: row.order_id && /^[0-9a-f-]{36}$/i.test(row.order_id) ? row.order_id : null,
      attempt: row.attempt,
      outcome: row.outcome,
      http_status: row.http_status ?? null,
      error_message: row.error_message ?? null,
      retried: row.retried,
      duration_ms: row.duration_ms ?? null,
      payload: row.payload ?? null,
    });
  } catch (e) {
    log("warn", "failed to persist webhook_attempt", {
      request_id: row.request_id,
      error: (e as Error).message,
    });
  }
}

async function markOrderPaidWithRetry(
  admin: ReturnType<typeof createClient>,
  ctx: { request_id: string; event_type: string; reference: string; order_id: string },
) {
  const maxAttempts = 4;
  let lastErr: unknown = null;
  let lastAttempt = 0;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    lastAttempt = attempt;
    const startedAt = Date.now();
    const { data, error } = await admin.rpc("mark_order_paid", {
      _order_id: ctx.order_id,
      _reference: ctx.reference,
    });
    const duration_ms = Date.now() - startedAt;

    if (!error) {
      log("info", "mark_order_paid succeeded", {
        ...ctx,
        attempt,
        max_attempts: maxAttempts,
        retried: attempt > 1,
        duration_ms,
        outcome: "success",
      });
      await recordAttempt(admin, {
        ...ctx,
        attempt,
        outcome: "success",
        retried: attempt > 1,
        duration_ms,
        http_status: 200,
      });
      return { data, error: null as null, attempt };
    }

    lastErr = error;
    const msg = error.message ?? String(error);
    const permanent = isPermanentError(msg);

    log(permanent ? "error" : "warn", "mark_order_paid failed", {
      ...ctx,
      attempt,
      max_attempts: maxAttempts,
      retried: attempt > 1,
      duration_ms,
      outcome: permanent ? "permanent_error" : "transient_error",
      will_retry: !permanent && attempt < maxAttempts,
      error: msg,
    });

    await recordAttempt(admin, {
      ...ctx,
      attempt,
      outcome: permanent ? "permanent_error" : "transient_error",
      retried: attempt > 1,
      duration_ms,
      error_message: msg,
      http_status: permanent ? 422 : 503,
    });

    if (permanent) return { data: null, error, attempt };

    if (attempt < maxAttempts) {
      const delay = 250 * 2 ** (attempt - 1);
      await sleep(delay);
    }
  }

  return { data: null, error: lastErr as { message?: string }, attempt: lastAttempt };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405,
      headers: corsHeaders,
    });
  }

  // Stable per-request id so all log lines for one delivery can be grouped.
  const request_id = crypto.randomUUID();
  const receivedAt = Date.now();

  try {
    const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("PAYSTACK_SECRET_KEY is not configured");
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature") ?? "";

    const expected = createHmac("sha512", PAYSTACK_SECRET_KEY)
      .update(rawBody)
      .digest("hex");

    if (expected !== signature) {
      log("warn", "invalid signature", {
        request_id,
        outcome: "invalid_signature",
      });
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const event = JSON.parse(rawBody);
    const event_type: string = event?.event ?? "unknown";
    const reference: string = event?.data?.reference ?? "";
    const order_id: string = event?.data?.metadata?.order_id ?? reference;

    log("info", "webhook received", {
      request_id,
      event_type,
      reference,
      order_id,
    });

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    if (event_type === "charge.success") {
      const { error, attempt } = await markOrderPaidWithRetry(admin, {
        request_id,
        event_type,
        reference,
        order_id,
      });

      if (error) {
        const msg = (error as { message?: string }).message ?? "Unknown error";
        const permanent = isPermanentError(msg);
        const status = permanent ? 422 : 503;
        log("error", "webhook finished with error", {
          request_id,
          event_type,
          reference,
          order_id,
          status,
          total_duration_ms: Date.now() - receivedAt,
          outcome: permanent ? "permanent_error" : "transient_error",
        });
        return new Response(JSON.stringify({ error: msg }), {
          status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      void attempt;
    } else {
      await recordAttempt(admin, {
        request_id,
        event_type,
        reference,
        order_id,
        attempt: 1,
        outcome: "ignored",
        retried: false,
        http_status: 200,
        duration_ms: Date.now() - receivedAt,
        payload: event,
      });
    }

    log("info", "webhook finished", {
      request_id,
      event_type,
      reference,
      order_id,
      status: 200,
      total_duration_ms: Date.now() - receivedAt,
      outcome: "ok",
    });

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    log("error", "unhandled webhook error", {
      request_id,
      total_duration_ms: Date.now() - receivedAt,
      outcome: "exception",
      error: (err as Error).message ?? String(err),
    });
    return new Response(
      JSON.stringify({ error: (err as Error).message ?? "Server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
