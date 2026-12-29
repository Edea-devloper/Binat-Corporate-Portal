import * as React from 'react';
import * as ReactDom from 'react-dom';
import styles from './CorporateMessages.module.scss';
import type { ICorporateMessagesProps } from './ICorporateMessagesProps';
import { readCorporateMessagesCacheThenRefresh } from '../Utility/utils';

const CorporateMessages: React.FC<ICorporateMessagesProps> = ({
  listId,
  title,
  context,
  // allMessagesUrl,
  emptyStateText
}) => {
  const [items, setItems] = React.useState<any[]>([]);
  const [selectedMessage, setSelectedMessage] = React.useState<any | null>(null);

  React.useEffect(() => {
    const fetchMessagesData = async () => {
      try {
        if (listId) {
          const result = await readCorporateMessagesCacheThenRefresh(
            context,
            listId,
            (d: any) => {
              if (d?.nextEnv?.value) {
                setItems(d.nextEnv.value);
              }
            }
          );
          setItems(result.env?.value ?? []);
        } else {
          setItems([]);
        }
      } catch (error) {
        console.error("Error fetching corporate messages data:", error);
      }
    };


    void fetchMessagesData();
  }, [context, listId]);

  if (!listId) {
    return (
      <div className={styles.newsPanel} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#b0b0b0', fontSize: '13px' }}>אנא בחר רשימת הודעות ארגוניות בהגדרות ה-Web Part</div>
      </div>
    );
  }

  // Sort by Order/Order0/ID ascending, filter by IsActive
  const displayedItems = [...items]
    .filter(item => item.IsActive !== false)
    .sort((a, b) => {
      const parseOrder = (val: string | number | undefined): number | undefined => {
        if (val === undefined || val === null) return undefined;
        const str = String(val).trim();
        if (str === '') return undefined;
        const num = Number(str);
        return isNaN(num) ? undefined : num;
      };

      // Order0 hi actual internal field hai (Order reserved hone ki wajah se SharePoint ne rename kiya hai)
      const orderA = parseOrder(a.Order0) !== undefined ? parseOrder(a.Order0) : parseOrder(a.Order);
      const orderB = parseOrder(b.Order0) !== undefined ? parseOrder(b.Order0) : parseOrder(b.Order);

      const isNumA = orderA !== undefined;
      const isNumB = orderB !== undefined;

      const idA = a.ID !== undefined && a.ID !== null ? a.ID : (a.Id !== undefined && a.Id !== null ? a.Id : 0);
      const idB = b.ID !== undefined && b.ID !== null ? b.ID : (b.Id !== undefined && b.Id !== null ? b.Id : 0);

      if (isNumA && isNumB) {
        if (orderA === orderB) {
          return idA - idB;
        }
        return (orderA as number) - (orderB as number);
      }
      if (isNumA) return -1;
      if (isNumB) return 1;

      return idA - idB;
    });

  return (
    <div className={`${styles.newsPanel}`}>
      <div className={styles.newsTop}>
        <h3>
          <i className="fa-solid fa-bullhorn"></i>
          {" "}{title}
        </h3>
      </div>
      <div className={styles.newsScroll}>
        {displayedItems.length === 0 ? (
          <div className={styles.emptyState}>
            {emptyStateText}
          </div>
        ) : (
          displayedItems.map(item => (
            <div key={item.ID} className={styles.newsItem} onClick={() => setSelectedMessage(item)}>
              <div className={styles.newsHeadline} title={item.Message || ""}>{item.Message || ""}</div>
              <div className={styles.newsBody} title={item.MessageDescription || ""}>{item.MessageDescription || ""}</div>
            </div>
          ))
        )}
      </div>

      {selectedMessage && ReactDom.createPortal(
        <div className={styles.modalOverlay} onClick={() => setSelectedMessage(null)}>
          <div className={styles.modalContainer} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderLeft}>
                <i className="fa-solid fa-bullhorn" style={{ color: '#ffffff', fontSize: '18px' }}></i>
                <div className={styles.modalTitleWrap}>
                  <div className={styles.modalLabel}>הודעה ארגונית</div>
                  <div className={styles.modalName} title={selectedMessage.Message || ""}>
                    {selectedMessage.Message || ""}
                  </div>
                </div>
              </div>
              <button className={styles.modalClose} onClick={() => setSelectedMessage(null)} aria-label="סגור">
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div className={styles.modalBody}>
              <span className={styles.modalFieldValue} style={{ display: 'block', textWrap: 'auto', whiteSpace: 'pre-wrap' }}>
                {selectedMessage.MessageDescription || "אין תיאור להודעה זו"}
              </span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default CorporateMessages;
