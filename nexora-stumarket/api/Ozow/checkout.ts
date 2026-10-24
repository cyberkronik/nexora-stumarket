// api/ozow/checkout.ts

export default async function handler(request: Request) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { 
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    
    // 1. GET TOKEN
    const tokenResponse = await fetch("https://one.ozow.com/v1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.OZOW_CLIENT_ID || "",
        client_secret: process.env.OZOW_CLIENT_SECRET || "",
        scope: "payments",
        grant_type: "client_credentials",
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      return new Response(JSON.stringify({ error: `Ozow Auth failed: ${errText}` }), { 
        status: 500, headers: { "Content-Type": "application/json" } 
      });
    }

    const { access_token } = await tokenResponse.json();

    // 2. CREATE PAYMENT
    const paymentResponse = await fetch("https://one.ozow.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${access_token}`, 
      },
      body: JSON.stringify({
        siteCode: process.env.OZOW_SITE_CODE,
        amount: { currency: "ZAR", value: body.amount },
        merchantReference: body.reference,
        beneficiaryReference: "NexoraMarket",
        returnUrl: "https://nexora-studentsmarket.vercel.app/order-confirmation",
      }),
    });

    const paymentData = await paymentResponse.json();

    if (!paymentResponse.ok) {
      return new Response(JSON.stringify({ error: paymentData.message || "Failed to create payment" }), { 
        status: 500, headers: { "Content-Type": "application/json" } 
      });
    }

    // 3. RETURN URL
    return new Response(JSON.stringify({ url: paymentData.url }), { 
      status: 200, headers: { "Content-Type": "application/json" } 
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message || "Internal server error" }), { 
      status: 500, headers: { "Content-Type": "application/json" } 
    });
  }
}