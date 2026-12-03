import type { CelebrationData } from "./celebration";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.message || "Something went wrong. Please try again.");
  return body as T;
}

export type StkPushResponse = {
  checkoutRequestId: string;
  merchantRequestId: string;
  accountReference: string;
  draftToken: string;
  amount: number;
  currency: string;
};

export type PaymentStatusResponse = {
  status: "paid" | "pending" | "failed" | "error";
  message: string;
  paidToken?: string;
};

export function startStkPush(data: CelebrationData, phone: string) {
  return request<StkPushResponse>("/api/mpesa/stk-push", {
    method: "POST",
    body: JSON.stringify({ data, phone }),
  });
}

export function queryStkPayment(checkoutRequestId: string, draftToken: string) {
  return request<PaymentStatusResponse>("/api/mpesa/query", {
    method: "POST",
    body: JSON.stringify({ checkoutRequestId, draftToken }),
  });
}

export function resolveShareToken(token: string) {
  return request<{ data: CelebrationData }>(`/api/resolve-share?token=${encodeURIComponent(token)}`);
}
