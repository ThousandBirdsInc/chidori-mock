import { asSlackResponse, type SlackMock } from "./service";
import type { SlackPostMessageRequest } from "./types";

export function createSlackClient(mock: SlackMock) {
  return {
    auth: {
      test: async () => asSlackResponse(() => mock.authTest()),
    },
    users: {
      list: async () => asSlackResponse(() => mock.listUsers()),
      info: async ({ user }: { user: string }) => asSlackResponse(() => mock.infoUser(user)),
    },
    conversations: {
      list: async (params: { types?: string; exclude_archived?: boolean } = {}) => asSlackResponse(() => mock.listConversations(params)),
      info: async ({ channel }: { channel: string }) => asSlackResponse(() => mock.infoConversation(channel)),
      join: async ({ channel }: { channel: string }) => asSlackResponse(() => mock.joinConversation(channel)),
      history: async (params: { channel: string; latest?: string; oldest?: string; inclusive?: boolean; limit?: number }) => asSlackResponse(() => mock.history(params)),
      replies: async (params: { channel: string; ts: string; limit?: number }) => asSlackResponse(() => mock.replies(params)),
    },
    chat: {
      postMessage: async (params: SlackPostMessageRequest) => asSlackResponse(() => mock.postMessage(params)),
      update: async ({ channel, ts, text }: { channel: string; ts: string; text: string }) => asSlackResponse(() => mock.updateMessage(channel, ts, text)),
      delete: async ({ channel, ts }: { channel: string; ts: string }) => asSlackResponse(() => mock.deleteMessage(channel, ts)),
    },
    reactions: {
      add: async ({ channel, timestamp, name }: { channel: string; timestamp: string; name: string }) => asSlackResponse(() => mock.addReaction(channel, timestamp, name)),
      remove: async ({ channel, timestamp, name }: { channel: string; timestamp: string; name: string }) => asSlackResponse(() => mock.removeReaction(channel, timestamp, name)),
    },
    files: {
      upload: async (params: { channels: string[]; filename: string; title?: string; content?: string; filetype?: string; mimetype?: string }) =>
        asSlackResponse(() => mock.uploadFile(params)),
    },
    search: {
      messages: async ({ query }: { query: string }) => asSlackResponse(() => mock.searchMessages(query)),
    },
  };
}
