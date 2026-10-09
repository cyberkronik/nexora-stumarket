// Paystack: initialize a transaction and create a pending order
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("PAYSTACK_SECRET_KEY is not configured");
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use the caller's JWT so RLS + auth.uid() work in create_pending_order
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const productId = body?.productId;
    const rawCallbackUrl = body?.callbackUrl;
    if (!productId || typeof productId !== "string") {
      return new Response(JSON.stringify({ error: "productId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ----------------------------------------------------------------
    // COD guard: if this product already has an active Cash-on-Delivery
    // order, reject Paystack initialization. The buyer should not be
    // able to pay by card once a COD order is in flight.
    // ----------------------------------------------------------------
    const { data: activeCodOrder } = await supabase
      .from("orders")
      .select("id, order_code, status")
      .eq("product_id", productId)
      .eq("payment_method", "cod")
      .in("status", ["pending", "confirmed"])
      .limit(1)
      .maybeSingle();

    if (activeCodOrder) {
      return new Response(
        JSON.stringify({
          error:
            "This item has an active Cash on Delivery order and cannot be paid by card. Cancel the COD order first.",
        }),
        {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Validate the post-payment return URL: only allow same-origin URLs
    // (matching the request's Origin/Referer) or the known app domains.
    const ALLOWED_HOSTS = new Set([
      "nexora-studentsmarket.vercel.app",
      "localhost",
      "127.0.0.1",
    ]);
    const requestOrigin = req.headers.get("Origin") ??
      req.headers.get("Referer") ?? "";
    let requestHost: string | null = null;
    try {
      requestHost = new URL(requestOrigin).hostname;
    } catch {
      requestHost = null;
    }

    let callbackUrl: string | undefined;
    if (typeof rawCallbackUrl === "string" && rawCallbackUrl) {
      try {
        const parsed = new URL(rawCallbackUrl);
        const isAllowed =
          parsed.protocol === "https:" &&
          (ALLOWED_HOSTS.has(parsed.hostname) ||
            parsed.hostname.endsWith(".vercel.app") ||
            (requestHost !== null && parsed.hostname === requestHost));
        if (isAllowed) {
          callbackUrl = parsed.toString();
        } else {
          console.warn("Rejected untrusted callbackUrl host:", parsed.hostname);
        }
      } catch {
        console.warn("Rejected unparseable callbackUrl");
      }
    }

    // Create pending order via SECURITY DEFINER RPC
    const { data: order, error: orderErr } = await supabase.rpc(
      "create_pending_order",
      { _product_id: productId },
    );
    if (orderErr || !order) {
      console.error("create_pending_order error:", orderErr);
      return new Response(
        JSON.stringify({ error: orderErr?.message ?? "Could not create order" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Service fee = 5% (matches frontend display)
    const subtotal = Number(order.amount);
    const serviceFee = Math.round(subtotal * 0.05);
    const total = subtotal + serviceFee;
    const amountInKobo = Math.round(total * 100); // Paystack uses minor units

    const initRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: user.email,
          amount: amountInKobo,
          currency: order.currency || "ZAR",
          reference: order.id, // use our order UUID as the Paystack reference
          callback_url: callbackUrl,
          metadata: {
            order_id: order.id,
            product_id: order.product_id,
            buyer_id: user.id,
          },
        }),
      },
    );

    const initData = await initRes.json();
    if (!initRes.ok || !initData?.status) {
      console.error("Paystack init failed:", initData);
      return new Response(
        JSON.stringify({
          error: initData?.message ?? "Paystack initialization failed",
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(
      JSON.stringify({
        authorization_url: initData.data.authorization_url,
        access_code: initData.data.access_code,
        reference: initData.data.reference,
        order_id: order.id,
        order_code: order.order_code,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    console.error("paystack-init error:", err);
    return new Response(
      JSON.stringify({ error: (err as Error).message ?? "Server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});