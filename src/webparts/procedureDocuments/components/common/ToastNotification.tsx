import * as React from 'react';
import * as ReactDom from 'react-dom';
import styles from '../ProcedureDocuments.module.scss';

export interface IToastNotificationProps {
  message: string;
  isVisible: boolean;
  isRightToLeft: boolean;
}

/** Dark confirmation pill at the bottom of the screen, rendered on <body> so it is never clipped. */
export const ToastNotification: React.FC<IToastNotificationProps> = ({ message, isVisible, isRightToLeft }) =>
  ReactDom.createPortal(
    <div className={`${styles.toast} ${isVisible ? styles.toastVisible : ''}`} dir={isRightToLeft ? 'rtl' : 'ltr'} role="status" aria-live="polite">
      <i className="fa-solid fa-circle-check" aria-hidden="true" />
      <span>{message}</span>
    </div>,
    document.body
  );
