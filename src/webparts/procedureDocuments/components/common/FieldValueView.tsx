import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { getInitials } from '../../../../utilities/text/initials';
import { MULTI_VALUE_FIELD_KINDS, PERSON_FIELD_KINDS } from '../../models/ILibraryField';
import { IFieldDisplayValue } from '../../models/IProcedureDocument';
import { IResolvedCategoryOption, IResolvedDisplayColumn } from '../../models/ILibraryFilterState';

export interface IFieldValueViewProps {
  column: IResolvedDisplayColumn;
  fieldValue: IFieldDisplayValue | undefined;
  /** Category tiles keyed by value, used to render category badges with their label and colour. */
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
}

/** Category value rendered as a coloured badge using the tile's label and theme. */
const CategoryBadges: React.FC<{ displayTexts: string[]; categoryOptionsByValue: Record<string, IResolvedCategoryOption> }> = ({ displayTexts, categoryOptionsByValue }) => (
  <span className={styles.tagList}>
    {displayTexts.map(categoryValue => {
      const categoryOption = categoryOptionsByValue[categoryValue];
      const themeClassName = styles[`theme_${categoryOption?.colorTheme || 'neutral'}`];
      return <span key={categoryValue} className={`${styles.categoryBadge} ${themeClassName}`}>{categoryOption?.label || categoryValue}</span>;
    })}
  </span>
);

/** People rendered with an initials avatar followed by the name. */
const PersonList: React.FC<{ personNames: string[] }> = ({ personNames }) => (
  <span className={styles.personList}>
    {personNames.map(personName => (
      <span key={personName} className={styles.person}>
        <span className={styles.personInitials} aria-hidden="true">{getInitials(undefined, undefined, personName)}</span>
        {personName}
      </span>
    ))}
  </span>
);

/** Multi-value text rendered as small grey tags (like the mockup's target roles). */
const TagList: React.FC<{ tagTexts: string[] }> = ({ tagTexts }) => (
  <span className={styles.tagList}>
    {tagTexts.map(tagText => <span key={tagText} className={styles.tag}>{tagText}</span>)}
  </span>
);

/** Renders one field value according to its column type (badge, version, person, tags, link or text). */
export const FieldValueView: React.FC<IFieldValueViewProps> = ({ column, fieldValue, categoryOptionsByValue }) => {
  const displayTexts = fieldValue?.displayTexts || [];
  if (displayTexts.length === 0) return null;

  if (column.isCategoryColumn) return <CategoryBadges displayTexts={displayTexts} categoryOptionsByValue={categoryOptionsByValue} />;
  if (column.isVersionColumn) return <span className={styles.versionText}>v{displayTexts[0]}</span>;
  if (PERSON_FIELD_KINDS.indexOf(column.fieldKind) !== -1) return <PersonList personNames={displayTexts} />;
  if (MULTI_VALUE_FIELD_KINDS.indexOf(column.fieldKind) !== -1) return <TagList tagTexts={displayTexts} />;
  if (column.fieldKind === 'url' && fieldValue?.linkUrl) {
    return <a className={styles.valueLink} href={fieldValue.linkUrl} target="_blank" rel="noopener noreferrer" onClick={clickEvent => clickEvent.stopPropagation()}>{displayTexts[0]}</a>;
  }
  return <>{displayTexts.join(', ')}</>;
};
