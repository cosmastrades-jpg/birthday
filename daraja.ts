import crypto from "node:crypto";
import type { CelebrationData } from "../../client/src/lib/celebration";

export const PAGE_PRICE_KES = 55;

type TokenPayload = {
  data: CelebrationData;
  kind: "draft" | "paid";
  createdAt: number;
  checkoutRequestId?: string;
  paymentReference?: string;
};

function env(name: string, fallback = "") {
  return process.env[name] || fallback;
}

function baseUrl() {
  return env("DARAJA_ENV", "sandbox").toLowerCase() === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

function secret() {
  return env("DRAFT_SIGNING_SECRET", env("DARAJA_CONSUMER_SECRET"));
}

function base64Url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

function sign(value: string) {
  return base64Url(crypto.createHmac("sha256", secret()).update(value).digest());
}

function assertSecret() {
  if (!secret()) throw new Error("DRAFT_SIGNING_SECRET is not configured.");
}

export function createDraftToken(data: CelebrationData): string {
  assertSecret();
  const payload: TokenPayload = { data, kind: "draft", createdAt: Date.now() };
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded)}`;
}

export function createPaidToken(draftToken: string, paymentReference: string): string {
  const draft = verifyToken(draftToken);
  if (!draft || draft.kind !== "draft") throw new Error("Invalid draft token.");
  const payload: TokenPayload = {
    data: draft.data,
    kind: "paid",
    createdAt: Date.now(),
    paymentReference,
  };
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded)}`;
}

export function createBoundDraftToken(draftToken: string, checkoutRequestId: string): string {
  const draft = verifyToken(draftToken);
  if (!draft || draft.kind !== "draft") throw new Error("Invalid draft token.");
  const payload: TokenPayload = {
    data: draft.data,
    kind: "draft",
    createdAt: draft.createdAt,
    checkoutRequestId,
  };
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded)}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    assertSecret();
    const [encoded, providedSignature] = token.split(".");
    if (!encoded || !providedSignature) return null;
    const expectedSignature = sign(encoded);
    const left = Buffer.from(providedSignature);
    const right = Buffer.from(expectedSignature);
    if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) return null;
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    if (!payload.data || !payload.kind || typeof payload.createdAt !== "number") return null;
    return payload;
  } catch {
    return null;
  }
}

export function draftHash(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function accountReference(token: string) {
  return `BDAY-${draftHash(token).slice(0, 12).toUpperCase()}`;
}

function timestamp() {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const iso = now.toISOString().replace(/[-:TZ.]/g, "");
  return iso.slice(0, 14);
}

async function darajaFetch(path: string, init: RequestInit) {
  const response = await fetch(`${baseUrl()}${path}`, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.errorMessage || body?.error_description || `Daraja request failed (${response.status}).`);
  }
  return body as Record<string, any>;
}

async function accessToken() {
  const consumerKey = env("DARAJA_CONSUMER_KEY");
  const consumerSecret = env("DARAJA_CONSUMER_SECRET");
  if (!consumerKey || !consumerSecret) throw new Error("DARAJA_CONSUMER_KEY and DARAJA_CONSUMER_SECRET are required.");
  const encoded = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const response = await darajaFetch("/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: `Basic ${encoded}` },
  });
  if (!response.access_token) throw new Error("Daraja did not return an access token.");
  return String(response.access_token);
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  throw new Error("Enter a valid Kenyan M-Pesa number, for example 0712345678.");
}

export async function initiateStkPush(phone: string, token: string, callbackUrl: string) {
  const shortcode = env("DARAJA_SHORTCODE");
  const passkey = env("DARAJA_PASSKEY");
  if (!shortcode || !passkey) throw new Error("DARAJA_SHORTCODE and DARAJA_PASSKEY are required.");
  if (!callbackUrl) throw new Error("DARAJA_CALLBACK_URL is required.");

  const access = await accessToken();
  const stamp = timestamp();
  const password = Buffer.from(`${shortcode}${passkey}${stamp}`).toString("base64");
  const account = accountReference(token);
  const msisdn = normalizePhone(phone);
  const response = await darajaFetch("/mpesa/stkpush/v1/processrequest", {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: stamp,
      TransactionType: env("DARAJA_TRANSACTION_TYPE", "CustomerPayBillOnline"),
      Amount: PAGE_PRICE_KES,
      PartyA: msisdn,
      PartyB: shortcode,
      PhoneNumber: msisdn,
      CallBackURL: callbackUrl,
      AccountReference: account,
      TransactionDesc: "Birthday page",
    }),
  });

  if (!response.CheckoutRequestID) throw new Error(response.errorMessage || response.ResponseDescription || "Daraja did not create an STK prompt.");
  return {
    checkoutRequestId: String(response.CheckoutRequestID),
    merchantRequestId: String(response.MerchantRequestID || ""),
    accountReference: account,
  };
}

export async function queryStkPush(checkoutRequestId: string) {
  const shortcode = env("DARAJA_SHORTCODE");
  const passkey = env("DARAJA_PASSKEY");
  if (!shortcode || !passkey) throw new Error("DARAJA_SHORTCODE and DARAJA_PASSKEY are required.");

  const access = await accessToken();
  const stamp = timestamp();
  const password = Buffer.from(`${shortcode}${passkey}${stamp}`).toString("base64");
  const response = await darajaFetch("/mpesa/stkpushquery/v1/query", {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: stamp, CheckoutRequestID: checkoutRequestId }),
  });
  const resultCode = response.ResultCode === undefined ? null : Number(response.ResultCode);
  return { resultCode, resultDescription: String(response.ResultDesc || response.ResponseDescription || "") };
}

export function isPaidResult(resultCode: number | null) {
  return resultCode === 0;
}

export function configSummary() {
  return {
    environment: env("DARAJA_ENV", "sandbox"),
    shortcodeConfigured: Boolean(env("DARAJA_SHORTCODE")),
    callbackConfigured: Boolean(env("DARAJA_CALLBACK_URL")),
  };
}
