/* eslint-disable */
import * as React from 'react';
import styles from './QuickLinks.module.scss';
import type { IQuickLinksProps } from './IQuickLinksProps';
import { readQuickLinksCacheThenRefresh } from '../Utility/utils';

const resolveImageUrl = (item: any): string => {
  let imageFileName: string | null = null;
  let imageIndex = -1;

  if (item.SystemLogo) {
    try {
      const parsed = typeof item.SystemLogo === 'string' ? JSON.parse(item.SystemLogo) : item.SystemLogo;
      imageFileName = parsed?.fileName ?? null;
    } catch { }
  }

  if (item.AttachmentFiles?.length && imageFileName) {
    imageIndex = item.AttachmentFiles.findIndex(
      (f: any) => f.FileName === imageFileName
    );
  }

  if (imageIndex === -1 && item.AttachmentFiles?.length) {
    imageIndex = 0;
  }

  return imageIndex !== -1
    ? item.AttachmentFiles[imageIndex].ServerRelativeUrl as string
    : '';
};

const QuickLinks: React.FC<IQuickLinksProps> = ({
  listId,
  title,
  context,
  emptyStateText
}) => {
  const [items, setItems] = React.useState<any[]>([]);
  const [showArrows, setShowArrows] = React.useState(false);
  const rowRef = React.useRef<HTMLDivElement>(null);

  const checkOverflow = () => {
    if (rowRef.current) {
      const hasOverflow = rowRef.current.scrollWidth > rowRef.current.clientWidth + 4;
      setShowArrows(hasOverflow);
    }
  };

  React.useEffect(() => {
    const fetchQuickLinksData = async () => {
      try {
        if (listId) {
          const result = await readQuickLinksCacheThenRefresh(
            context,
            listId,
            (d: any) => {
              if (d?.nextEnv?.value) {
                // console.log("QuickLinks delta data:", d.nextEnv.value);
                setItems(d.nextEnv.value);
              }
            }
          );
          // console.log("QuickLinks cache/refresh result:", result);
          const newItems = result.env?.value ?? [];
          setItems(newItems);
          // Wait a tick for DOM to render, then check overflow
          setTimeout(checkOverflow, 100);
        } else {
          setItems([]);
          setShowArrows(false);
        }
      } catch (error) {
        console.error("Error fetching quick links data:", error);
      }
    };

    void fetchQuickLinksData();
  }, [context, listId]);

  const processedItems = React.useMemo(() => {
    return items
      .filter(item => item.IsActive === true)
      .sort((a, b) => {
        const orderA = a.Order0 !== undefined && a.Order0 !== null && a.Order0 !== "" ? Number(a.Order0) : (a.Order !== undefined && a.Order !== null && a.Order !== "" ? Number(a.Order) : null);
        const orderB = b.Order0 !== undefined && b.Order0 !== null && b.Order0 !== "" ? Number(b.Order0) : (b.Order !== undefined && b.Order !== null && b.Order !== "" ? Number(b.Order) : null);

        const isNumA = orderA !== null && !isNaN(orderA);
        const isNumB = orderB !== null && !isNaN(orderB);

        if (isNumA && isNumB) {
          if (orderA === orderB) {
            const idA = a.ID !== undefined && a.ID !== null ? a.ID : (a.Id !== undefined && a.Id !== null ? a.Id : 0);
            const idB = b.ID !== undefined && b.ID !== null ? b.ID : (b.Id !== undefined && b.Id !== null ? b.Id : 0);
            return idA - idB;
          }
          return orderA - orderB;
        }
        if (isNumA) return -1;
        if (isNumB) return 1;

        const idA = a.ID !== undefined && a.ID !== null ? a.ID : (a.Id !== undefined && a.Id !== null ? a.Id : 0);
        const idB = b.ID !== undefined && b.ID !== null ? b.ID : (b.Id !== undefined && b.Id !== null ? b.Id : 0);
        return idA - idB;
      });
  }, [items]);

  React.useEffect(() => {
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [processedItems]);

  const scroll = (direction: 'left' | 'right'): void => {
    if (rowRef.current) {
      const firstCard = rowRef.current.querySelector(`.${styles.sysCard}`) as HTMLElement;
      const cardWidth = firstCard ? firstCard.offsetWidth : 200;
      const gap = 12;
      const scrollAmount = cardWidth + gap;
      rowRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (!listId) {
    return (
      <div className={styles.s3} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
        <div style={{ color: '#b0b0b0', fontSize: '13px' }}>אנא בחר רשימת קישורים שימושיים בהגדרות ה-Web Part</div>
      </div>
    );
  }

  return (
    <div className={styles.s3}>
      <div className={styles.s3Head}>
        <i className="fa-solid fa-grip"></i>
        {" "}{title}
      </div>
      <div className={styles.sysSlider}>
        {showArrows && (
          <button
            className={`${styles.sysArrow} ${styles.sysArrowRight}`}
            onClick={() => scroll('right')}
            aria-label="הקודם"
          >
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        )}

        <div className={`${styles.sysRowWrapper} ${showArrows ? styles.hasArrows : ''}`}>
          <div className={styles.sysRow} ref={rowRef}>
            {processedItems.length === 0 ? (
              <div className={styles.emptyState}>
                {emptyStateText}
              </div>
            ) : (
              processedItems.map(item => {
                let imageUrl = resolveImageUrl(item);

                if (imageUrl && imageUrl.startsWith("/")) {
                  try {
                    const tenantUrl = new URL(context.pageContext.web.absoluteUrl).origin;
                    imageUrl = `${tenantUrl}${imageUrl}`;
                  } catch (urlError) {
                    console.error("Error constructing absolute image URL:", urlError);
                  }
                }

                const url = item.Link?.Url || item.Link;

                return (
                  <a
                    key={item.ID}
                    href={url}
                    data-interception="off"
                    className={styles.sysCard}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className={styles.sysLogoWrap}>
                      {imageUrl ? (
                        <img src={imageUrl} alt="" style={{ maxHeight: '28px', maxWidth: '100%', objectFit: 'contain' }} />
                      ) : (
                        <i className="fa-solid fa-globe" style={{ fontSize: '24px', color: '#e2231a' }}></i>
                      )}
                    </div>
                    <div className={styles.sysLbl}>{item.SystemLabel || ""}</div>
                    {item.SystemSubject && (
                      <div className={styles.sysSub}>{item.SystemSubject}</div>
                    )}
                  </a>
                );
              })
            )}
          </div>
        </div>

        {showArrows && (
          <button
            className={`${styles.sysArrow} ${styles.sysArrowLeft}`}
            onClick={() => scroll('left')}
            aria-label="הבא"
          >
            <i className="fa-solid fa-chevron-left"></i>
          </button>
        )}
      </div>
    </div>
  );
};

export default QuickLinks;
