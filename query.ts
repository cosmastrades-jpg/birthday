import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createPaidToken, isPaidResult, queryStkPush, verifyToken } from "../_lib/daraja";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const checkoutRequestId = String(body.checkoutRequestId || "").trim();
    const draftToken = String(body.draftToken || "").trim();
    const draft = verifyToken(draftToken);
    if (!checkoutRequestId || !draft || draft.kind !== "draft" || draft.checkoutRequestId !== checkoutRequestId) return res.status(400).json({ message: "This payment session is invalid or expired." });

    const result = await queryStkPush(checkoutRequestId);
    if (isPaidResult(result.resultCode)) {
      return res.status(200).json({ status: "paid", paidToken: createPaidToken(draftToken, checkoutRequestId), message: "Payment confirmed." });
    }
    if (result.resultCode !== null && result.resultCode !== 1037 && result.resultCode !== 1001) {
      return res.status(200).json({ status: "failed", message: result.resultDescription || "The M-Pesa payment was not completed." });
    }
    return res.status(200).json({ status: "pending", message: result.resultDescription || "Waiting for the M-Pesa confirmation." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not check the M-Pesa payment.";
    return res.status(500).json({ status: "error", message });
  }
}
