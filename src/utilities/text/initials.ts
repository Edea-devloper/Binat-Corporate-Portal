/**
 * Builds the avatar initials shown when a person has no profile photo.
 * Prefers explicit first/last names and falls back to the first and last
 * words of the display name. Shared by the Phonebook and Procedure Documents web parts.
 */
export const getInitials = (firstName?: string, lastName?: string, displayName?: string): string => {
  const firstInitial = (firstName || '').trim().charAt(0);
  const lastInitial = (lastName || '').trim().charAt(0);
  if (firstInitial || lastInitial) return `${firstInitial}${lastInitial}`.toUpperCase();

  const nameParts = (displayName || '').trim().split(/\s+/).filter(Boolean);
  if (nameParts.length === 0) return '?';
  return nameParts.length === 1
    ? nameParts[0].charAt(0).toUpperCase()
    : `${nameParts[0].charAt(0)}${nameParts[nameParts.length - 1].charAt(0)}`.toUpperCase();
};
