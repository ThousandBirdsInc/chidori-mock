export type SlackChannelType = "public_channel" | "private_channel" | "im" | "mpim";

export interface SlackTeam {
  id: string;
  name: string;
  domain: string;
}

export interface SlackUser {
  id: string;
  team_id: string;
  name: string;
  real_name: string;
  is_bot?: boolean;
  is_admin?: boolean;
  deleted?: boolean;
  profile: {
    email?: string;
    display_name?: string;
    real_name?: string;
    image_72?: string;
  };
}

export interface SlackChannel {
  id: string;
  name: string;
  is_channel: boolean;
  is_group?: boolean;
  is_im?: boolean;
  is_mpim?: boolean;
  is_private: boolean;
  is_archived: boolean;
  is_member: boolean;
  created: number;
  creator: string;
  topic: { value: string; creator?: string; last_set?: number };
  purpose: { value: string; creator?: string; last_set?: number };
  num_members: number;
  members: string[];
}

export interface SlackFile {
  id: string;
  created: number;
  timestamp: number;
  name: string;
  title: string;
  mimetype: string;
  filetype: string;
  user: string;
  size: number;
  url_private?: string;
  content?: string;
}

export interface SlackReaction {
  name: string;
  users: string[];
  count: number;
}

export interface SlackMessage {
  type: "message";
  subtype?: string;
  channel: string;
  user: string;
  username?: string;
  bot_id?: string;
  text: string;
  ts: string;
  thread_ts?: string;
  parent_user_id?: string;
  reply_count?: number;
  reply_users?: string[];
  latest_reply?: string;
  reactions?: SlackReaction[];
  files?: SlackFile[];
  edited?: { user: string; ts: string };
  deleted?: boolean;
}

export interface SlackResponse<T = Record<string, unknown>> {
  ok: boolean;
  error?: string;
  response_metadata?: { next_cursor?: string; messages?: string[] };
  [key: string]: unknown;
}

export interface SlackMockOptions {
  currentUser?: Partial<SlackUser>;
  now?: string | Date;
  seed?: SlackSeed;
}

export interface SlackSeed {
  team?: SlackTeam;
  users?: SlackUser[];
  channels?: SlackChannel[];
  messages?: SlackMessage[];
  files?: SlackFile[];
  currentUserId?: string;
}

export interface SlackSnapshot {
  team: SlackTeam;
  users: SlackUser[];
  channels: SlackChannel[];
  messages: SlackMessage[];
  files: SlackFile[];
  currentUserId: string;
}

export interface SlackPostMessageRequest {
  channel: string;
  text: string;
  thread_ts?: string;
  user?: string;
  username?: string;
  files?: SlackFile[];
}

export interface SlackSearchResult {
  messages: {
    total: number;
    matches: Array<SlackMessage & { channel_name?: string; user_name?: string }>;
  };
}
