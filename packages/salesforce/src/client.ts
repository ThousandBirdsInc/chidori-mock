import type { SalesforceMock } from "./service";
import type { SalesforceObjectName, SalesforceRecordInput } from "./types";

export function createSalesforceClient(mock: SalesforceMock) {
  return {
    sobject<T extends SalesforceObjectName>(type: T) {
      return {
        find: async () => mock.list(type),
        retrieve: async (id: string) => mock.retrieve(type, id),
        create: async (input: SalesforceRecordInput<T>) => mock.create(type, input),
        update: async (id: string, input: SalesforceRecordInput<T>) => mock.update(type, id, input),
        destroy: async (id: string) => mock.delete(type, id),
      };
    },
    query: async (soql: string) => mock.query(soql),
    lead: {
      convert: async (leadId: string, options?: Parameters<SalesforceMock["convertLead"]>[1]) => mock.convertLead(leadId, options),
    },
  };
}
