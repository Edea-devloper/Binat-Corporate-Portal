import * as React from 'react';

const TOAST_VISIBLE_DURATION_MS = 2400;

/** Toast state plus a function that shows a message for a short time. */
export interface IToastMessageState {
  toastMessage: string;
  isToastVisible: boolean;
  showToastMessage: (message: string) => void;
}

/** Manages the short confirmation toast shown after actions such as a download. */
export function useToastMessage(): IToastMessageState {
  const [toastMessage, setToastMessage] = React.useState('');
  const [isToastVisible, setIsToastVisible] = React.useState(false);
  const hideTimerRef = React.useRef<number | undefined>(undefined);

  React.useEffect(() => () => window.clearTimeout(hideTimerRef.current), []);

  const showToastMessage = React.useCallback((message: string) => {
    setToastMessage(message);
    setIsToastVisible(true);
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setIsToastVisible(false), TOAST_VISIBLE_DURATION_MS);
  }, []);

  return { toastMessage, isToastVisible, showToastMessage };
}
