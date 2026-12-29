import { WebPartContext } from "@microsoft/sp-webpart-base";
import { MSGraphClientV3 } from "@microsoft/sp-http";

export interface IEmployeeBirthdaysProps {
  title: string;
  listId: string;
  context: WebPartContext;
  graphClient?: MSGraphClientV3;
  isDarkTheme: boolean;
  environmentMessage: string;
  userDisplayName: string;
  emptyStateText: string;
}
