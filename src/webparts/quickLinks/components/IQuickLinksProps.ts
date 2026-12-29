import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface IQuickLinksProps {
  title: string;
  listId: string;
  context: WebPartContext;
  emptyStateText: string;
}
