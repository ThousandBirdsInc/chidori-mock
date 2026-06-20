export { handleSalesforceApiRequest } from "./api";
export type { SalesforceApiRequest, SalesforceApiResponse } from "./api";
export { createSalesforceClient } from "./client";
export { SalesforceMockError } from "./errors";
export { SalesforceMock } from "./service";
import { SalesforceMock } from "./service";
export {
  demoAccounts,
  demoContacts,
  demoLeads,
  demoNotes,
  demoOpportunities,
  demoSeed,
  demoTasks,
  demoUser,
} from "./seed";
export type * from "./types";

export function createSalesforceMock(...args: ConstructorParameters<typeof SalesforceMock>): SalesforceMock {
  return new SalesforceMock(...args);
}
