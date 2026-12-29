/* eslint-disable */
import * as React from 'react';
import styles from './EmployeeBirthdays.module.scss';
import type { IEmployeeBirthdaysProps } from './IEmployeeBirthdaysProps';
import { getShowPictureValue, readContactsCacheThenRefresh } from '../Utility/utils';
import { getUserPhotoFromGraph } from '../../../utilities/graph/user-photo';
import { getAttachmentImageUrl, getImageUrl } from '../../phonebook/components/SharePointEmployeeService';

const HEBREW_MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"
];

const parseDayAndMonth = (dateStr: string) => {
  if (!dateStr) return { day: 0, month: -1 };

  // Try parsing as ISO/standard Date
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return { day: d.getDate(), month: d.getMonth() };
  }

  const parts = dateStr.split(/[-/T]/);
  if (parts.length >= 2) {
    if (parts[0].length === 4) {
      // YYYY-MM-DD format
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(day) && !isNaN(month)) {
        return { day, month };
      }
    } else {
      // DD-MM-YYYY format
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      if (!isNaN(day) && !isNaN(month)) {
        return { day, month };
      }
    }
  }

  return { day: 0, month: -1 };
};

const getDepartmentValue = (dept: any): string => {
  if (!dept) return "";
  if (typeof dept === 'string') return dept;
  if (Array.isArray(dept)) return dept.join(', ');
  if (typeof dept === 'object' && dept.Value) return dept.Value;
  if (typeof dept === 'object' && dept.Label) return dept.Label;
  return String(dept);
};

const isBirthdayEnabled = (value: any): boolean => {
  const normalized = typeof value === 'object' && value !== null
    ? value.Value || value.Label
    : value;
  return normalized === true || normalized === 1 || normalized === '1' ||
    normalized === 'true' || normalized === 'Yes' || normalized === 'yes' || normalized === 'כן';
};

const EmployeeBirthdays: React.FC<IEmployeeBirthdaysProps> = ({
  listId,
  title,
  context,
  graphClient,
  emptyStateText
}) => {
  const [items, setItems] = React.useState<any[]>([]);
  const attemptedPhotoIds = React.useRef<Set<number>>(new Set());

  React.useEffect(() => {
    const fetchBirthdayData = async () => {
      try {
        attemptedPhotoIds.current.clear();
        if (listId) {
          const prepareContacts = (contacts: any[]): any[] => contacts.map(contact => {
            const showPicture = getShowPictureValue(contact.ShowPicture);
            return {
              ...contact,
              showPicture,
              // Prefer the list image when requested. If that image is empty,
              // AD remains the fallback unless the user explicitly chose No.
              // The alternate internal name is retained for existing lists
              // whose display column is named EmployeeImage.
              photoUrl: showPicture === true
                ? getAttachmentImageUrl(contact.EmployeeImage ?? contact.Employee_x0020_Image, contact.AttachmentFiles) ||
                  getImageUrl(contact.EmployeeImage ?? contact.Employee_x0020_Image)
                : undefined
            };
          });
          const loadProfilePhotos = (contacts: any[]): void => {
            if (!graphClient) return;
            const currentMonth = new Date().getMonth();
            contacts.filter(contact =>
              isBirthdayEnabled(contact.ShowInBirthdays) &&
              parseDayAndMonth(contact.BirthDate).month === currentMonth
            ).forEach(contact => {
              if (contact.showPicture === false || contact.photoUrl || attemptedPhotoIds.current.has(contact.ID)) return;
              attemptedPhotoIds.current.add(contact.ID);
              void getUserPhotoFromGraph(graphClient, contact.EmployeeEmail || '').then(photoUrl => {
                if (!photoUrl) return;
                setItems(current => current.map(item =>
                  item.ID === contact.ID ? { ...item, photoUrl } : item
                ));
              });
            });
          };
          const result = await readContactsCacheThenRefresh(
            context,
            listId,
            (d: any) => {
              if (d?.nextEnv?.value) {
                const preparedContacts = prepareContacts(d.nextEnv.value);
                setItems(preparedContacts);
                loadProfilePhotos(preparedContacts);
              }
            }
          );
          const contacts = prepareContacts(result.env?.value ?? []);
          setItems(contacts);
          loadProfilePhotos(contacts);
        } else {
          setItems([]);
        }
      } catch (error) {
        console.error("Error fetching birthday data:", error);
      }
    };

    void fetchBirthdayData();
  }, [context, graphClient, listId]);

  if (!listId) {
    return (
      <div className={styles.bdayCard} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
        <div style={{ color: '#b0b0b0', fontSize: '13px' }}>אנא בחר רשימת ימי הולדת בהגדרות ה-Web Part</div>
      </div>
    );
  }
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const subTitle = `חוגגים יחד · ${HEBREW_MONTHS[currentMonth]} ${currentYear}`;

  // Filter by birthdays in the current month that are enabled for birthday display.
  const filteredItems = items.filter(item => {
    if (!isBirthdayEnabled(item.ShowInBirthdays)) return false;
    if (!item.BirthDate) return false;
    const { month } = parseDayAndMonth(item.BirthDate);
    return month === currentMonth;
  });

  // Sort by day of month in ascending order (increasing order)
  filteredItems.sort((a, b) => {
    const dayA = parseDayAndMonth(a.BirthDate).day;
    const dayB = parseDayAndMonth(b.BirthDate).day;
    return dayA - dayB;
  });


  const displayedItems = filteredItems;

  return (
    <div className={`${styles.bdayCard} bday-card`}>
      <div className={styles.bdayHead}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <i className="fa-solid fa-cake-candles"></i>
          {title}
        </span>
      </div>
      <div className={styles.bdaySub}>{subTitle}</div>
      {displayedItems.length === 0 ? (
        <div className={styles.emptyState}>
          {emptyStateText}
        </div>
      ) : (
        <div className={styles.scrollContainer}>
          {displayedItems.map(item => {
            const parsed = parseDayAndMonth(item.BirthDate);
            const day = parsed.day;
            const monthName = parsed.month !== -1 ? HEBREW_MONTHS[parsed.month] : "";
            const employeeName = item.EmployeeName || [item.GivenName, item.Surname]
              .filter((name: unknown): name is string => typeof name === 'string' && !!name.trim())
              .join(' ');
            const shouldShowPicture = item.showPicture !== false;
            const photoUrl = shouldShowPicture ? item.photoUrl || "" : "";
            const initials = `${(item.GivenName || "").trim().charAt(0)}${(item.Surname || "").trim().charAt(0)}`.toUpperCase() || (employeeName || "?").trim().charAt(0).toUpperCase();

            return (
              <div key={item.ID} className={styles.bdayItem}>
                {shouldShowPicture && photoUrl ? (
                  <img className={styles.bdayAv} src={photoUrl} alt={employeeName} onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                    if (fallback) fallback.style.display = 'flex';
                  }} />
                ) : null}
                <div className={styles.bdayAv} style={{ display: photoUrl ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e3e3e3', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>
                  {initials}
                </div>
                <div className={styles.bdayInfo}>
                  <div className={styles.bdayName}>{employeeName}</div>
                  <div className={styles.bdayDept}>{getDepartmentValue(item.Department)}</div>
                </div>
                <div className={styles.bdayDate}>
                  <div className={styles.bdayD}>{day}</div>
                  <div className={styles.bdayM}>{monthName}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EmployeeBirthdays;
