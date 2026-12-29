import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { getFileTypeAppearance } from '../../utilities/documentLinks';

export interface IFileTypeIconProps {
  fileExtension: string;
  /** Extra class, e.g. the larger drawer variant. */
  sizeClassName?: string;
}

/** Coloured square with the file-type icon (PDF red, Word blue, ...), as in the mockup. */
export const FileTypeIcon: React.FC<IFileTypeIconProps> = ({ fileExtension, sizeClassName }) => {
  const fileTypeAppearance = getFileTypeAppearance(fileExtension);
  const toneClassName = styles[`fileTone_${fileTypeAppearance.toneKey}`];
  return (
    <div className={[styles.fileIcon, toneClassName, sizeClassName].filter(Boolean).join(' ')} aria-hidden="true">
      <i className={fileTypeAppearance.iconClass} />
    </div>
  );
};
