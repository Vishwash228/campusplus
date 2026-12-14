import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const liveRooms = pgTable(
  "live_rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 6 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description").notNull().default(""),
    hostName: varchar("host_name", { length: 80 }).notNull().default("Host"),
    hostTokenHash: varchar("host_token_hash", { length: 64 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("ACTIVE"), // ACTIVE | CLOSED
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("live_rooms_code_uidx").on(table.code),
    index("live_rooms_status_idx").on(table.status),
  ]
);

export const roomParticipants = pgTable(
  "room_participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => liveRooms.id, { onDelete: "cascade" }),
    displayName: varchar("display_name", { length: 60 }).notNull(),
    avatarColor: varchar("avatar_color", { length: 20 }).notNull().default("#4F46E5"),
    sessionTokenHash: varchar("session_token_hash", { length: 64 }).notNull(),
    isConnected: boolean("is_connected").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("room_participants_token_uidx").on(table.sessionTokenHash),
    index("room_participants_room_idx").on(table.roomId, table.isConnected),
  ]
);

export const polls = pgTable(
  "polls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => liveRooms.id, { onDelete: "cascade" }),
    question: varchar("question", { length: 280 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("OPEN"), // OPEN | CLOSED
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [index("polls_room_status_idx").on(table.roomId, table.status)]
);

export const pollOptions = pgTable(
  "poll_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 160 }).notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("poll_options_poll_idx").on(table.pollId, table.sortOrder)]
);

export const pollVotes = pgTable(
  "poll_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    optionId: uuid("option_id")
      .notNull()
      .references(() => pollOptions.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => roomParticipants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("poll_votes_poll_participant_uidx").on(table.pollId, table.participantId),
    index("poll_votes_poll_option_idx").on(table.pollId, table.optionId),
  ]
);

export const roomReactions = pgTable(
  "room_reactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => liveRooms.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => roomParticipants.id, { onDelete: "cascade" }),
    emoji: varchar("emoji", { length: 16 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("room_reactions_room_created_idx").on(table.roomId, table.createdAt)]
);

export type LiveRoomRow = typeof liveRooms.$inferSelect;
export type RoomParticipantRow = typeof roomParticipants.$inferSelect;
export type PollRow = typeof polls.$inferSelect;
export type PollOptionRow = typeof pollOptions.$inferSelect;
export type PollVoteRow = typeof pollVotes.$inferSelect;
export type RoomReactionRow = typeof roomReactions.$inferSelect;
