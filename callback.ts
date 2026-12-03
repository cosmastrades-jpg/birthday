import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ ResultCode: 1, ResultDesc: "Method not allowed." });

  // Daraja requires a fast acknowledgement. The browser performs the signed-token
  // fulfillment after querying the CheckoutRequestID, so no raw callback payload is stored.
  console.log("Daraja callback received", {
    checkoutRequestId: req.body?.Body?.stkCallback?.CheckoutRequestID,
    resultCode: req.body?.Body?.stkCallback?.ResultCode,
  });
  return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
}
