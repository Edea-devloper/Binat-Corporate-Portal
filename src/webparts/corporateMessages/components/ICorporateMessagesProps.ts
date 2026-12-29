import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface ICorporateMessagesProps {
  title: string;
  listId: string;
  context: WebPartContext;
  isDarkTheme: boolean;
  environmentMessage: string;
  userDisplayName: string;
  emptyStateText: string;
  // allMessagesUrl?: string;
}
