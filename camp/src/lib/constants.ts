export const ALLOWED_EMOJIS = ["🔥", "👏", "❤️", "💡", "🎉", "🤯"] as const;
export type AllowedEmoji = (typeof ALLOWED_EMOJIS)[number];

export const EMOJI_LABELS: Record<AllowedEmoji, string> = {
  "🔥": "Fire",
  "👏": "Applause",
  "❤️": "Love",
  "💡": "Insight",
  "🎉": "Celebrate",
  "🤯": "Mind Blown",
};

export const AVATAR_COLORS = [
  "#4F46E5", // Electric Indigo
  "#0EA5E9", // Sky
  "#10B981", // Emerald
  "#F43F5E", // Coral
  "#F59E0B", // Amber
  "#8B5CF6", // Violet
  "#0D9488", // Teal
  "#EC4899", // Pink
] as const;

export const POLL_BAR_COLORS = [
  "#4F46E5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#F43F5E",
] as const;

export const ROOM_CODE_REGEX = /^\d{6}$/;

export const DEMO_ACTIVE_CODE = "482910";
export const DEMO_CLOSED_CODE = "739204";

export const STALE_PARTICIPANT_MS = 60_000;
