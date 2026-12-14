import { z } from "zod";
import { ALLOWED_EMOJIS, AVATAR_COLORS, ROOM_CODE_REGEX } from "./constants";

export const roomCodeSchema = z
  .string()
  .trim()
  .regex(ROOM_CODE_REGEX, "Room code must be exactly 6 digits.");

export const createRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Event name must be at least 2 characters.")
    .max(120, "Event name must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(400, "Description must be 400 characters or fewer.")
    .optional()
    .default(""),
  hostName: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(80, "Host name must be 80 characters or fewer.")
    .optional()
    .default("Host"),
});

export const joinRoomSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Please enter your display name.")
    .max(60, "Display name must be 60 characters or fewer."),
  avatarColor: z
    .enum(AVATAR_COLORS)
    .optional(),
});

export const createPollSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(3, "Question must be at least 3 characters.")
      .max(280, "Question must be 280 characters or fewer."),
    options: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Option cannot be empty.")
          .max(160, "Option must be 160 characters or fewer.")
      )
      .min(2, "Add at least 2 options.")
      .max(6, "You can add up to 6 options."),
  })
  .refine(
    (data) => {
      const normalized = data.options.map((o) => o.toLowerCase());
      return new Set(normalized).size === normalized.length;
    },
    { message: "Poll options must be unique.", path: ["options"] }
  );

export const votePollSchema = z.object({
  optionId: z.string().uuid("Invalid option ID."),
});

export const sendReactionSchema = z.object({
  emoji: z.enum(ALLOWED_EMOJIS),
});
