import { WebPartContext } from '@microsoft/sp-webpart-base';
import { IDisplayLabels } from '../models/IDisplayLabels';
import { IProcedureDocumentsSettings } from '../models/IProcedureDocumentsSettings';

/** Props passed from the web part class to the React root. */
export interface IProcedureDocumentsProps {
  context: WebPartContext;
  /** Unique per web part instance; used to build DOM ids for labels. */
  instanceId: string;
  settings: IProcedureDocumentsSettings;
  displayLabels: IDisplayLabels;
  /** True while the page is in edit mode (shows the "configure" button). */
  isPageInEditMode: boolean;
  /** Opens the web part property pane. */
  onConfigureWebPart: () => void;
}
