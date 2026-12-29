import { IPortalConfiguration, IPortalNavigationItem } from '../models/PortalConfiguration';

export interface IPortalShellOptions {
  configuration?: IPortalConfiguration;
  userName?: string;
  userPhotoUrl?: string;
  onSearch?: (query: string) => void;
  homeUrl?: string;
  welcomePageUrl?: string;
  exchangeRates?: IExchangeRatesDisplay;
}

export interface IExchangeRatesDisplay {
  usd: number;
  eur: number;
  lastUpdate: string;
}

function formatIsraelDate(value: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(value));
}

function formatRate(rate: number): string {
  return Number(rate).toLocaleString('en-US', {
    useGrouping: false,
    maximumFractionDigits: 4
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[character] || character));
}

function isCurrentPageLink(link: string, homeUrl?: string, welcomePageUrl?: string): boolean {
  if (!link) {
    return false;
  }

  try {
    const currentUrl = new URL(window.location.href);
    const baseUrl = homeUrl ? homeUrl.replace(/\/$/, '') + '/' : window.location.origin;
    const linkUrl = new URL(link, baseUrl);

    const normalizePath = (path: string): string =>
      decodeURIComponent(path).toLowerCase().replace(/\/+$/, '');

    const currentPath = normalizePath(currentUrl.pathname);
    const linkPath = normalizePath(linkUrl.pathname);
    const sitePath = homeUrl ? normalizePath(new URL(homeUrl).pathname) : '';
    const welcomePagePath = welcomePageUrl ? normalizePath(new URL(welcomePageUrl).pathname) : '';

    const isHomePath = (p: string): boolean =>
      (!!sitePath && p === sitePath) || (!!welcomePagePath && p === welcomePagePath);

    const isCurrentHome = isHomePath(currentPath);

    return linkUrl.origin === currentUrl.origin && (
      currentPath === linkPath ||
      (isCurrentHome && isHomePath(linkPath))
    );
  } catch {
    return false;
  }
}

function renderNavigation(items: IPortalNavigationItem[], homeUrl?: string, welcomePageUrl?: string): string {
  return items.map((item) => {
    const children = item.Children || [];
    const hasChildren = children.length > 0;
    const hasLink = !!item.Link && item.Link.trim() !== '#';
    const isActive = hasLink && isCurrentPageLink(item.Link, homeUrl, welcomePageUrl);
    const activeClass = isActive ? ' active' : '';
    const itemLabel = escapeHtml(item.Title);
    const navigationControl = hasLink
      ? `<a class="nav-link${activeClass}" href="${isActive ? '#' : escapeHtml(item.Link)}" onclick="${isActive ? 'event.preventDefault();' : ''}" data-interception="off"${item.OpenInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${itemLabel}</a>`
      : `<span class="nav-label${activeClass}">${itemLabel}</span>`;
    const childToggle = hasChildren
      ? `<button class="submenu-toggle" type="button" aria-label="Open ${itemLabel} submenu" aria-expanded="false"><span></span></button>`
      : '';

    return `<div class="nav-item${hasChildren ? ' has-children' : ''}">
      <div class="nav-item-content">${navigationControl}${childToggle}</div>
      ${hasChildren ? `<div class="submenu">${renderNavigation(children, homeUrl, welcomePageUrl)}</div>` : ''}
    </div>`;
  }).join('');
}

/** Renders the corporate navigation shown above every SharePoint page. */
export class PortalShell {
  private static _removeOutsideClickHandler?: () => void;

  public static render(target: HTMLElement | undefined = document.body, options: IPortalShellOptions = {}): void {
    if (!target) {
      return;
    }

    document
      .querySelectorAll<HTMLElement>('#binat-portal-shell, [data-role="portal-shell"]')
      .forEach((element) => element.remove());

    const configuration = options.configuration;
    const portalLabel = configuration?.header.title || '';
    const brandLogoUrl = configuration?.header.logoUrl || '';
    const searchPlaceholder = configuration?.header.searchPlaceHolder || '';
    const searchTerm = new URL(window.location.href).searchParams.get('q') || '';
    const userName = options.userName || '';
    const userPhotoUrl = options.userPhotoUrl || '';
    const brandLogoHtml = brandLogoUrl
      ? `<img class="brand-logo" src="${escapeHtml(brandLogoUrl)}" alt="${escapeHtml(portalLabel)}" />`
      : '';
    const navigationHtml = renderNavigation(configuration?.header.navigation || [], options.homeUrl, options.welcomePageUrl);
    const israelToday = formatIsraelDate();
    const publicationDate = options.exchangeRates ? formatIsraelDate(options.exchangeRates.lastUpdate) : '';
    const exchangeRatesHtml = options.exchangeRates
      ? `<span class="exchange-rates-values" dir="ltr"><span title="USD">$</span> ${formatRate(options.exchangeRates.usd)}&nbsp; | &nbsp;<span title="EUR">€</span> ${formatRate(options.exchangeRates.eur)}</span>${publicationDate !== israelToday ? `<span class="exchange-rates-publication">(נכון ל־${publicationDate})</span>` : ''}`
      : '<span class="exchange-rates-unavailable">שערי מטבע אינם זמינים כרגע</span>';

    const shell = document.createElement('div');
    shell.id = 'binat-portal-shell';
    shell.setAttribute('data-role', 'portal-shell');

    shell.innerHTML = `
      <style>
        #binat-portal-shell {
          width: 100vw !important;
          max-width: none !important;
          position: relative;
          color: #344054;
          background: #ffffff;
          direction: rtl;
          font-family: 'Assistant', 'Segoe UI', Tahoma, sans-serif;
          box-shadow: 0 2px 10px rgba(226, 35, 26, 0.06) !important;
          border-bottom: 2px solid #ededed;
        }

        #binat-portal-shell * { box-sizing: border-box; }

        #binat-portal-shell .binat-header {
          position: relative;
          display: block !important;
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
          background: #ffffff;
        }

        #binat-portal-shell .header-top {
          min-height: 78px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 32px;
        }

        #binat-portal-shell .logo-area,
        #binat-portal-shell .user-area {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          min-width: 0;
        }

        #binat-portal-shell .logo-area {
          gap: 14px;
          color: inherit;
          text-decoration: none;
        }

        #binat-portal-shell .brand-logo {
          display: block;
          width: auto;
          height: 43px;
          max-width: 190px;
          object-fit: contain;
        }

        #binat-portal-shell .logo-sep {
          width: 1px;
          height: 28px;
          background: #e5e7eb;
        }

        #binat-portal-shell .portal-label {
          color: #64748b;
          font-size: 15px;
          font-weight: 500;
          white-space: nowrap;
        }

        #binat-portal-shell .search-area {
          width: 520px;
          max-width: 100%;
          flex: 0 1 520px;
          min-width: 160px;
        }

        #binat-portal-shell .market-search-group {
          display: flex;
          align-items: center;
          flex: 0 1 auto;
          min-width: 0;
          max-width: 100%;
          gap: 12px;
          direction: rtl;
        }

        #binat-portal-shell .search-inner {
          display: flex;
          align-items: center;
          gap: 10px;
          height: 40px;
          padding: 0 17px;
          border: 2px solid #ef2b2d;
          border-radius: 999px;
          background: #ffffff;
          transition: box-shadow .2s ease;
        }

        #binat-portal-shell .search-inner:focus-within {
          box-shadow: 0 0 0 3px rgba(239, 43, 45, .16);
        }

        #binat-portal-shell .search-icon {
          width: 17px;
          height: 17px;
          fill: none;
          stroke: #a3adbb;
          stroke-width: 2.25;
          flex: 0 0 auto;
        }

        #binat-portal-shell .search-button {
          display: grid;
          place-items: center;
          padding: 0;
          border: 0;
          color: inherit;
          background: transparent;
          cursor: pointer;
        }

        #binat-portal-shell .search-inner input {
          min-width: 0;
          flex: 1;
          border: 0;
          outline: 0;
          color: #475467;
          background: transparent;
          font: 400 14px 'Assistant', 'Segoe UI', sans-serif;
          text-align: right;
          direction: rtl;
        }

        #binat-portal-shell .search-inner input::placeholder { color: #a3adbb; }

        #binat-portal-shell .user-area { gap: 11px; }

        #binat-portal-shell .exchange-rates {
          display: flex;
          flex: 0 0 auto;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-width: 182px;
          min-height: 58px;
          padding: 7px 13px;
          border: 1px dashed #98a2b3;
          border-radius: 5px;
          color: #475467;
          background: #f8fafc;
          font-size: 12px;
          line-height: 1.45;
          text-align: center;
          white-space: nowrap;
        }

        #binat-portal-shell .exchange-rates-date { color: #344054; font-size: 14px; font-weight: 700; }
        #binat-portal-shell .exchange-rates-values { color: #475467; }
        #binat-portal-shell .exchange-rates-publication { color: #667085; font-size: 11px; }
        #binat-portal-shell .exchange-rates-unavailable { color: #667085; font-size: 11px; }

        #binat-portal-shell .user-name {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          color: #344054;
          font-size: 15px;
          font-weight: 700;
          white-space: nowrap;
        }

        #binat-portal-shell .avatar-circle {
          position: relative;
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          overflow: hidden;
          border: 2px solid #fac4c2;
          border-radius: 50%;
          color: #ef2b2d;
          background: linear-gradient(135deg, #ededed, #e3e3e3);
        }

        #binat-portal-shell .avatar-photo {
          position: absolute;
          inset: 0;
          z-index: 1;
          width: 100%;
          height: 100%;
          object-fit: cover;
          background: #ffffff;
        }

        #binat-portal-shell .avatar-icon {
          width: 25px;
          height: 25px;
          fill: none;
          stroke: currentColor;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-width: 1.8;
        }

        #binat-portal-shell .header-nav {
          display: flex;
          justify-content: center;
          align-items: stretch;
          gap: 56px;
          min-height: 52px;
          border-top: 1px solid #eef1f4;
          margin: 0;
        }

        #binat-portal-shell .header-nav .nav-link,
        #binat-portal-shell .header-nav .nav-label {
          display: flex;
          align-items: center;
          border-bottom: 2px solid transparent;
          color: #596579;
          font-size: 14.5px;
          font-weight: 500;
          min-height: 52px;
          padding: 14px 0 10px;
          text-decoration: none;
          white-space: nowrap;
          transition: color .2s ease, border-color .2s ease;
        }

        #binat-portal-shell .header-nav .nav-link:hover,
        #binat-portal-shell .header-nav .nav-link.active,
        #binat-portal-shell .header-nav .nav-label.active {
          border-bottom-color: #ef2b2d;
          color: #ef2b2d;
        }

        #binat-portal-shell .header-nav .nav-item {
          position: relative;
          display: flex;
          flex: 0 0 auto;
        }

        #binat-portal-shell .header-nav .nav-item-content {
          display: flex;
          height: 100%;
          align-items: stretch;
        }

        #binat-portal-shell .header-nav .submenu {
          position: absolute;
          z-index: 30;
          top: calc(100% + 2px);
          right: 0;
          display: none;
          min-width: 190px;
          padding: 6px 12px;
          border: 1px solid #eef1f4;
          border-top: 2px solid #ef2b2d;
          background: #ffffff;
          box-shadow: 0 10px 20px rgba(16, 24, 40, .12);
        }

        #binat-portal-shell .header-nav .nav-item.menu-open > .submenu {
          display: block;
        }

        #binat-portal-shell .header-nav .submenu .nav-item {
          width: 100%;
        }

        #binat-portal-shell .header-nav .submenu .nav-item-content {
          width: 100%;
          justify-content: space-between;
          border-bottom: 1px solid #eef1f4;
        }

        #binat-portal-shell .header-nav .submenu .nav-item:last-child > .nav-item-content {
          border-bottom: 0;
        }

        #binat-portal-shell .header-nav .submenu .nav-link,
        #binat-portal-shell .header-nav .submenu .nav-label {
          min-height: 40px;
          flex: 1;
          padding: 10px 4px;
          border-bottom: 0;
        }

        #binat-portal-shell .header-nav .submenu .submenu {
          top: -8px;
          right: calc(100% + 12px);
        }

        #binat-portal-shell .submenu-toggle {
          display: grid;
          width: 28px;
          height: 100%;
          min-height: 36px;
          place-items: center;
          padding: 0;
          border: 0;
          color: #ef2b2d;
          background: transparent;
          cursor: pointer;
        }

        #binat-portal-shell .submenu-toggle span {
          width: 8px;
          height: 8px;
          border-bottom: 2px solid currentColor;
          border-left: 2px solid currentColor;
          transform: rotate(-45deg);
          transition: transform .2s ease;
        }

        #binat-portal-shell .nav-item.menu-open > .nav-item-content .submenu-toggle span {
          transform: rotate(135deg);
        }

        #binat-portal-shell .mobile-nav-container {
          position: relative;
        }

        #binat-portal-shell .menu-toggle {
          display: none;
        }

        @media (max-width: 1199px) {
          #binat-portal-shell .binat-header { padding: 0 32px; }
          #binat-portal-shell .header-top { gap: 24px; }
          #binat-portal-shell .search-area { width: 420px; flex: 0 1 420px; min-width: 160px; }
          #binat-portal-shell .exchange-rates { min-width: 166px; padding-inline: 9px; }
          #binat-portal-shell .header-nav { gap: 42px; }
        }

        @media (max-width: 1626px) {
        #binat-portal-shell .binat-header { padding: 0 32px; }
        }

        @media (max-width: 1023px) {
          #binat-portal-shell .binat-header { padding: 0 20px; }
          #binat-portal-shell .header-top {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto auto;
            grid-template-areas:
              'brand rates user'
              'search search search';
            gap: 12px 20px;
            min-height: 0;
            padding: 12px 0;
          }
          #binat-portal-shell .logo-area { grid-area: brand; justify-self: start; }
          #binat-portal-shell .user-area { grid-area: user; justify-self: end; }
          #binat-portal-shell .search-area {
            grid-area: unset;
            display: flex;
            align-items: center;
            gap: 10px;
            direction: rtl;
            width: auto;
            flex: 1;
            flex-basis: auto;
          }
          #binat-portal-shell .market-search-group {
            grid-area: search;
            width: 100%;
          }
          #binat-portal-shell .exchange-rates {
            grid-area: rates;
            min-height: 48px;
          }
          #binat-portal-shell .search-inner { flex: 1; direction: rtl; }
          #binat-portal-shell .mobile-nav-container {
            position: static;
          }
          #binat-portal-shell .menu-toggle {
            display: grid;
            flex: 0 0 auto;
            width: 44px;
            height: 44px;
            place-content: center;
            gap: 5px;
            margin: 0;
            padding: 0;
            border: 1px solid #fac4c2;
            border-radius: 7px;
            color: #ef2b2d;
            background: #ffffff;
            cursor: pointer;
          }
          #binat-portal-shell .menu-toggle span {
            display: block;
            width: 20px;
            height: 2px;
            border-radius: 999px;
            background: currentColor;
          }
          #binat-portal-shell .header-nav {
            position: absolute;
            z-index: 20;
            top: calc(100% + 8px);
            right: 12px;
            left: 12px;
            display: none;
            flex-direction: column;
            align-items: stretch;
            gap: 0;
            min-height: 0;
            margin: 0;
            padding: 6px 12px;
            border: 1px solid #f1dddd;
            border-top: 3px solid #ef2b2d;
            border-radius: 14px;
            background: #ffffff;
            box-shadow: 0 16px 32px rgba(16, 24, 40, .14);
            direction: rtl;
            overflow: hidden;
          }
          #binat-portal-shell .header-nav.is-open {
            display: flex;
          }
          #binat-portal-shell .header-nav .nav-link,
          #binat-portal-shell .header-nav .nav-label {
            min-height: 50px;
            justify-content: flex-start;
            padding: 12px 10px;
            border-bottom: 0;
            border-radius: 8px;
            font-size: 15px;
          }
          #binat-portal-shell .header-nav .nav-link:last-child,
          #binat-portal-shell .header-nav .nav-label:last-child {
            border-bottom: 0;
          }
          #binat-portal-shell .header-nav .nav-item {
            display: block;
            width: 100%;
          }
          #binat-portal-shell .header-nav .nav-item-content {
            width: 100%;
            align-items: center;
            border-bottom: 1px solid #f0f1f3;
          }
          #binat-portal-shell .header-nav .nav-item-content:hover {
            background: #fff8f8;
          }
          #binat-portal-shell .header-nav .nav-item-content > .nav-link,
          #binat-portal-shell .header-nav .nav-item-content > .nav-label {
            flex: 1;
            border-bottom: 0;
          }
          #binat-portal-shell .header-nav .nav-item:hover > .submenu {
            display: none;
          }
          #binat-portal-shell .header-nav .nav-item.menu-open > .submenu {
            position: static;
            display: block;
            width: 100%;
            min-width: 0;
            margin: 2px 12px 6px;
            padding: 0 10px;
            border: 0;
            border-right: 3px solid #ef2b2d;
            border-radius: 0;
            background: #fffafa;
            box-shadow: none;
          }
          #binat-portal-shell .header-nav .submenu .submenu {
            position: static;
            margin: 4px 4px 8px;
            border-right-color: #fac4c2;
            background: #ffffff;
          }
          #binat-portal-shell .header-nav .submenu .nav-item-content {
            border-bottom: 1px solid #f7e9e9;
          }
          #binat-portal-shell .submenu-toggle {
            display: grid;
            width: 32px;
            height: 32px;
            margin: 0 6px;
            place-items: center;
            padding: 0;
            border: 0;
            border-radius: 0;
            color: #ef2b2d;
            background: transparent;
            cursor: pointer;
            outline: none;
          }
          #binat-portal-shell .submenu-toggle:focus-visible {
            box-shadow: 0 0 0 3px rgba(239, 43, 45, .18);
          }
          #binat-portal-shell .submenu-toggle span {
            width: 9px;
            height: 9px;
            border-bottom: 2px solid currentColor;
            border-left: 2px solid currentColor;
            transform: rotate(-45deg);
            transition: transform .2s ease;
          }
          #binat-portal-shell .nav-item.menu-open > .nav-item-content .submenu-toggle span {
            transform: rotate(135deg);
          }
        }

        @media (max-width: 640px) {
          #binat-portal-shell .binat-header { padding: 0 16px; }
          #binat-portal-shell .brand-logo { height: 38px; max-width: 145px; }
          #binat-portal-shell .logo-area { gap: 10px; }
          #binat-portal-shell .logo-sep,
          #binat-portal-shell .portal-label { display: none; }
          #binat-portal-shell .exchange-rates {
            min-width: 0;
            padding: 5px 7px;
            font-size: 11px;
          }
          #binat-portal-shell .exchange-rates-date { font-size: 12px; }
          #binat-portal-shell .exchange-rates-publication { display: none; }
          #binat-portal-shell .user-area { gap: 8px; }
          #binat-portal-shell .user-name { font-size: 13px; }
          #binat-portal-shell .avatar-circle { width: 36px; height: 36px; }
          #binat-portal-shell .header-nav { padding: 6px 16px; }
          #binat-portal-shell .header-nav .nav-link,
          #binat-portal-shell .header-nav .nav-label { font-size: 14px; }
        }

        @media (max-width: 425px) {
          #binat-portal-shell .binat-header { padding-inline: 8px; }
          #binat-portal-shell .header-top {
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-areas:
              'brand user'
              'search search';
            gap: 10px 8px;
          }
          #binat-portal-shell .market-search-group {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto auto;
            align-items: center;
            gap: 8px;
            min-width: 0;
            max-width: 100%;
            width: 100%;
          }
          #binat-portal-shell .market-search-group .search-area {
            grid-area: auto;
            grid-row: 1;
            grid-column: 1;
            width: 100%;
            min-width: 0;
            flex: 1 1 0;
            gap: 6px;
            direction: rtl;
          }
          #binat-portal-shell .market-search-group .exchange-rates {
            grid-area: auto;
            grid-row: 2;
            grid-column: 1;
            justify-self: center;
            width: min(180px, 100%);
            min-width: 0;
            min-height: 46px;
            margin: 0;
            padding: 4px 8px;
            font-size: 10px;
            line-height: 1.35;
          }
          #binat-portal-shell .exchange-rates-date { font-size: 11px; }
          #binat-portal-shell .search-inner { min-width: 0; width: 100%; height: 40px; padding: 0 11px; }
          #binat-portal-shell .search-inner input { font-size: 12px; }
          #binat-portal-shell .menu-toggle { width: 40px; height: 40px; }
        }

        @media (max-width: 360px) {
          #binat-portal-shell .header-top { grid-template-columns: minmax(0, 1fr) auto; }
          #binat-portal-shell .brand-logo { height: 34px; max-width: 125px; }
          #binat-portal-shell .search-inner { height: 38px; padding: 0 8px; }
          #binat-portal-shell .market-search-group { gap: 6px; }
          #binat-portal-shell .market-search-group .exchange-rates { width: min(170px, 100%); }
        }
      </style>
      <header class="binat-header" data-screen-label="Header">
        <div class="header-top">
          <a href="${escapeHtml(options.homeUrl || '/')}" class="logo-area" aria-label="${escapeHtml(portalLabel)}" dir="ltr" data-interception="off">
            ${brandLogoHtml}
            <span class="logo-sep"></span>
            <span class="portal-label">${escapeHtml(portalLabel)}</span>
          </a>

          <div class="market-search-group">
            <div class="search-area">
              <button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="binat-header-navigation">
                <span></span><span></span><span></span>
              </button>
              <form class="search-inner" aria-label="${escapeHtml(searchPlaceholder)}">
                <button class="search-button" type="submit" aria-label="${escapeHtml(searchPlaceholder)}"><svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.5 4.5"></path></svg></button>
                <input type="search" value="${escapeHtml(searchTerm)}" placeholder="${escapeHtml(searchPlaceholder)}" />
              </form>
            </div>

            <aside class="exchange-rates" aria-label="שערים יציגים של בנק ישראל">
              <span class="exchange-rates-date" dir="ltr">${israelToday}</span>
              ${exchangeRatesHtml}
            </aside>
          </div>

          <div class="user-area">
            <span class="user-name">${escapeHtml(userName)}</span>
            <span class="avatar-circle"><svg class="avatar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"></circle><path d="M4.5 20c.9-3.5 3.4-5.5 7.5-5.5s6.6 2 7.5 5.5"></path></svg>${userPhotoUrl ? `<img class="avatar-photo" src="${escapeHtml(userPhotoUrl)}" alt="" hidden />` : ''}</span>
          </div>
        </div>

        <div class="mobile-nav-container">
          <nav id="binat-header-navigation" class="header-nav" aria-label="ניווט ראשי">${navigationHtml}</nav>
        </div>
      </header>
    `;

    const searchForm = shell.querySelector<HTMLFormElement>('.search-inner');
    const searchInput = shell.querySelector<HTMLInputElement>('input[type="search"]');
    const userPhoto = shell.querySelector<HTMLImageElement>('.avatar-photo');
    const menuToggle = shell.querySelector<HTMLButtonElement>('.menu-toggle');
    const navigation = shell.querySelector<HTMLElement>('.header-nav');
    searchForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      options.onSearch?.(searchInput?.value.trim() || '');
    });
    userPhoto?.addEventListener('load', () => {
      userPhoto.hidden = false;
    });
    if (userPhoto?.complete && userPhoto.naturalWidth > 0) {
      userPhoto.hidden = false;
    }
    menuToggle?.addEventListener('click', () => {
      const isOpen = navigation?.classList.toggle('is-open') || false;
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    shell.querySelectorAll<HTMLButtonElement>('.submenu-toggle').forEach((toggle) => {
      toggle.addEventListener('click', () => {
        const item = toggle.closest<HTMLElement>('.nav-item');
        if (!item) {
          return;
        }
        const isOpen = item.classList.contains('menu-open');
        if (!isOpen) {
          // Closing other open menus that do not contain the clicked menu
          shell.querySelectorAll<HTMLElement>('.nav-item.menu-open').forEach((openItem) => {
            if (!openItem.contains(item)) {
              openItem.classList.remove('menu-open');
              openItem.querySelector<HTMLButtonElement>('.submenu-toggle')?.setAttribute('aria-expanded', 'false');
            }
          });
          item.classList.add('menu-open');
          toggle.setAttribute('aria-expanded', 'true');
        } else {
          item.classList.remove('menu-open');
          toggle.setAttribute('aria-expanded', 'false');
          // Also close any open sub-items under this item
          item.querySelectorAll<HTMLElement>('.nav-item.menu-open').forEach((childItem) => {
            childItem.classList.remove('menu-open');
            childItem.querySelector<HTMLButtonElement>('.submenu-toggle')?.setAttribute('aria-expanded', 'false');
          });
        }
      });
    });

    const handlePageNavigation = (event: MouseEvent): void => {
      const link = (event.target as HTMLElement).closest('a');
      if (!link) {
        return;
      }
      if (link.getAttribute('target') === '_blank') {
        // Let target="_blank" open in new tab natively
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const href = link.getAttribute('href');
      if (href) {
        // Force full page reload bypass client-side router
        window.location.assign(href);
      }
    };

    navigation?.addEventListener('click', handlePageNavigation, true);
    shell.querySelector<HTMLAnchorElement>('.logo-area')?.addEventListener('click', handlePageNavigation, true);

    PortalShell._removeOutsideClickHandler?.();
    const closeAllMenus = (): void => {
      navigation?.classList.remove('is-open');
      menuToggle?.setAttribute('aria-expanded', 'false');
      shell.querySelectorAll<HTMLElement>('.nav-item.menu-open').forEach((item) => {
        item.classList.remove('menu-open');
      });
      shell.querySelectorAll<HTMLButtonElement>('.submenu-toggle').forEach((toggle) => {
        toggle.setAttribute('aria-expanded', 'false');
      });
    };
    const onOutsidePointerDown = (event: PointerEvent): void => {
      if (!shell.contains(event.target as Node)) {
        closeAllMenus();
      }
    };
    document.addEventListener('pointerdown', onOutsidePointerDown);
    PortalShell._removeOutsideClickHandler = () => {
      document.removeEventListener('pointerdown', onOutsidePointerDown);
    };

    target.insertBefore(shell, target.firstChild || null);
  }

  public static renderFooterInCanvas(footerText: string = ''): void {
    const canvas = document.querySelector('div.SPCanvas-canvas') as HTMLElement | null;

    if (!canvas) {
      return;
    }

    const existingFooters = Array.from(document.querySelectorAll<HTMLElement>(
      '#binat-portal-footer, [data-role="portal-footer"]'
    ));
    let footer = existingFooters.shift() || null;
    existingFooters.forEach((element) => element.remove());

    if (!footer) {
      footer = document.createElement('footer');
      footer.id = 'binat-portal-footer';
      footer.setAttribute('data-role', 'portal-footer');
      footer.innerHTML = `
      <style>
        div.SPCanvas-canvas {
          display: flex !important;
          flex-direction: column !important;
          min-height: calc(100vh - 120px) !important;
        }

        #binat-portal-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100vw !important;
          max-width: none !important;
          position: relative;
          left: 50%;
          margin-left: -50vw;
          padding: 18px 48px;
          background: #232323;
          color: #ffffff;
          direction: rtl;
          font: 600 13px 'Assistant', 'Segoe UI', Tahoma, sans-serif;
          line-height: 18px;
          margin-top: auto !important;
        }

        @media (max-width: 640px) {
          #binat-portal-footer {
            min-height: 54px;
            padding: 18px 16px;
            font-size: 12px;
            text-align: center;
          }
        }

        @media (max-width: 360px) {
          #binat-portal-footer { padding: 16px 12px; }
        }
      </style>
      <span>${escapeHtml(footerText)}</span>
    `;
    } else {
      const textElement = footer.querySelector('span');
      if (textElement) {
        textElement.textContent = footerText;
      }
    }

    canvas.appendChild(footer);
  }
}
