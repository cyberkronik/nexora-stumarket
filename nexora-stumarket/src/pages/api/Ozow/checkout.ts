// src/pages/api/ozow/checkout.ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // 1. GET THE ACCESS TOKEN
    const tokenResponse = await fetch("https://one.ozow.com/v1/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: process.env.OZOW_CLIENT_ID!,
        client_secret: process.env.OZOW_CLIENT_SECRET!,
        scope: "payments",
        grant_type: "client_credentials",
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error(`Failed to get token: ${await tokenResponse.text()}`);
    }

    const { access_token } = await tokenResponse.json();

    // 2. CREATE THE PAYMENT USING THE TOKEN
    const amount = req.body.amount || 100.00; // Get this from your frontend
    const reference = req.body.reference || "ORDER-001"; // Get this from your frontend

    const paymentResponse = await fetch("https://one.ozow.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // THIS IS WHERE THE TOKEN GOES
        "Authorization": `Bearer ${access_token}`, 
      },
      body: JSON.stringify({
        siteCode: process.env.OZOW_SITE_CODE, 
        amount: {
          currency: "ZAR",
          value: amount,
        },
        merchantReference: reference,
        beneficiaryReference: "NexoraMarket",
        // Note: Make sure this return URL is correct
        returnUrl: "https://nexora-studentsmarket.vercel.app/order-confirmation",
      }),
    });

    const paymentData = await paymentResponse.json();

    if (!paymentResponse.ok) {
        // If Ozow rejects the payment, log the exact reason
        console.error("Ozow Payment Error:", paymentData);
        throw new Error(paymentData.message || "Failed to create payment");
    }

    // 3. SEND THE URL BACK TO YOUR FRONTEND
    // Ozow usually returns the URL in a field called "url" or "redirectUrl"
    return res.status(200).json({ url: paymentData.url });

  } catch (error: any) {
    console.error("Checkout Error:", error.message);
    // This is what triggers your red "Checkout failed" box
    return res.status(500).json({ error: error.message });
  }
}