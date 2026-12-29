import { WebPartContext } from "@microsoft/sp-webpart-base";
import { MSGraphClientV3 } from '@microsoft/sp-http';

export interface IPhonebookProps {
  context: WebPartContext;
  graphClient?: MSGraphClientV3;
  listId: string;
  title: string;
  pageSize: number;
  emptyStateText?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}
