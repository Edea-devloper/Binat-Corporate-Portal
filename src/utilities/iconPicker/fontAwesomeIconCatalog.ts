/** One selectable icon: the Font Awesome classes to render and a readable name. */
export interface IIconCatalogEntry {
  iconClass: string;
  iconName: string;
}

/** Creates a catalog entry from a Font Awesome style ("solid" / "regular") and icon name. */
function createIconEntry(iconStyle: 'solid' | 'regular', fontAwesomeName: string, iconName: string): IIconCatalogEntry {
  return { iconClass: `fa-${iconStyle} fa-${fontAwesomeName}`, iconName };
}

/**
 * Curated Font Awesome 6.4 (free) icons that suit a corporate intranet: documents,
 * departments, compliance, security, finance, operations and communication.
 * The portal already loads Font Awesome 6.4, so every entry renders without extra assets.
 * Add entries here to make them available in every icon picker of the portal.
 */
export const FONT_AWESOME_ICON_CATALOG: IIconCatalogEntry[] = [
  // Documents and libraries
  createIconEntry('regular', 'folder-open', 'Folder (open)'),
  createIconEntry('solid', 'folder', 'Folder'),
  createIconEntry('solid', 'folder-open', 'Folder open (solid)'),
  createIconEntry('solid', 'layer-group', 'Layers'),
  createIconEntry('regular', 'file-lines', 'Document'),
  createIconEntry('regular', 'file-pdf', 'PDF document'),
  createIconEntry('regular', 'file-word', 'Word document'),
  createIconEntry('solid', 'file-contract', 'Contract'),
  createIconEntry('solid', 'file-signature', 'Signed document'),
  createIconEntry('solid', 'file-shield', 'Protected document'),
  createIconEntry('solid', 'file-circle-check', 'Approved document'),
  createIconEntry('solid', 'book', 'Book'),
  createIconEntry('solid', 'book-open', 'Handbook'),
  createIconEntry('solid', 'clipboard-list', 'Checklist'),
  createIconEntry('solid', 'clipboard-check', 'Clipboard check'),
  createIconEntry('solid', 'list-check', 'Task list'),
  createIconEntry('solid', 'stamp', 'Stamp'),
  createIconEntry('solid', 'tags', 'Tags'),

  // Organisation and people
  createIconEntry('solid', 'building', 'Company'),
  createIconEntry('regular', 'building', 'Company (outline)'),
  createIconEntry('solid', 'building-columns', 'Institution'),
  createIconEntry('solid', 'sitemap', 'Organisation chart'),
  createIconEntry('solid', 'diagram-project', 'Process'),
  createIconEntry('solid', 'briefcase', 'Briefcase'),
  createIconEntry('solid', 'user-tie', 'Employee'),
  createIconEntry('solid', 'users', 'Team'),
  createIconEntry('solid', 'people-group', 'Department'),
  createIconEntry('solid', 'id-badge', 'Badge'),
  createIconEntry('solid', 'handshake', 'Agreement'),
  createIconEntry('solid', 'graduation-cap', 'Training'),
  createIconEntry('solid', 'chalkboard-user', 'Onboarding'),

  // Quality, compliance and legal
  createIconEntry('solid', 'award', 'Quality (ISO)'),
  createIconEntry('solid', 'medal', 'Medal'),
  createIconEntry('solid', 'certificate', 'Certificate'),
  createIconEntry('solid', 'check-double', 'Compliance'),
  createIconEntry('solid', 'scale-balanced', 'Legal'),
  createIconEntry('solid', 'gavel', 'Regulation'),

  // Security and safety
  createIconEntry('solid', 'shield-halved', 'Security'),
  createIconEntry('solid', 'lock', 'Lock'),
  createIconEntry('solid', 'key', 'Key'),
  createIconEntry('solid', 'user-lock', 'Access control'),
  createIconEntry('solid', 'eye', 'Visibility'),
  createIconEntry('solid', 'helmet-safety', 'Safety'),
  createIconEntry('solid', 'fire-extinguisher', 'Fire safety'),
  createIconEntry('solid', 'kit-medical', 'First aid'),
  createIconEntry('solid', 'heart-pulse', 'Health'),
  createIconEntry('solid', 'triangle-exclamation', 'Warning'),

  // IT and operations
  createIconEntry('solid', 'laptop', 'Laptop'),
  createIconEntry('solid', 'server', 'Server'),
  createIconEntry('solid', 'database', 'Database'),
  createIconEntry('solid', 'network-wired', 'Network'),
  createIconEntry('solid', 'gears', 'Operations'),
  createIconEntry('solid', 'gear', 'Settings'),
  createIconEntry('solid', 'screwdriver-wrench', 'Maintenance'),
  createIconEntry('solid', 'warehouse', 'Warehouse'),
  createIconEntry('solid', 'truck', 'Logistics'),
  createIconEntry('solid', 'car', 'Vehicle'),
  createIconEntry('solid', 'plane', 'Travel'),

  // Finance
  createIconEntry('solid', 'coins', 'Finance'),
  createIconEntry('solid', 'money-bill-wave', 'Payments'),
  createIconEntry('solid', 'wallet', 'Budget'),
  createIconEntry('solid', 'receipt', 'Expenses'),
  createIconEntry('solid', 'chart-line', 'Performance'),
  createIconEntry('solid', 'chart-pie', 'Reports'),

  // Communication and general
  createIconEntry('solid', 'bullhorn', 'Announcements'),
  createIconEntry('regular', 'comments', 'Discussion'),
  createIconEntry('regular', 'envelope', 'Email'),
  createIconEntry('solid', 'phone', 'Phone'),
  createIconEntry('solid', 'globe', 'Global'),
  createIconEntry('regular', 'calendar-days', 'Calendar'),
  createIconEntry('regular', 'clock', 'Time'),
  createIconEntry('regular', 'bell', 'Notifications'),
  createIconEntry('regular', 'lightbulb', 'Idea'),
  createIconEntry('regular', 'star', 'Favourite'),
  createIconEntry('solid', 'flag', 'Flag'),
  createIconEntry('solid', 'circle-info', 'Information'),
  createIconEntry('solid', 'house', 'Home'),
  createIconEntry('solid', 'leaf', 'Environment'),
  createIconEntry('solid', 'recycle', 'Recycling'),
  createIconEntry('solid', 'magnifying-glass', 'Search')
];

/** Finds the catalog entry for a stored icon class (undefined for custom/legacy values). */
export function findIconCatalogEntry(iconClass: string | undefined): IIconCatalogEntry | undefined {
  const normalizedIconClass = (iconClass || '').trim();
  return FONT_AWESOME_ICON_CATALOG.filter(catalogEntry => catalogEntry.iconClass === normalizedIconClass)[0];
}
