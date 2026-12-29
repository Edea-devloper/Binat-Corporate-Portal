import { IProcedureDocument } from '../models/IProcedureDocument';

/** Visual treatment of a file type (icon and colour tone class key). */
export interface IFileTypeAppearance {
  iconClass: string;
  toneKey: 'pdf' | 'word' | 'excel' | 'powerpoint' | 'image' | 'generic';
}

/** Office formats that should open in the browser (Office for the web) rather than download. */
const OFFICE_WEB_EXTENSIONS: string[] = ['doc', 'docx', 'docm', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx', 'pptm', 'vsdx'];

const FILE_TYPE_APPEARANCES: Record<string, IFileTypeAppearance> = {
  pdf: { iconClass: 'fa-regular fa-file-pdf', toneKey: 'pdf' },
  doc: { iconClass: 'fa-regular fa-file-word', toneKey: 'word' },
  docx: { iconClass: 'fa-regular fa-file-word', toneKey: 'word' },
  xls: { iconClass: 'fa-regular fa-file-excel', toneKey: 'excel' },
  xlsx: { iconClass: 'fa-regular fa-file-excel', toneKey: 'excel' },
  ppt: { iconClass: 'fa-regular fa-file-powerpoint', toneKey: 'powerpoint' },
  pptx: { iconClass: 'fa-regular fa-file-powerpoint', toneKey: 'powerpoint' },
  png: { iconClass: 'fa-regular fa-file-image', toneKey: 'image' },
  jpg: { iconClass: 'fa-regular fa-file-image', toneKey: 'image' },
  jpeg: { iconClass: 'fa-regular fa-file-image', toneKey: 'image' }
};

const GENERIC_FILE_APPEARANCE: IFileTypeAppearance = { iconClass: 'fa-regular fa-file-lines', toneKey: 'generic' };

/** Returns the icon and colour tone for a file extension. */
export function getFileTypeAppearance(fileExtension: string): IFileTypeAppearance {
  return FILE_TYPE_APPEARANCES[fileExtension] || GENERIC_FILE_APPEARANCE;
}

/** Converts a server-relative URL into an absolute URL on the current tenant. */
function toAbsoluteUrl(serverRelativeUrl: string): string {
  const encodedPath = serverRelativeUrl.split('/').map(pathSegment => encodeURIComponent(pathSegment)).join('/');
  return `${window.location.origin}${encodedPath}`;
}

/** URL that opens the document for viewing (Office files open in Office for the web). */
export function buildDocumentViewUrl(procedureDocument: IProcedureDocument): string {
  const absoluteUrl = toAbsoluteUrl(procedureDocument.serverRelativeUrl);
  return OFFICE_WEB_EXTENSIONS.indexOf(procedureDocument.fileExtension) !== -1 ? `${absoluteUrl}?web=1` : absoluteUrl;
}

/**
 * URL that downloads the document through SharePoint's download handler.
 * Prefers the file's UniqueId (a GUID), which avoids any path-encoding issues with
 * spaces, Hebrew characters or symbols in file and folder names. Falls back to
 * SourceUrl, which must be encoded exactly once: download.aspx decodes the
 * parameter a single time, so passing an already-encoded path yields "not found".
 */
export function buildDocumentDownloadUrl(procedureDocument: IProcedureDocument, webAbsoluteUrl: string): string {
  const downloadHandlerUrl = `${webAbsoluteUrl.replace(/\/$/, '')}/_layouts/15/download.aspx`;
  if (procedureDocument.fileUniqueId) {
    return `${downloadHandlerUrl}?UniqueId=${encodeURIComponent(procedureDocument.fileUniqueId)}`;
  }
  const unencodedAbsoluteFileUrl = `${window.location.origin}${procedureDocument.serverRelativeUrl}`;
  return `${downloadHandlerUrl}?SourceUrl=${encodeURIComponent(unencodedAbsoluteFileUrl)}`;
}

/** Opens the document in a new browser tab. */
export function openDocumentInNewTab(procedureDocument: IProcedureDocument): void {
  window.open(buildDocumentViewUrl(procedureDocument), '_blank', 'noopener');
}

/** Starts a browser download of the document without leaving the page. */
export function startDocumentDownload(procedureDocument: IProcedureDocument, webAbsoluteUrl: string): void {
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = buildDocumentDownloadUrl(procedureDocument, webAbsoluteUrl);
  downloadAnchor.rel = 'noopener';
  downloadAnchor.style.display = 'none';
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  document.body.removeChild(downloadAnchor);
}
