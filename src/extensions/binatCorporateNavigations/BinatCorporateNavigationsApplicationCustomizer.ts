import { Log } from "@microsoft/sp-core-library";
import {
  BaseApplicationCustomizer,
  PlaceholderContent,
  PlaceholderName
} from '@microsoft/sp-application-base';
import { HttpClient, SPHttpClient } from '@microsoft/sp-http';
import { spfi, SPFx } from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/items';

import * as strings from 'BinatCorporateNavigationsApplicationCustomizerStrings';
import { IExchangeRatesDisplay, PortalShell } from './components/PortalShell';
import { IPortalConfiguration, IPortalNavigationItem } from './models/PortalConfiguration';

const LOG_SOURCE: string = 'BinatCorporateNavigationsApplicationCustomizer';
const CHROME_STYLE_ID: string = 'binat-portal-chrome-style';
const SITE_LOGO_STYLE_ID: string = 'binat-site-logo-style';
const SITE_LOGO_CLASS: string = 'binat-site-logo';
const PORTAL_CONFIGURATION_LIST: string = 'Portal Configuration';
const PORTAL_DATA_CACHE_PREFIX: string = 'binat-portal-list-data';
const EXCHANGE_RATES_CACHE_PREFIX: string = 'binat-portal-exchange-rates';
const CHROME_HIDING_STYLES: string = `
  #SuiteNavWrapper,
  #spCommandBar,
  #sp-appBar,
  div[role="region"][aria-label="SharePoint Site Header"],
  div[data-automationid="SiteHeader"],
  div[data-automation-id="SiteHeaderOverlay"],
  #CommentsWrapper {
    display: none !important;
  }

  div[data-automationid="AppChrome"] {
    margin: 0 !important;
    border-radius: 0 !important;
  }

  body, #sppage-chrome-container, #spPageCanvasContent, div[data-automation-id="contentScrollRegion"], div[data-automation-id="contentScrollRegion"] > div {
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
  }

  div[data-automation-id="CanvasZone"]{
    background:#f4f5f6 !important;
  }
  
  div[data-automation-id="contentScrollRegion"] {
    background: #f4f5f6 !important;
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
  }
  
  div[data-automation-id="contentScrollRegion"]::-webkit-scrollbar {
    width: 2px;
  }
  ::-webkit-scrollbar-track {
    box-shadow: inset 0 0 0px grey; 
    border-radius: 5px;
  }

  div[data-automation-id="contentScrollRegion"]::-webkit-scrollbar-thumb {
    background: #71706f; 
    border-radius: 10px;
  }

  @media (max-width: 425px) {
          #spPageCanvasContent .SPCanvas .SPCanvas-canvas .CanvasComponent
          div[data-automation-id="CanvasLayout"] > div:nth-child(2) > div[data-automation-id="CanvasZone"] {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }

          #spPageCanvasContent .SPCanvas .SPCanvas-canvas .CanvasComponent
          div[data-automation-id="CanvasLayout"] div[data-automation-id="CanvasZone"] {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 28px 20px 0 !important;
          }
   }
          
  #spPageCanvasContent {
        .SPCanvas {
            .SPCanvas-canvas {
                display: flex !important;
                flex-direction: column !important;
                min-height: calc(100vh - 120px) !important;
                background: #f4f5f6 !important;
                padding-bottom: 0 !important;
                margin-bottom: 0 !important;

                .CanvasComponent:last-of-type {
                    margin-bottom: 0 !important;
                }

                .CanvasComponent {
                    div[data-automation-id="CanvasZone"] {
                        width: 100% !important;
                        max-width: 1600px !important;
                        margin: 0 auto !important;
                        padding: 28px 48px 0 !important;
                        position: relative !important;
                        z-index: 1 !important;

                        div[data-automation-id="CanvasZone-SectionContainer"] {
                            max-width: 100%;
                            padding-left: 10px;
                            padding-right: 10px;

                            min-width: 100% !important;
                            display: flex !important;
                            justify-content: center !important;

                            div[data-automation-id="CanvasSection"] {
                                padding-left: 10px;
                                padding-right: 10px;

                                .ControlZone {
                                    margin: 0;
                                    padding: 0;
                                }
                            }

                            @media (min-width: 768px) {
                                // If there are exactly 2 columns in the section, set them to 50% width
                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(2),
                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(2) ~ div[data-automation-id="CanvasSection"] {
                                    flex: 1 1 50% !important;
                                    max-width: 50% !important;
                                    width: 50% !important;
                                }
                            }

                            @media (min-width: 1225px) {
                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) {
                                  flex: 0 0 25% !important;
                                  min-width: 360px !important;
                                }

                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) ~ div[data-automation-id="CanvasSection"]:nth-child(2) {
                                  flex: 1 1 auto !important;
                                  min-width: 0 !important;
                                }

                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) ~ div[data-automation-id="CanvasSection"]:nth-child(3) {
                                  flex: 0 0 25% !important;
                                  min-width: 360px !important;
                                }
                            }

                            @media (min-width: 768px) and (max-width: 1224px) {
                                flex-wrap: wrap !important;

                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) {
                                  flex: 1 1 50% !important;
                                  max-width: 50% !important;
                                  width: 50% !important;
                                  order: 1 !important;
                                }

                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) ~ div[data-automation-id="CanvasSection"]:nth-child(2) {
                                  flex: 1 1 100% !important;
                                  max-width: 100% !important;
                                  width: 100% !important;
                                  order: -1 !important;
                                  margin-bottom: 20px !important;
                                }

                                >div[data-automation-id="CanvasSection"]:first-child:nth-last-child(3) ~ div[data-automation-id="CanvasSection"]:nth-child(3) {
                                  flex: 1 1 50% !important;
                                  max-width: 50% !important;
                                  width: 50% !important;
                                  order: 2 !important;
                                }
                            }

                            @media (max-width: 767px) {
                                flex-direction: column !important;

                                >div[data-automation-id="CanvasSection"] {
                                  flex: 1 1 100% !important;
                                  width: 100% !important;
                                  min-width: 100% !important;
                                  margin-bottom: 20px;
                                }
                            }

                            >div[data-automation-id="CanvasSection"]:only-child {
                              min-width: 100% !important;
                              flex: 1 1 100% !important;
                            }
                        }
                    }
                }
            }
        }
  }
`;

/**
 * If your command set uses the ClientSideComponentProperties JSON input,
 * it will be deserialized into the BaseExtension.properties object.
 * You can define an interface to describe it.
 */
export interface IBinatCorporateNavigationsApplicationCustomizerProperties {
  testMessage: string;
}

interface IPortalConfigurationItem {
  Id: number;
  Modified: string;
  StringType: string;
  StringValue: string;
}

type INavigationItem = IPortalNavigationItem;

interface IPortalListData {
  configuration: IPortalConfigurationItem[];
  navigation: INavigationItem[];
  navListName: string;
  /**
   * Absolute URL of the site's real welcome/home page, resolved from
   * SharePoint's Web.WelcomePage property. Empty string if it could not be resolved.
   */
  welcomePageUrl: string;
  updatedAt: string;
}

interface IOpenExchangeRatesResponse {
  timestamp?: number;
  rates: Record<string, number>;
}

interface ICurrencyListItem {
  Id: number;
  Title: string;
  Rate: number | string;
  Date: string;
}

interface IExchangeRatesCache {
  cachedAt: number;
  rates?: IExchangeRatesDisplay;
  lastApiAttemptDate?: string;
}

/** A Custom Action which can be run during execution of a Client Side Application */
export default class BinatCorporateNavigationsApplicationCustomizer extends BaseApplicationCustomizer<IBinatCorporateNavigationsApplicationCustomizerProperties> {
  private _topPlaceholder?: PlaceholderContent;
  private _isChromeHidden: boolean = true;
  private _portalConfiguration?: IPortalConfiguration;
  private _siteLogoObserver?: MutationObserver;
  private _exchangeRates?: IExchangeRatesDisplay;
  // Resolved dynamically (never hardcoded) from SharePoint's Web.WelcomePage property.
  private _welcomePageUrl: string = '';

  public onInit(): Promise<void> {
    // Read cache immediately to make initial loading decision
    this._loadCachedPortalConfiguration();
    this._loadCachedExchangeRates();

    // Check cache first and run initial lifecycle update
    this._updateLifecycle();

    // Fetch fresh data in the background and update layout dynamically when loaded
    void this._loadPortalListData();

    document.addEventListener("keydown", this._onKeyDown);
    this.context.application.navigatedEvent.add(
      this,
      this._onNavigation,
    );

    Log.info(LOG_SOURCE, `Initialized ${strings.Title}`);

    this.context.placeholderProvider.changedEvent.add(this, () => {
      if (this._isCurrentUrlInNavigation(this._portalConfiguration)) {
        this._renderPlaceholders();
      }
    });

    return Promise.resolve();
  }

  public onDispose(): void {
    document.removeEventListener("keydown", this._onKeyDown);
    this.context.application.navigatedEvent.remove(
      this,
      this._onNavigation,
    );
    this._removeChromeHidingStyles();
    this._removeSiteLogoReplacement();
    const styleId = 'binat-portal-homepage-style';
    document.getElementById(styleId)?.remove();
    super.onDispose();
  }

  /**
   * Normalizes a URL pathname for comparison: decoded, lowercased, no trailing slash.
   */
  private _normalizePath(path: string): string {
    return decodeURIComponent(path).toLowerCase().replace(/\/+$/, '');
  }

  /**
   * True if the given normalized path is the site root OR the site's actual
   * (dynamically resolved) welcome page - covers both the short and long form
   * of the home page URL, in either direction, without any hardcoded page name.
   */
  private _isHomePath(normalizedPath: string, sitePath: string): boolean {
    if (normalizedPath === sitePath) {
      return true;
    }
    if (this._welcomePageUrl) {
      try {
        const welcomePagePath = this._normalizePath(new URL(this._welcomePageUrl).pathname);
        if (normalizedPath === welcomePagePath) {
          return true;
        }
      } catch {
        // ignore malformed welcome page URL
      }
    }
    return false;
  }

  private _isCurrentUrlInNavigation(config: IPortalConfiguration | undefined): boolean {
    if (!config || !config.header || !config.header.navigation) {
      return false;
    }
    const currentUrl = new URL(window.location.href);
    const currentPath = this._normalizePath(currentUrl.pathname);
    const sitePath = this._normalizePath(this.context.pageContext.web.serverRelativeUrl);

    const isCurrentHome = this._isHomePath(currentPath, sitePath);

    return config.header.navigation.some((item) => {
      if (!item.IsActive || !item.Link || item.Link === '#') {
        return false;
      }
      try {
        const baseUrl = this.context.pageContext.web.absoluteUrl.replace(/\/$/, '') + '/';
        const linkUrl = new URL(item.Link, baseUrl);
        const linkPath = this._normalizePath(linkUrl.pathname);
        return linkUrl.origin === currentUrl.origin && (
          currentPath === linkPath ||
          (isCurrentHome && this._isHomePath(linkPath, sitePath))
        );
      } catch {
        return false;
      }
    });
  }

  private _updateLifecycle(): void {
    // This intentionally runs outside the navigation condition: the suite logo
    // is branded on every page of the site where this extension is installed.
    this._applySiteLogoReplacement();

    if (this._isCurrentUrlInNavigation(this._portalConfiguration)) {
      this._applyChromeHidingStyles();
      this._renderPlaceholders();
      this._renderFooterInCanvas();
      this._applyHomePageStyles();
    } else {
      this._removeChromeHidingStyles();
      // Remove portal shell header if rendered
      document.querySelectorAll('#binat-portal-shell, [data-role="portal-shell"]').forEach(el => el.remove());
      // Remove portal footer if rendered
      document.querySelectorAll('#binat-portal-footer, [data-role="portal-footer"]').forEach(el => el.remove());
      // Re-enable body scrolling or style defaults
      const styleId = 'binat-portal-homepage-style';
      document.getElementById(styleId)?.remove();
      if (this._topPlaceholder) {
        this._topPlaceholder.dispose();
        this._topPlaceholder = undefined;
      }
    }
  }


  private _onKeyDown = (event: KeyboardEvent): void => {
    if (
      event.key.toLowerCase() !== "r" ||
      !event.shiftKey ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.repeat
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (this._isChromeHidden) {
      this._removeChromeHidingStyles();
    } else {
      this._applyChromeHidingStyles();
    }
  };

  private _applyChromeHidingStyles(): void {
    let style = document.getElementById(
      CHROME_STYLE_ID,
    ) as HTMLStyleElement | null;

    if (!style) {
      style = document.createElement("style");
      style.id = CHROME_STYLE_ID;
      document.head.appendChild(style);
    }

    style.textContent = CHROME_HIDING_STYLES;
    this._isChromeHidden = true;
  }

  private _removeChromeHidingStyles(): void {
    document.getElementById(CHROME_STYLE_ID)?.remove();
    this._isChromeHidden = false;
  }

  private _renderFooterInCanvas = (): void => {
    window.requestAnimationFrame(() => {
      PortalShell.renderFooterInCanvas(this._portalConfiguration?.footer.text || '');
    });
  };

  private _renderPlaceholders(): void {
    if (!this._topPlaceholder) {
      this._topPlaceholder = this.context.placeholderProvider.tryCreateContent(
        PlaceholderName.Top,
        { onDispose: this._onTopDispose },
      );

    }

    this._renderPortalShell();
    this._renderFooterInCanvas();
  }

  private _onTopDispose = (): void => {
    this._topPlaceholder = undefined;
  };

  /**
   * Resolves the site's actual welcome/home page as an absolute URL, by reading
   * SharePoint's own Web.WelcomePage property. This works regardless of what the
   * page is actually named (Home.aspx, Default.aspx, or a fully custom name),
   * so no static/hardcoded page name is ever assumed.
   */
  private async _getWebWelcomePageUrl(): Promise<string> {
    const requestUrl = `${this.context.pageContext.web.absoluteUrl}/_api/web?$select=WelcomePage`;
    const response = await this.context.spHttpClient.get(
      requestUrl,
      SPHttpClient.configurations.v1,
      { headers: { Accept: 'application/json;odata=nometadata' } }
    );

    if (!response.ok) {
      throw new Error(`Could not load web welcome page (${response.status}).`);
    }

    const data = await response.json() as { WelcomePage?: string };
    const welcomePage = (data.WelcomePage || '').replace(/^\/+/, '');

    return welcomePage
      ? `${this.context.pageContext.web.absoluteUrl.replace(/\/$/, '')}/${welcomePage}`
      : '';
  }

  /**
   * Loads both lists plus the site's welcome page. Cached data is available first;
   * the cache is replaced only if SharePoint returns different data.
   */
  private async _loadPortalListData(): Promise<void> {
    const cacheKey = `${PORTAL_DATA_CACHE_PREFIX}:${this.context.pageContext.web.absoluteUrl}`;
    const cachedData = this._readPortalDataCache(cacheKey);

    try {
      const [configuration, welcomePageUrl] = await Promise.all([
        this._getListItems<IPortalConfigurationItem>(
          PORTAL_CONFIGURATION_LIST,
          'Id,Modified,StringType,StringValue'
        ),
        this._getWebWelcomePageUrl().catch(() => this._welcomePageUrl || '')
      ]);
      const navListName = configuration.find(
        (item) => item.StringType.trim().toLowerCase() === 'navlistname'
      )?.StringValue || '';
      const navigation = navListName
        ? await this._getListItems<INavigationItem>(
          navListName,
          'Id,Modified,Title,Link,IsActive,OpenInNewTab,ParentId,Order',
          'Order asc,Id asc'
        )
        : [];
      const latestData: IPortalListData = {
        configuration,
        navigation,
        navListName,
        welcomePageUrl,
        updatedAt: new Date().toISOString()
      };

      this._welcomePageUrl = welcomePageUrl;
      this._portalConfiguration = this._createPortalConfiguration(latestData);
      console.log('Binat portal configuration:', this._portalConfiguration);
      this._updateLifecycle();
      this._refreshExchangeRates().catch(() => undefined);

      if (!cachedData || !this._isSamePortalData(cachedData, latestData)) {
        localStorage.setItem(cacheKey, JSON.stringify(latestData));
      }
    } catch {
      Log.warn(LOG_SOURCE, 'Portal list data could not be refreshed. Cached data remains available.');
    }
  }

  private async _getListItems<T>(listTitle: string, select: string, orderBy: string = 'Id asc'): Promise<T[]> {
    const escapedListTitle = listTitle.replace(/'/g, "''");
    const requestUrl = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${escapedListTitle}')/items?$select=${select}&$orderby=${orderBy}`;
    const response = await this.context.spHttpClient.get(
      requestUrl,
      SPHttpClient.configurations.v1,
      { headers: { Accept: 'application/json;odata=nometadata' } }
    );

    if (!response.ok) {
      throw new Error(`Could not load '${listTitle}' (${response.status}).`);
    }

    return (await response.json() as { value: T[] }).value;
  }

  private _readPortalDataCache(cacheKey: string): IPortalListData | undefined {
    try {
      const serializedData = localStorage.getItem(cacheKey);
      return serializedData ? JSON.parse(serializedData) as IPortalListData : undefined;
    } catch {
      localStorage.removeItem(cacheKey);
      return undefined;
    }
  }

  private _isSamePortalData(previous: IPortalListData, current: IPortalListData): boolean {
    return JSON.stringify({
      configuration: previous.configuration,
      navigation: previous.navigation,
      navListName: previous.navListName,
      welcomePageUrl: previous.welcomePageUrl
    }) === JSON.stringify({
      configuration: current.configuration,
      navigation: current.navigation,
      navListName: current.navListName,
      welcomePageUrl: current.welcomePageUrl
    });
  }

  private _loadCachedPortalConfiguration(): void {
    const cachedData = this._readPortalDataCache(
      `${PORTAL_DATA_CACHE_PREFIX}:${this.context.pageContext.web.absoluteUrl}`
    );

    if (!cachedData) {
      return;
    }

    this._welcomePageUrl = cachedData.welcomePageUrl || '';
    this._portalConfiguration = this._createPortalConfiguration(cachedData);
    // console.log('Binat portal configuration (cache):', this._portalConfiguration);
  }

  private _renderPortalShell(): void {
    if (!this._topPlaceholder) {
      return;
    }

    const greetings = this._portalConfiguration?.header.greetings || '';
    const displayName = this.context.pageContext.user.displayName || '';
    const userName = greetings && displayName ? `${greetings} ${displayName}` : greetings;
    const accountName = this.context.pageContext.user.email || this.context.pageContext.user.loginName || '';
    const userPhotoUrl = accountName
      ? `${this.context.pageContext.web.absoluteUrl}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(accountName)}`
      : '';

    PortalShell.render(this._topPlaceholder.domElement, {
      configuration: this._portalConfiguration,
      userName,
      userPhotoUrl,
      exchangeRates: this._exchangeRates,
      onSearch: this._search,
      homeUrl: this.context.pageContext.web.absoluteUrl,
      welcomePageUrl: this._welcomePageUrl
    });
    this._renderFooterInCanvas();
  }

  private _search = (query: string): void => {
    const searchUrl = `${this.context.pageContext.web.absoluteUrl}/_layouts/15/search.aspx?q=${encodeURIComponent(query)}`;
    window.open(searchUrl, '_blank', 'noopener');
  };

  private _createPortalConfiguration(data: IPortalListData): IPortalConfiguration {
    const value = (stringType: string): string => {
      const normalizedStringType = stringType.trim().toLowerCase();
      return data.configuration.find(
        (item) => item.StringType.trim().toLowerCase() === normalizedStringType
      )?.StringValue || '';
    };

    return {
      header: {
        title: value('Title'),
        logoUrl: value('LogoUrl'),
        ms365LogoUrl: value('MS365LogoUrl'),
        searchPlaceHolder: value('SearchPlaceHolder'),
        greetings: value('Greetings'),
        exchangeRatesApiUrl: value('ExchangeRatesApiUrl'),
        exchangeRatesApiKey: value('ExchangeRatesAPIKey'),
        currencyListName: value('Currency_List'),
        navigation: this._buildNavigationTree(data.navigation)
      },
      footer: {
        text: value('FooterText')
      }
    };
  }

  private _getExchangeRatesCacheKey(): string {
    return `${EXCHANGE_RATES_CACHE_PREFIX}:${this.context.pageContext.web.absoluteUrl}`;
  }

  private _loadCachedExchangeRates(): void {
    try {
      const serialized = localStorage.getItem(this._getExchangeRatesCacheKey());
      if (!serialized) {
        return;
      }
      const cache = JSON.parse(serialized) as IExchangeRatesCache;
      if (cache.rates && Number.isFinite(cache.rates.usd) && Number.isFinite(cache.rates.eur) && cache.rates.lastUpdate) {
        this._exchangeRates = cache.rates;
      }
    } catch {
      localStorage.removeItem(this._getExchangeRatesCacheKey());
    }
  }

  private async _refreshExchangeRates(): Promise<void> {
    const apiUrl = this._portalConfiguration?.header.exchangeRatesApiUrl?.trim();
    const apiKey = this._portalConfiguration?.header.exchangeRatesApiKey?.trim();
    const currencyListName = this._portalConfiguration?.header.currencyListName?.trim();
    this._logExchangeRates('Starting refresh.', {
      apiUrlConfigured: !!apiUrl,
      apiKeyConfigured: !!apiKey,
      currencyListName: currencyListName || '(not configured)'
    });
    if (!apiUrl || !apiKey || !currencyListName) {
      this._logExchangeRates('Refresh stopped because a Portal Configuration value is missing.');
      Log.warn(LOG_SOURCE, 'Exchange rates were not refreshed because ExchangeRatesApiUrl, ExchangeRatesAPIKey, or Currency_List is not configured.');
      return;
    }

    try {
      const today = this._getIsraelDateKey();
      const cache = this._readExchangeRatesCache();
      const storedRates = await this._getLatestStoredExchangeRates(currencyListName);
      this._logExchangeRates('Loaded stored SharePoint rates.', { today, storedRates });
      if (storedRates) {
        this._exchangeRates = storedRates;
        this._writeExchangeRatesCache(cache);
        this._renderPortalShell();
      }

      // A complete current-day record is the shared, SharePoint-backed cache.
      // It avoids any external request for every visitor after the first update.
      if (storedRates && this._getIsraelDateKey(storedRates.lastUpdate) === today) {
        this._logExchangeRates('Using current Israel-date data from the SharePoint list; API call skipped.');
        return;
      }

      // If this browser has already attempted today's refresh, retain the
      // latest stored publication rather than repeatedly calling the API.
      if (storedRates && cache?.lastApiAttemptDate === today) {
        this._logExchangeRates('Using latest stored data; API call skipped.', {
          alreadyAttemptedToday: cache?.lastApiAttemptDate === today
        });
        return;
      }

      const requestUrl = new URL(apiUrl);
      requestUrl.searchParams.set('app_id', apiKey);
      requestUrl.searchParams.set('symbols', 'ILS,EUR');
      this._logExchangeRates('Requesting Open Exchange Rates.', { endpoint: requestUrl.origin + requestUrl.pathname, symbols: 'ILS,EUR' });
      const response = await this.context.httpClient.get(requestUrl.href, HttpClient.configurations.v1);
      if (!response.ok) {
        this._logExchangeRates('Open Exchange Rates request failed.', { status: response.status, body: await response.text() });
        throw new Error(`Exchange-rate API returned ${response.status}.`);
      }
      const data = await response.json() as IOpenExchangeRatesResponse;
      const ilsRate = data.rates?.ILS;
      const eurRate = data.rates?.EUR;
      if (!Number.isFinite(ilsRate) || !Number.isFinite(eurRate) || !ilsRate || !eurRate) {
        throw new Error('Exchange-rate API response did not contain valid USD and EUR entries.');
      }

      const lastUpdate = new Date((data.timestamp || Math.floor(Date.now() / 1000)) * 1000).toISOString();
      const freshRates: IExchangeRatesDisplay = {
        // Open Exchange Rates uses USD as its base currency.
        usd: ilsRate,
        eur: ilsRate / eurRate,
        lastUpdate
      };
      this._logExchangeRates('Received and converted API rates.', { freshRates, sourceTimestamp: data.timestamp });
      await this._saveCurrencyRates(currencyListName, freshRates);
      this._exchangeRates = freshRates;
      this._writeExchangeRatesCache({ ...cache, lastApiAttemptDate: today });
      this._renderPortalShell();
    } catch (error) {
      console.error('[Binat Currency] Exchange-rate refresh failed.', error);
      Log.warn(LOG_SOURCE, `Exchange rates could not be refreshed. Cached rates remain available. ${error instanceof Error ? error.message : ''}`);
    }
  }

  private _readExchangeRatesCache(): IExchangeRatesCache | undefined {
    try {
      const serialized = localStorage.getItem(this._getExchangeRatesCacheKey());
      return serialized ? JSON.parse(serialized) as IExchangeRatesCache : undefined;
    } catch {
      localStorage.removeItem(this._getExchangeRatesCacheKey());
      return undefined;
    }
  }

  private _writeExchangeRatesCache(cache?: Partial<IExchangeRatesCache>): void {
    localStorage.setItem(this._getExchangeRatesCacheKey(), JSON.stringify({
      ...cache,
      cachedAt: Date.now(),
      rates: this._exchangeRates
    }));
  }

  private _getIsraelDateKey(value: Date | string = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date(value));
    const part = (type: string): string => parts.find((item) => item.type === type)?.value || '';
    return `${part('year')}-${part('month')}-${part('day')}`;
  }

  private async _getLatestStoredExchangeRates(listName: string): Promise<IExchangeRatesDisplay | undefined> {
    const escapedListName = listName.replace(/'/g, "''");
    const listUrl = `${this.context.pageContext.web.absoluteUrl}/_api/web/lists/getbytitle('${escapedListName}')/items?$select=Id,Title,Rate,Date&$filter=(Title eq 'USD' or Title eq 'EUR')&$orderby=Date desc&$top=5000&_=${Date.now()}`;
    const response = await this.context.spHttpClient.get(listUrl, SPHttpClient.configurations.v1, {
      headers: { Accept: 'application/json;odata=nometadata', 'Cache-Control': 'no-cache' }
    });
    if (!response.ok) {
      const body = await response.text();
      this._logExchangeRates('SharePoint list read failed.', { listName, status: response.status, body });
      throw new Error(`Could not load '${listName}' (${response.status}): ${body}`);
    }
    const items = (await response.json() as { value: ICurrencyListItem[] }).value;
    this._logExchangeRates('SharePoint list read succeeded.', { listName, itemCount: items.length, items });
    const usd = items.find((item) => item.Title?.toUpperCase() === 'USD' && Number.isFinite(Number(item.Rate)));
    const eur = items.find((item) => item.Title?.toUpperCase() === 'EUR' && Number.isFinite(Number(item.Rate)));
    if (!usd || !eur) {
      return undefined;
    }
    const lastUpdate = new Date(Math.min(new Date(usd.Date).getTime(), new Date(eur.Date).getTime())).toISOString();
    return { usd: Number(usd.Rate), eur: Number(eur.Rate), lastUpdate };
  }

  private async _saveCurrencyRates(listName: string, rates: IExchangeRatesDisplay): Promise<void> {
    const existing = await this._getLatestStoredExchangeRates(listName);
    if (existing && this._getIsraelDateKey(existing.lastUpdate) === this._getIsraelDateKey(rates.lastUpdate)) {
      return;
    }
    this._logExchangeRates('Saving fresh rates to SharePoint through PnPjs.', { listName, rates });
    try {
      // PnPjs creates the correctly shaped SharePoint list-item request. This
      // is the same write approach used in the supplied CurrencyDisplay web part.
      const list = spfi().using(SPFx(this.context)).web.lists.getByTitle(listName);
      await Promise.all([
        // The configured Rate column is a SharePoint text field, as in the
        // supplied CurrencyDisplay web part, so persist a fixed-decimal string.
        list.items.add({ Title: 'USD', Rate: rates.usd.toFixed(4), Date: rates.lastUpdate }),
        list.items.add({ Title: 'EUR', Rate: rates.eur.toFixed(4), Date: rates.lastUpdate })
      ]);
      this._logExchangeRates('Fresh USD and EUR rates saved to SharePoint.', { listName });
    } catch (error) {
      console.error('[Binat Currency] SharePoint list write failed.', error);
      throw error;
    }
  }

  private _logExchangeRates(message: string, details?: unknown): void {
    console.info(`[Binat Currency] ${message}`, details || '');
  }

  /**
   * Replaces the Microsoft 365 suite logo with the site's configured MS365LogoUrl
   * (falling back to LogoUrl if MS365LogoUrl is not set).
   * The suite navigation can be recreated during modern-page navigation, so an
   * observer reapplies the class only when SharePoint renders a new logo.
   */
  private _applySiteLogoReplacement(): void {
    const ms365LogoUrl = this._portalConfiguration?.header.ms365LogoUrl?.trim();
    const logoUrl = ms365LogoUrl || this._portalConfiguration?.header.logoUrl?.trim() || '';
    if (!logoUrl) {
      this._removeSiteLogoReplacement();
      return;
    }

    let parsedLogoUrl: URL;
    try {
      parsedLogoUrl = new URL(logoUrl, this.context.pageContext.web.absoluteUrl);
    } catch {
      Log.warn(LOG_SOURCE, 'MS365LogoUrl is not a valid URL. The Microsoft 365 logo was left unchanged.');
      this._removeSiteLogoReplacement();
      return;
    }

    let style = document.getElementById(SITE_LOGO_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = SITE_LOGO_STYLE_ID;
      document.head.appendChild(style);
    }

    const cssLogoUrl = parsedLogoUrl.href.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    style.textContent = `
      .${SITE_LOGO_CLASS} {
        display: inline-block !important;
        width: 120px !important;
        min-width: 120px !important;
        background-image: url("${cssLogoUrl}") !important;
        background-position: left center !important;
        background-repeat: no-repeat !important;
        background-size: contain !important;
        color: transparent !important;
        text-shadow: none !important;
      }
      .${SITE_LOGO_CLASS} > *,
      .${SITE_LOGO_CLASS} [data-icon-name] {
        visibility: hidden !important;
      }
    `;

    this._markSuiteLogo(parsedLogoUrl.href);
    if (!this._siteLogoObserver) {
      this._siteLogoObserver = new MutationObserver(() => this._markSuiteLogo(parsedLogoUrl.href));
      this._siteLogoObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  private _markSuiteLogo(logoUrl: string): void {
    // This is the current tenant-logo structure in the Microsoft 365 suite bar.
    // Replacing the image source keeps the original link and SharePoint layout.
    const tenantLogo = document.querySelector<HTMLImageElement>(
      '#O365_MainLink_TenantLogo_container #O365_MainLink_TenantLogoImg'
    );
    if (tenantLogo) {
      if (tenantLogo.dataset.binatOriginalSrc === undefined) {
        tenantLogo.dataset.binatOriginalSrc = tenantLogo.getAttribute('src') || '';
      }
      if (tenantLogo.dataset.binatOriginalSrcset === undefined) {
        tenantLogo.dataset.binatOriginalSrcset = tenantLogo.getAttribute('srcset') || '';
      }
      if (tenantLogo.getAttribute('src') !== logoUrl) {
        tenantLogo.setAttribute('src', logoUrl);
        tenantLogo.removeAttribute('srcset');
      }
      tenantLogo.style.objectFit = 'contain';
      return;
    }

    // SharePoint has used both data-automation-id and data-automationid across
    // shell versions. Each selector identifies the existing clickable suite logo
    // so the replacement retains its original accessibility and navigation.
    const suiteLogos = document.querySelectorAll<HTMLElement>([
      // Current tenant markup: the visible "SharePoint" brand is O365_AppName.
      '#O365_SuiteBranding_container #O365_AppName',
      '#O365_AppName',
      // Current SharePoint suite bar markup (the selector used in the supplied reference).
      '#O365_NavHeader #O365_MainLink',
      '#O365_MainLink',
      '#O365_MainLink_Logo',
      '[data-automation-id="O365_MainLink_Logo"]',
      '[data-automationid="O365_MainLink_Logo"]',
      '[data-automation-id="SuiteNavLogo"]',
      '[data-automationid="SuiteNavLogo"]'
    ].join(', '));
    suiteLogos.forEach((suiteLogo) => suiteLogo.classList.add(SITE_LOGO_CLASS));
  }

  private _removeSiteLogoReplacement(): void {
    this._siteLogoObserver?.disconnect();
    this._siteLogoObserver = undefined;
    document.getElementById(SITE_LOGO_STYLE_ID)?.remove();
    document.querySelectorAll(`.${SITE_LOGO_CLASS}`).forEach((element) => {
      element.classList.remove(SITE_LOGO_CLASS);
    });
    document.querySelectorAll<HTMLImageElement>('[data-binat-original-src]').forEach((image) => {
      image.setAttribute('src', image.dataset.binatOriginalSrc || '');
      if (image.dataset.binatOriginalSrcset) {
        image.setAttribute('srcset', image.dataset.binatOriginalSrcset);
      }
      image.style.objectFit = '';
      delete image.dataset.binatOriginalSrc;
      delete image.dataset.binatOriginalSrcset;
    });
  }

  private _buildNavigationTree(items: INavigationItem[]): INavigationItem[] {
    const activeItems = items
      .filter((item) => item.IsActive)
      .map((item) => ({ ...item, Children: [] as INavigationItem[] }));
    const itemsById = new Map<number, INavigationItem>(activeItems.map((item) => [item.Id, item]));
    const roots: INavigationItem[] = [];

    activeItems.forEach((item) => {
      const parent = item.ParentId ? itemsById.get(item.ParentId) : undefined;
      if (parent) {
        parent.Children!.push(item);
      } else {
        roots.push(item);
      }
    });

    const sortItems = (entries: INavigationItem[]): void => {
      entries.sort((first, second) => (first.Order ?? Number.MAX_SAFE_INTEGER) - (second.Order ?? Number.MAX_SAFE_INTEGER) || first.Id - second.Id);
      entries.forEach((entry) => sortItems(entry.Children || []));
    };

    sortItems(roots);
    return roots;
  }

  private _onNavigation = (): void => {
    this._updateLifecycle();
  };

  private _applyHomePageStyles(): void {
    const isHomePage = !!(this.context.pageContext.legacyPageContext as any)?.isWebWelcomePage;

    const styleId = 'binat-portal-homepage-style';
    let style = document.getElementById(styleId) as HTMLStyleElement | null;

    if (isHomePage) {
      if (!style) {
        style = document.createElement("style");
        style.id = styleId;
        document.head.appendChild(style);
      }
      style.textContent = `
        @media (min-width: 768px) and (max-width: 1024px) {
          #spPageCanvasContent div[data-automation-id="CanvasZone"] {
            padding: 12px 50px !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] {
            flex-wrap: wrap !important;
            display: flex !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(1) {
            flex: 0 0 calc(50% - 8px) !important;
            order: 2 !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(2) {
            flex: 0 0 100% !important;
            order: 1 !important;
            margin-bottom: 20px !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(3) {
            flex: 0 0 calc(50% - 8px) !important;
            order: 3 !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"] div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:only-child {
            flex: 0 0 100% !important;
            min-width: 100% !important;
          }
        }
        @media (max-width: 767px) {
          #spPageCanvasContent div[data-automation-id="CanvasZone"] {
            padding: 12px 16px !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] {
            flex-wrap: wrap !important;
            display: flex !important;
            flex-direction: column !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(1) {
            flex: 0 0 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            margin-bottom: 20px !important;
            order: 2 !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(2) {
            flex: 0 0 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            margin-bottom: 20px !important;
            order: 1 !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"]:first-of-type div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:nth-child(3) {
            flex: 0 0 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            margin-bottom: 20px !important;
            order: 3 !important;
          }
          #spPageCanvasContent div[data-automation-id="CanvasZone"] div[data-automation-id="CanvasZone-SectionContainer"] > div[data-automation-id="CanvasSection"]:only-child {
            flex: 0 0 100% !important;
            min-width: 100% !important;
          }
        }
      `;
    } else {
      if (style) {
        style.remove();
      }
    }
  }

}
