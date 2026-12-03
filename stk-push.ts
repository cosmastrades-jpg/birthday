import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createBoundDraftToken, createDraftToken, initiateStkPush } from "../_lib/daraja";
import { normalizeCelebration } from "../../client/src/lib/celebration";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const phone = String(body.phone || "").trim();
    const callbackUrl = String(process.env.DARAJA_CALLBACK_URL || "").trim();
    const data = normalizeCelebration(body.data || {});
    if (!phone) return res.status(400).json({ message: "Enter the M-Pesa number that should receive the payment prompt." });

    const draftToken = createDraftToken(data);
    const result = await initiateStkPush(phone, draftToken, callbackUrl);
    return res.status(200).json({ ...result, draftToken: createBoundDraftToken(draftToken, result.checkoutRequestId), amount: 55, currency: "KES" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start the M-Pesa prompt.";
    return res.status(500).json({ message });
  }
}
