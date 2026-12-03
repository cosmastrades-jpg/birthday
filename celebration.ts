export type CelebrationData = {
  recipientName: string;
  fromName: string;
  intro: string;
  reasons: string[];
  reminder: string;
  musicTitle: string;
  musicUrl: string;
  birthdayMessage: string;
};

export const DEFAULT_CELEBRATION: CelebrationData = {
  recipientName: "your favorite person",
  fromName: "someone who loves you lots",
  intro: "Three little windows into why you are loved.",
  reasons: [
    "You make ordinary days feel like tiny celebrations.",
    "Your kindness has a way of finding people right when they need it.",
    "Being around you feels like coming home to the best song.",
  ],
  reminder: "Sunlit walks, shared jokes, warm coffee, and every little moment that feels better because you are in it.",
  musicTitle: "A little soundtrack for you",
  musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  birthdayMessage: "Happy birthday, beautiful human. I hope this year brings you back every bit of joy you give to everyone else. You are deeply loved, today and always.",
};

export const MUSIC_PLACEHOLDER = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

export function normalizeCelebration(input: Partial<CelebrationData>): CelebrationData {
  const reasons = Array.isArray(input.reasons)
    ? input.reasons.map(reason => String(reason).trim()).filter(Boolean).slice(0, 5)
    : DEFAULT_CELEBRATION.reasons;

  return {
    recipientName: String(input.recipientName || DEFAULT_CELEBRATION.recipientName).trim().slice(0, 80),
    fromName: String(input.fromName || DEFAULT_CELEBRATION.fromName).trim().slice(0, 80),
    intro: String(input.intro || DEFAULT_CELEBRATION.intro).trim().slice(0, 180),
    reasons: reasons.length ? reasons : DEFAULT_CELEBRATION.reasons,
    reminder: String(input.reminder || DEFAULT_CELEBRATION.reminder).trim().slice(0, 500),
    musicTitle: String(input.musicTitle || DEFAULT_CELEBRATION.musicTitle).trim().slice(0, 100),
    musicUrl: String(input.musicUrl || MUSIC_PLACEHOLDER).trim().slice(0, 500),
    birthdayMessage: String(input.birthdayMessage || DEFAULT_CELEBRATION.birthdayMessage).trim().slice(0, 700),
  };
}

function encodeUtf8(value: string) {
  return new TextEncoder().encode(value);
}

function decodeUtf8(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes);
}

export function encodePreview(data: CelebrationData): string {
  const bytes = encodeUtf8(JSON.stringify(normalizeCelebration(data)));
  let binary = "";
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodePreview(value: string | null): CelebrationData | null {
  if (!value) return null;
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return normalizeCelebration(JSON.parse(decodeUtf8(bytes)));
  } catch {
    return null;
  }
}

export function createPreviewUrl(data: CelebrationData) {
  return `/surprise?preview=${encodePreview(data)}`;
}
