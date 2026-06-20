import { slackError, SlackMockError } from "./errors";
import { applySnapshot, clone, createStore, emit, snapshot, type SlackMockStore } from "./state";
import type {
  SlackChannel,
  SlackFile,
  SlackMessage,
  SlackMockOptions,
  SlackPostMessageRequest,
  SlackSearchResult,
  SlackSnapshot,
  SlackUser,
} from "./types";

export class SlackMock {
  readonly store: SlackMockStore;
  private readonly initialSnapshot: SlackSnapshot;

  constructor(options: SlackMockOptions = {}) {
    this.store = createStore(options);
    this.initialSnapshot = snapshot(this.store);
  }

  subscribe(listener: () => void): () => void {
    this.store.listeners.add(listener);
    return () => this.store.listeners.delete(listener);
  }

  snapshot(): SlackSnapshot {
    return snapshot(this.store);
  }

  reset(seed?: SlackSnapshot): void {
    applySnapshot(this.store, seed ?? this.initialSnapshot);
  }

  authTest() {
    const user = this.currentUser();
    return { ok: true, url: `https://${this.store.team.domain}.slack.com/`, team: this.store.team.name, user: user.name, team_id: this.store.team.id, user_id: user.id };
  }

  listUsers() {
    return { ok: true, members: Array.from(this.store.users.values()).map(clone) };
  }

  infoUser(user: string) {
    return { ok: true, user: clone(this.requireUser(user)) };
  }

  listConversations(options: { types?: string; exclude_archived?: boolean } = {}) {
    const requested = new Set((options.types ?? "public_channel,private_channel,im,mpim").split(","));
    const channels = Array.from(this.store.channels.values())
      .filter((channel) => !options.exclude_archived || !channel.is_archived)
      .filter((channel) => requested.has(channelType(channel)))
      .map(clone);
    return { ok: true, channels };
  }

  infoConversation(channel: string) {
    return { ok: true, channel: clone(this.requireChannel(channel)) };
  }

  joinConversation(channel: string, user = this.store.currentUserId) {
    const target = this.requireChannel(channel);
    this.requireUser(user);
    if (!target.members.includes(user)) target.members.push(user);
    target.is_member = target.members.includes(this.store.currentUserId);
    emit(this.store);
    return { ok: true, channel: clone(target) };
  }

  history(options: { channel: string; latest?: string; oldest?: string; inclusive?: boolean; limit?: number }) {
    this.requireChannel(options.channel);
    const messages = Array.from(this.store.messages.values())
      .filter((message) => message.channel === options.channel)
      .filter((message) => !message.deleted)
      .filter((message) => !message.thread_ts || message.thread_ts === message.ts)
      .filter((message) => inRange(message.ts, options))
      .sort((a, b) => Number(b.ts) - Number(a.ts))
      .slice(0, options.limit ?? undefined)
      .map(clone);
    return { ok: true, messages, has_more: false };
  }

  replies(options: { channel: string; ts: string; limit?: number }) {
    this.requireChannel(options.channel);
    const parent = this.requireMessage(options.ts, options.channel);
    const messages = Array.from(this.store.messages.values())
      .filter((message) => message.channel === options.channel)
      .filter((message) => !message.deleted)
      .filter((message) => message.ts === parent.ts || message.thread_ts === parent.ts)
      .sort((a, b) => Number(a.ts) - Number(b.ts))
      .slice(0, options.limit ?? undefined)
      .map(clone);
    return { ok: true, messages, has_more: false };
  }

  postMessage(request: SlackPostMessageRequest) {
    const channel = this.requireChannel(request.channel);
    const user = request.user ?? this.store.currentUserId;
    this.requireUser(user);
    if (!channel.members.includes(user) && !channel.is_im) throw slackError("not_in_channel");
    const ts = this.store.nextTs();
    const files = request.files?.map((file) => this.storeFile(file, user));
    const message: SlackMessage = {
      type: "message",
      channel: channel.id,
      user,
      username: request.username,
      text: request.text,
      ts,
      thread_ts: request.thread_ts,
      parent_user_id: request.thread_ts ? this.store.messages.get(request.thread_ts)?.user : undefined,
      files,
    };
    this.store.messages.set(ts, message);
    emit(this.store);
    return { ok: true, channel: channel.id, ts, message: clone(message) };
  }

  updateMessage(channel: string, ts: string, text: string, user = this.store.currentUserId) {
    const message = this.requireMessage(ts, channel);
    if (message.user !== user) throw slackError("cant_update_message");
    message.text = text;
    message.edited = { user, ts: this.store.nextTs() };
    emit(this.store);
    return { ok: true, channel, ts, text, message: clone(message) };
  }

  deleteMessage(channel: string, ts: string, user = this.store.currentUserId) {
    const message = this.requireMessage(ts, channel);
    if (message.user !== user) throw slackError("cant_delete_message");
    message.deleted = true;
    message.subtype = "message_deleted";
    emit(this.store);
    return { ok: true, channel, ts };
  }

  addReaction(channel: string, timestamp: string, name: string, user = this.store.currentUserId) {
    this.requireChannel(channel);
    this.requireUser(user);
    const message = this.requireMessage(timestamp, channel);
    const reactions = message.reactions ?? [];
    let reaction = reactions.find((item) => item.name === name);
    if (!reaction) {
      reaction = { name, users: [], count: 0 };
      reactions.push(reaction);
    }
    if (!reaction.users.includes(user)) reaction.users.push(user);
    reaction.count = reaction.users.length;
    message.reactions = reactions;
    emit(this.store);
    return { ok: true };
  }

  removeReaction(channel: string, timestamp: string, name: string, user = this.store.currentUserId) {
    const message = this.requireMessage(timestamp, channel);
    const reaction = message.reactions?.find((item) => item.name === name);
    if (!reaction || !reaction.users.includes(user)) throw slackError("no_reaction");
    reaction.users = reaction.users.filter((id) => id !== user);
    reaction.count = reaction.users.length;
    message.reactions = message.reactions?.filter((item) => item.count > 0);
    emit(this.store);
    return { ok: true };
  }

  uploadFile(input: { channels: string[]; filename: string; title?: string; content?: string; filetype?: string; mimetype?: string; user?: string }) {
    const user = input.user ?? this.store.currentUserId;
    this.requireUser(user);
    for (const channel of input.channels) this.requireChannel(channel);
    const file = this.storeFile(
      {
        id: this.store.nextId("F"),
        created: Math.floor(this.store.now().getTime() / 1000),
        timestamp: Math.floor(this.store.now().getTime() / 1000),
        name: input.filename,
        title: input.title ?? input.filename,
        mimetype: input.mimetype ?? "text/plain",
        filetype: input.filetype ?? "text",
        user,
        size: input.content?.length ?? 0,
        content: input.content,
      },
      user,
    );
    for (const channel of input.channels) {
      this.postMessage({ channel, text: input.title ?? input.filename, user, files: [file] });
    }
    emit(this.store);
    return { ok: true, file: clone(file) };
  }

  searchMessages(query: string): { ok: true } & SlackSearchResult {
    const lower = query.toLowerCase();
    const matches = Array.from(this.store.messages.values())
      .filter((message) => !message.deleted)
      .filter((message) => matchesQuery(message, lower, this.store))
      .sort((a, b) => Number(b.ts) - Number(a.ts))
      .map((message) => ({
        ...clone(message),
        channel_name: this.store.channels.get(message.channel)?.name,
        user_name: this.store.users.get(message.user)?.name,
      }));
    return { ok: true, messages: { total: matches.length, matches } };
  }

  private storeFile(file: SlackFile, user: string): SlackFile {
    const id = file.id || this.store.nextId("F");
    const now = Math.floor(this.store.now().getTime() / 1000);
    const stored = {
      ...file,
      id,
      user,
      created: file.created ?? now,
      timestamp: file.timestamp ?? now,
      title: file.title ?? file.name,
      url_private: file.url_private ?? `https://${this.store.team.domain}.slack.com/files/${user}/${id}/${encodeURIComponent(file.name)}`,
    };
    this.store.files.set(id, stored);
    return clone(stored);
  }

  private requireChannel(channel: string): SlackChannel {
    const target = this.store.channels.get(channel);
    if (!target || target.is_archived) throw slackError("channel_not_found");
    return target;
  }

  private requireUser(user: string): SlackUser {
    const target = this.store.users.get(user);
    if (!target || target.deleted) throw slackError("user_not_found");
    return target;
  }

  private requireMessage(ts: string, channel?: string): SlackMessage {
    const target = this.store.messages.get(ts);
    if (!target || target.deleted || (channel && target.channel !== channel)) throw slackError("message_not_found");
    return target;
  }

  private currentUser(): SlackUser {
    return this.requireUser(this.store.currentUserId);
  }
}

function channelType(channel: SlackChannel) {
  if (channel.is_im) return "im";
  if (channel.is_mpim) return "mpim";
  if (channel.is_private) return "private_channel";
  return "public_channel";
}

function inRange(ts: string, options: { latest?: string; oldest?: string; inclusive?: boolean }) {
  const value = Number(ts);
  if (options.latest !== undefined) {
    const latest = Number(options.latest);
    if (options.inclusive ? value > latest : value >= latest) return false;
  }
  if (options.oldest !== undefined) {
    const oldest = Number(options.oldest);
    if (options.inclusive ? value < oldest : value <= oldest) return false;
  }
  return true;
}

function matchesQuery(message: SlackMessage, lower: string, store: SlackMockStore) {
  const terms = lower.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
  return terms.every((term) => {
    const value = term.replace(/^"|"$/g, "");
    if (value.startsWith("in:")) return store.channels.get(message.channel)?.name.toLowerCase() === value.slice(3).replace(/^#/, "");
    if (value.startsWith("from:")) {
      const wanted = value.slice(5).replace(/^@/, "");
      const user = store.users.get(message.user);
      return user?.name.toLowerCase() === wanted || user?.real_name.toLowerCase().includes(wanted);
    }
    if (value.startsWith("has:reaction")) return Boolean(message.reactions?.length);
    if (value.startsWith("has:file")) return Boolean(message.files?.length);
    return [message.text, store.channels.get(message.channel)?.name, store.users.get(message.user)?.name, store.users.get(message.user)?.real_name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(value);
  });
}

export function asSlackResponse<T>(operation: () => T): T | { ok: false; error: string } {
  try {
    return operation();
  } catch (error) {
    if (error instanceof SlackMockError) return error.toResponse();
    throw error;
  }
}
