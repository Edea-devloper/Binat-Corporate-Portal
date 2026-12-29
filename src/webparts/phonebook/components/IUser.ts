/* eslint-disable */
export interface IManager {
  id: string;
  displayName: string;
  jobTitle?: string;
  mail?: string;
}

export interface IUser {
  id: string;
  displayName: string;
  givenName?: string;
  surname?: string;
  jobTitle?: string;
  mail?: string;
  mobilePhone?: string;
  businessPhones?: string[];
  officeLocation?: string;
  userPrincipalName: string;
  userType?: string;
  department?: string;
  companyName?: string;
  city?: string;
  state?: string;
  country?: string;
  streetAddress?: string;
  employeeType?: string;
  employeeId?: string;
  faxNumber?: string;
  manager?: IManager;
  photoUrl?: string;
  /** `false` explicitly hides the avatar; undefined preserves the AD fallback. */
  showPicture?: boolean;
  initials?: string;
}
