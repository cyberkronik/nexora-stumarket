// api/ozow/webhook.ts
import { Webhook } from "svix";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(request: Request) {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    // Read raw body for Svix signature verification
    const rawBody = await request.text();

    const wh = new Webhook(process.env.OZOW_WEBHOOK_SECRET || "");
    
    const headers = {
      "svix-id": request.headers.get("svix-id") || "",
      "svix-timestamp": request.headers.get("svix-timestamp") || "",
      "svix-signature": request.headers.get("svix-signature") || "",
    };

    const event = wh.verify(rawBody, headers);

    // TODO: Process the payment event (e.g., update Supabase database)
    console.log("Ozow webhook verified and received:", event);

    return new Response("OK", { status: 200 });
  } catch (err: any) {
    console.error("Webhook verification failed:", err);
    return new Response("Invalid signature", { status: 400 });
  }
}