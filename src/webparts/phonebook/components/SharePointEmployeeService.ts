import { WebPartContext } from '@microsoft/sp-webpart-base';
import { readSPListCacheThenRefresh } from '../../../utilities/cache/cache-sharepoint';
import { IUser } from './IUser';
import { getInitials } from '../../../utilities/text/initials';

interface IEmployeeListItem {
  ID: number;
  EmployeeName?: string;
  EmployeeEmail?: string;
  GivenName?: string;
  Surname?: string;
  JobTitle?: string;
  Department?: string;
  CompanyName?: string;
  MobilePhone?: string;
  BusinessPhone?: string;
  OfficeLocation?: string;
  ManagerId?: number;
  IsActive?: boolean | string | number | { Value?: string; Label?: string };
  EmployeeImage?: unknown;
  Employee_x0020_Image?: unknown;
  ShowPicture?: unknown;
  AttachmentFiles?: IAttachmentFile[];
}

interface IAttachmentFile {
  FileName?: string;
  ServerRelativeUrl?: string;
}

/**
 * SharePoint Image columns are returned as an object in current list APIs, but
 * cached/legacy responses can contain the same object as JSON text. Accept both
 * forms so existing list items and cached results resolve consistently.
 */
export const getImageUrl = (image: unknown): string | undefined => {
  if (!image) return undefined;

  if (typeof image === 'string') {
    const value = image.trim();
    if (!value) return undefined;
    try {
      return getImageUrl(JSON.parse(value));
    } catch {
      return value;
    }
  }

  if (typeof image !== 'object') return undefined;

  const value = image as Record<string, unknown>;
  const directUrl = value.serverRelativeUrl || value.ServerRelativeUrl ||
    value.absoluteUrl || value.AbsoluteUrl || value.imageUrl || value.ImageUrl ||
    value.thumbnailUrl || value.ThumbnailUrl || value.Url || value.url;
  if (typeof directUrl === 'string' && directUrl) {
    const serverUrl = value.serverUrl || value.ServerUrl;
    return typeof serverUrl === 'string' && serverUrl && directUrl.startsWith('/')
      ? `${serverUrl.replace(/\/$/, '')}${directUrl}`
      : directUrl;
  }

  // Some REST and Graph representations wrap the usable URL in one of these
  // properties (for example, serverRelativePath.decodedUrl or Url.Value).
  const nestedKeys = [
    'serverRelativePath', 'ServerRelativePath', 'decodedUrl', 'DecodedUrl',
    'Url', 'url', 'Value', 'value', 'Image', 'image', 'data'
  ];
  for (const key of nestedKeys) {
    const url = getImageUrl(value[key]);
    if (url) return url;
  }

  return undefined;
};

/** Gets the generated attachment file name stored in an Image column. */
const getImageFileNames = (image: unknown): string[] => {
  if (!image) return [];

  if (typeof image === 'string') {
    try {
      return getImageFileNames(JSON.parse(image));
    } catch {
      return [];
    }
  }

  if (typeof image !== 'object') return [];

  const value = image as Record<string, unknown>;
  const names = [value.fileName, value.FileName, value.originalImageName, value.OriginalImageName]
    .filter((name): name is string => typeof name === 'string' && !!name.trim());
  return names.length ? names : getImageFileNames(value.Value || value.value);
};

const normalizeFileName = (fileName: string): string => {
  try {
    return decodeURIComponent(fileName).trim().toLowerCase();
  } catch {
    return fileName.trim().toLowerCase();
  }
};

/** Matches the Image column's file name to its SharePoint list attachment. */
export const getAttachmentImageUrl = (image: unknown, attachments?: IAttachmentFile[]): string | undefined => {
  if (!attachments?.length) return undefined;

  const imageFileNames = getImageFileNames(image).map(normalizeFileName);
  const attachment = attachments.find(file =>
    !!file.FileName && imageFileNames.indexOf(normalizeFileName(file.FileName)) !== -1
  );
  return attachment?.ServerRelativeUrl;
};

const isActive = (value?: IEmployeeListItem['IsActive']): boolean => {
  const normalized = typeof value === 'object' && value !== null
    ? value.Value || value.Label
    : value;
  return normalized === true || normalized === 'Yes' || normalized === 'yes' ||
    normalized === '1' || normalized === 1 || normalized === 'true' || normalized === 'כן';
};

/** Keeps an unconfigured value distinct from an explicit SharePoint No. */
const getShowPictureValue = (value: unknown): boolean | undefined => {
  const normalized = typeof value === 'object' && value !== null
    ? (value as { Value?: unknown; Label?: unknown }).Value ?? (value as { Label?: unknown }).Label
    : value;
  if (normalized === true || normalized === 1 || normalized === '1' || normalized === 'true' || normalized === 'Yes' || normalized === 'yes' || normalized === '×›×Ÿ') return true;
  if (normalized === false || normalized === 0 || normalized === '0' || normalized === 'false' || normalized === 'No' || normalized === 'no' || normalized === '×œ×') return false;
  return undefined;
};

export async function readEmployeesCacheThenRefresh(
  context: WebPartContext,
  listId: string,
  onRefresh?: (users: IUser[]) => void
): Promise<IUser[]> {
  const toUsers = (items: IEmployeeListItem[]): IUser[] => {
    const activeItems = items.filter(item => isActive(item.IsActive));

    // Temporary diagnostic output: inspect the field values as arrays in the
    // browser console, rather than logging one employee at a time.
    console.groupCollapsed('[Phonebook] EmployeeImage binding');
    console.log('1. Raw EmployeeImage values from SharePoint list:', activeItems.map(item => ({
      id: item.ID,
      name: item.EmployeeName,
      EmployeeImage: item.EmployeeImage,
      Employee_x0020_Image: item.Employee_x0020_Image,
      AttachmentFiles: item.AttachmentFiles
    })));

    const basicUsers = activeItems.map(item => {
      const showPicture = getShowPictureValue(item.ShowPicture);
      const employeeImage = item.EmployeeImage ?? item.Employee_x0020_Image;
      return ({
      id: String(item.ID),
      displayName: item.EmployeeName || '',
      givenName: item.GivenName,
      surname: item.Surname,
      jobTitle: item.JobTitle,
      mail: item.EmployeeEmail,
      userPrincipalName: item.EmployeeEmail || '',
      mobilePhone: item.MobilePhone,
      businessPhones: item.BusinessPhone ? [item.BusinessPhone] : [],
      officeLocation: item.OfficeLocation,
      department: item.Department,
      companyName: item.CompanyName,
      // A configured Yes uses the list image only. Unconfigured items receive
      // their AD photo in Phonebook; an explicit No renders no avatar at all.
      photoUrl: showPicture === true
        ? getAttachmentImageUrl(employeeImage, item.AttachmentFiles) || getImageUrl(employeeImage)
        : undefined,
      showPicture,
      initials: getInitials(item.GivenName, item.Surname, item.EmployeeName),
      manager: item.ManagerId ? { id: String(item.ManagerId), displayName: '' } : undefined,
    } as IUser);
    });

    console.log('2. Mapped photo URLs used by the Phonebook cards:', basicUsers.map(user => ({
      id: user.id,
      name: user.displayName,
      photoUrl: user.photoUrl
    })));
    console.groupEnd();

    const usersById = new Map(basicUsers.map(user => [user.id, user]));
    return basicUsers.map(user => user.manager
      ? { ...user, manager: { ...user.manager, displayName: usersById.get(user.manager.id)?.displayName || '' } }
      : user);
  };

  const result = await readSPListCacheThenRefresh<IEmployeeListItem>(
    context,
    listId,
    delta => onRefresh?.(toUsers(delta.nextEnv?.value || [])),
    {
      select: [
        '*',
        'AttachmentFiles/FileName',
        'AttachmentFiles/ServerRelativeUrl'
      ],
      expand: ['AttachmentFiles'],
      top: 5000,
      fetchAll: true
    },
    // Bump the cache key so clients immediately fetch the image field instead
    // of continuing to display a pre-image-column cached response.
    { version: 6 }
  );

  return toUsers(result.env?.value || []);
}
