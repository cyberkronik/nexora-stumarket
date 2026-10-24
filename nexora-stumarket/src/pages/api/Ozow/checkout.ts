// src/pages/api/ozow/checkout.ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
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
      console.error("Token error:", errText);
      return res.status(500).json({ error: `Ozow Auth failed: ${errText}` });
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
        amount: { currency: "ZAR", value: req.body.amount },
        merchantReference: req.body.reference,
        beneficiaryReference: "NexoraMarket",
        returnUrl: "https://nexora-studentsmarket.vercel.app/order-confirmation",
      }),
    });

    const paymentData = await paymentResponse.json();

    if (!paymentResponse.ok) {
      console.error("Payment error:", paymentData);
      return res.status(500).json({ error: paymentData.message || "Failed to create payment" });
    }

    // 3. RETURN URL
    return res.status(200).json({ url: paymentData.url });

  } catch (error: any) {
    console.error("Server Crash:", error);
    // This ensures the frontend always gets a JSON response
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}