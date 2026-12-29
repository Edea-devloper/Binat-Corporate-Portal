import * as React from 'react';
import * as ReactDom from 'react-dom';
import styles from './UpcomingEvents.module.scss';
import type { IUpcomingEventsProps } from './IUpcomingEventsProps';
import { readUpcomingEventsCacheThenRefresh } from '../Utility/utils';

const hebrewMonths = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"
];

const UpcomingEvents: React.FC<IUpcomingEventsProps> = ({
  listId,
  title,
  // allEventsUrl,
  context,
  emptyStateText
}) => {
  const [items, setItems] = React.useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = React.useState<any | null>(null);

  React.useEffect(() => {
    const fetchEventsData = async () => {
      try {
        if (listId) {
          const result = await readUpcomingEventsCacheThenRefresh(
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
        console.error("Error fetching upcoming events data:", error);
      }
    };

    void fetchEventsData();
  }, [context, listId]);

  if (!listId) {
    return (
      <div className={styles.eventsCard} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
        <div style={{ color: '#b0b0b0', fontSize: '13px' }}>אנא בחר רשימת אירועים קרובים בהגדרות ה-Web Part</div>
      </div>
    );
  }

  // Get current date set to midnight (start of today)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Filter for future events and sort ascending by date
  const upcomingEvents = items
    .filter(item => {
      const isActive = item.IsActive === true || item.IsActive === 'Yes' || item.IsActive === 'yes';
      if (!isActive) return false;
      if (!item.EventDate) return false;
      const eventDate = new Date(item.EventDate);
      return eventDate >= today;
    })
    .sort((a, b) => {
      return new Date(a.EventDate).getTime() - new Date(b.EventDate).getTime();
    });

  return (
    <div className={`${styles.eventsCard} events-card`}>
      <div className={styles.eventsHead}>
        <i className="fa-regular fa-calendar"></i>
        {" "}{title}
      </div>

      {upcomingEvents.length === 0 ? (
        <div className={styles.emptyState}>
          {emptyStateText}
        </div>
      ) : (
        <div className={styles.scrollContainer}>
          {upcomingEvents.map(item => {
            const dateObj = new Date(item.EventDate);
            const day = dateObj.getDate();
            const month = hebrewMonths[dateObj.getMonth()];

            return (
              <div key={item.ID} className={styles.evItem} onClick={() => setSelectedEvent(item)}>
                <div className={styles.evDate}>
                  <span className={styles.evMonth}>{month}</span>
                  <span className={styles.evDay}>{day}</span>
                </div>
                <div className={styles.evInfo}>
                  <div className={styles.evName} title={item.Event || ""}>{item.Event || ""}</div>
                  <div className={styles.evSub} title={item.EventDescription || ""}>{item.EventDescription || ""}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* <div className={styles.eventsFoot}>
        <a
          href={allEventsUrl}
          className={styles.evFooter}
          target={allEventsUrl ? "_blank" : undefined}
          rel={allEventsUrl ? "noopener noreferrer" : undefined}
          data-interception="off"
        >
          לכל האירועים
        </a>
      </div> */}

      {selectedEvent && (() => {
        const modalDateObj = new Date(selectedEvent.EventDate);
        const modalDay = modalDateObj.getDate();
        const modalMonth = hebrewMonths[modalDateObj.getMonth()];
        const modalFullDate = modalDateObj.toLocaleDateString('he-IL', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
        });
        const modalTime = modalDateObj.toLocaleTimeString('he-IL', {
          hour: '2-digit', minute: '2-digit', hour12: false
        });

        return ReactDom.createPortal(
          <div className={styles.modalOverlay} onClick={() => setSelectedEvent(null)}>
            <div className={styles.modalContainer} onClick={e => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <div className={styles.modalHeaderLeft}>
                  <div className={styles.modalDateBadge}>
                    <div className={styles.modalDay}>{modalDay}</div>
                    <div className={styles.modalMonth}>{modalMonth}</div>
                  </div>
                  <div className={styles.modalTitleWrap}>
                    <div className={styles.modalLabel}>פרטי האירוע</div>
                    <div className={styles.modalName} title={selectedEvent.Event || ""}>
                      {selectedEvent.Event || ""}
                    </div>
                  </div>
                </div>
                <button className={styles.modalClose} onClick={() => setSelectedEvent(null)} aria-label="סגור">
                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>

              <div className={styles.modalBody}>
                <div className={styles.modalField}>
                  <span className={styles.modalFieldLabel}>נושא</span>
                  <span className={styles.modalFieldValue}>{selectedEvent.Event || ""}</span>
                </div>
                <div className={styles.modalField}>
                  <span className={styles.modalFieldLabel}>תאריך</span>
                  <span className={styles.modalFieldValue}>{modalFullDate}</span>
                </div>
                <div className={styles.modalField}>
                  <span className={styles.modalFieldLabel}>שעה</span>
                  <span className={styles.modalFieldValue}>{modalTime}</span>
                </div>
                {selectedEvent.EventDescription && (
                  <div className={styles.modalField}>
                    <span className={styles.modalFieldLabel}>תיאור</span>
                    <span className={styles.modalFieldValue} style={{ display: 'block', textWrap: 'auto' }}>
                      {selectedEvent.EventDescription}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
};

export default UpcomingEvents;
