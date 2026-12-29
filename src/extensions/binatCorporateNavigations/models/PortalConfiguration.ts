export interface IPortalNavigationItem {
  Id: number;
  Modified: string;
  Title: string;
  Link: string;
  IsActive: boolean;
  OpenInNewTab: boolean;
  ParentId?: number;
  Order?: number;
  Children?: IPortalNavigationItem[];
}

export interface IPortalConfiguration {
  header: {
    title: string;
    logoUrl: string;
    ms365LogoUrl?: string;
    searchPlaceHolder: string;
    greetings: string;
    /** Open Exchange Rates latest endpoint. */
    exchangeRatesApiUrl?: string;
    exchangeRatesApiKey?: string;
    currencyListName?: string;
    navigation: IPortalNavigationItem[];
  };
  footer: {
    text: string;
  };
}
