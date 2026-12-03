import type { VercelRequest, VercelResponse } from "@vercel/node";
import { verifyToken } from "./_lib/daraja";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = String(req.query.token || "");
  const payload = verifyToken(token);
  if (!payload || payload.kind !== "paid") return res.status(403).json({ message: "This birthday link is not unlocked yet." });
  return res.status(200).json({ data: payload.data });
}
