import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface IUpcomingEventsProps {
  title: string;
  listId: string;
  // allEventsUrl: string;
  context: WebPartContext;
  emptyStateText: string;
}
