import * as React from 'react';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { IAudienceMatchContext } from '../../models/ILibraryFilterState';
import { loadCurrentUserGroupTitles } from '../../services/CurrentUserAudienceService';

/**
 * Builds the audience values that count as "relevant to me": the editor's universal
 * values (e.g. "כלל העובדים") plus the titles of the SharePoint groups the user is in.
 * Group membership is only requested when an audience column is configured.
 */
export function useCurrentUserAudience(
  context: WebPartContext,
  audienceFieldInternalName: string,
  universalAudienceValues: string[]
): IAudienceMatchContext {
  const [userGroupTitles, setUserGroupTitles] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (!audienceFieldInternalName) return undefined;
    let isMounted = true;
    loadCurrentUserGroupTitles(context)
      .then(groupTitles => { if (isMounted) setUserGroupTitles(groupTitles); })
      .catch(() => undefined);
    return () => { isMounted = false; };
  }, [context, audienceFieldInternalName]);

  const universalValuesSignature = universalAudienceValues.join('|');
  return React.useMemo(() => ({
    audienceFieldInternalName,
    matchingAudienceValues: universalAudienceValues.concat(userGroupTitles).map(audienceValue => audienceValue.toLowerCase())
  }), [audienceFieldInternalName, universalValuesSignature, userGroupTitles]);
}
