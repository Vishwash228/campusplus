import type { AllowedEmoji } from "./constants";

export type RoomStatus = "ACTIVE" | "CLOSED";
export type PollStatus = "OPEN" | "CLOSED";

export interface RoomDTO {
  id: string;
  code: string;
  name: string;
  description: string;
  hostName: string;
  status: RoomStatus;
  isDemo: boolean;
  createdAt: string;
  closedAt: string | null;
}

export interface ParticipantDTO {
  id: string;
  displayName: string;
  avatarColor: string;
  isConnected: boolean;
  lastSeenAt: string;
  joinedAt: string;
}

export interface PollOptionDTO {
  id: string;
  label: string;
  sortOrder: number;
  voteCount: number;
  percentage: number;
}

export interface PollDTO {
  id: string;
  roomId: string;
  question: string;
  status: PollStatus;
  createdAt: string;
  closedAt: string | null;
  totalVotes: number;
  options: PollOptionDTO[];
}

export interface ReactionItemDTO {
  id: string;
  emoji: AllowedEmoji;
  participantId: string;
  participantName: string;
  avatarColor: string;
  createdAt: string;
}

export type ReactionCounts = Record<AllowedEmoji, number>;

export interface RoomStatsDTO {
  onlineCount: number;
  totalParticipants: number;
  totalPolls: number;
  totalVotes: number;
  totalReactions: number;
  totalActivity: number;
}

export interface ViewerDTO {
  isHost: boolean;
  participant: ParticipantDTO | null;
  myVotes: Record<string, string>; // pollId -> optionId
}

export interface RoomSnapshotDTO {
  room: RoomDTO;
  participants: ParticipantDTO[];
  polls: PollDTO[];
  activePoll: PollDTO | null;
  reactionCounts: ReactionCounts;
  recentReactions: ReactionItemDTO[];
  stats: RoomStatsDTO;
  viewer: ViewerDTO;
}

export interface PublicRoomCardDTO {
  code: string;
  name: string;
  description: string;
  hostName: string;
  status: RoomStatus;
  isDemo: boolean;
  participantCount: number;
  onlineCount: number;
  pollCount: number;
  voteCount: number;
  reactionCount: number;
  createdAt: string;
  closedAt: string | null;
}

export type RoomEventType =
  | "snapshot"
  | "participant_joined"
  | "participant_updated"
  | "participant_left"
  | "poll_created"
  | "vote_updated"
  | "poll_closed"
  | "reaction_added"
  | "room_closed";

export interface RoomEventEnvelope<T = unknown> {
  type: RoomEventType;
  roomCode: string;
  timestamp: string;
  data: T;
}

export type ConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";
