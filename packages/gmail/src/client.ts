import type { GmailMock } from "./service";
import type { GmailLabel, GmailMessage, GmailModifyRequest, GmailSearchOptions, GmailSendRequest } from "./types";

function response<T>(data: T, status = 200, statusText = "OK") {
  return { data, status, statusText, headers: {} };
}

export function createGmailClient(mock: GmailMock) {
  return {
    users: {
      getProfile: async ({ userId: _userId = "me" }: { userId?: string } = {}) => response(mock.getProfile()),
      labels: {
        list: async ({ userId: _userId = "me" }: { userId?: string } = {}) => response(mock.listLabels()),
        get: async ({ id }: { userId?: string; id: string }) => response(mock.getLabel(id)),
        create: async ({ requestBody }: { userId?: string; requestBody: Partial<GmailLabel> }) => response(mock.createLabel(requestBody)),
        update: async ({ id, requestBody }: { userId?: string; id: string; requestBody: Partial<GmailLabel> }) => response(mock.updateLabel(id, requestBody)),
        delete: async ({ id }: { userId?: string; id: string }) => {
          mock.deleteLabel(id);
          return response(undefined, 204, "No Content");
        },
      },
      messages: {
        list: async (params: GmailSearchOptions & { userId?: string } = {}) => response(mock.listMessages(params)),
        get: async ({ id }: { userId?: string; id: string }) => response(mock.getMessage(id)),
        insert: async ({ requestBody }: { userId?: string; requestBody: Partial<GmailMessage> | GmailSendRequest }) => response(mock.insertMessage(requestBody)),
        send: async ({ requestBody }: { userId?: string; requestBody: GmailSendRequest }) => response(mock.send(requestBody)),
        modify: async ({ id, requestBody }: { userId?: string; id: string; requestBody: GmailModifyRequest }) => response(mock.modifyMessage(id, requestBody)),
        trash: async ({ id }: { userId?: string; id: string }) => response(mock.trashMessage(id)),
        untrash: async ({ id }: { userId?: string; id: string }) => response(mock.untrashMessage(id)),
        delete: async ({ id }: { userId?: string; id: string }) => {
          mock.deleteMessage(id);
          return response(undefined, 204, "No Content");
        },
      },
      threads: {
        list: async (params: GmailSearchOptions & { userId?: string } = {}) => response(mock.listThreads(params)),
        get: async ({ id }: { userId?: string; id: string }) => response(mock.getThread(id)),
        modify: async ({ id, requestBody }: { userId?: string; id: string; requestBody: GmailModifyRequest }) => response(mock.modifyThread(id, requestBody)),
        trash: async ({ id }: { userId?: string; id: string }) => response(mock.trashThread(id)),
      },
      drafts: {
        list: async () => response(mock.listDrafts()),
        get: async ({ id }: { userId?: string; id: string }) => response(mock.getDraft(id)),
        create: async ({ requestBody }: { userId?: string; requestBody: GmailSendRequest }) => response(mock.createDraft(requestBody)),
        update: async ({ id, requestBody }: { userId?: string; id: string; requestBody: GmailSendRequest }) => response(mock.updateDraft(id, requestBody)),
        send: async ({ id }: { userId?: string; id: string }) => response(mock.sendDraft(id)),
        delete: async ({ id }: { userId?: string; id: string }) => {
          mock.deleteDraft(id);
          return response(undefined, 204, "No Content");
        },
      },
    },
  };
}
