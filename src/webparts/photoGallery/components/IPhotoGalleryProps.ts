import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface IPhotoGalleryProps {
  title: string;
  listId: string;
  // allGalleriesUrl: string;
  context: WebPartContext;
  emptyStateText: string;
}
