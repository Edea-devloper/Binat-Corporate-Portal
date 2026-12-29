/* eslint-disable */
import * as React from 'react';
import styles from './PhotoGallery.module.scss';
import type { IPhotoGalleryProps } from './IPhotoGalleryProps';
import { readPhotoGalleryCacheThenRefresh } from '../Utility/utils';

const PhotoGallery: React.FC<IPhotoGalleryProps> = ({
  listId,
  title,
  // allGalleriesUrl,
  context,
  emptyStateText
}) => {
  const [items, setItems] = React.useState<any[]>([]);
  const [showArrows, setShowArrows] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const checkOverflow = () => {
    if (scrollRef.current) {
      const hasOverflow = scrollRef.current.scrollWidth > scrollRef.current.clientWidth + 4;
      setShowArrows(hasOverflow);
    }
  };

  React.useEffect(() => {
    const fetchPhotoGalleryData = async () => {
      try {
        if (listId) {
          const result = await readPhotoGalleryCacheThenRefresh(
            context,
            listId,
            (d: any) => {
              if (d?.nextEnv?.value) {
                setItems(d.nextEnv.value);
              }
            }
          );
          setItems(result.env?.value ?? []);
          setTimeout(checkOverflow, 100);
        } else {
          setItems([]);
          setShowArrows(false);
        }
      } catch (error) {
        console.error("Error fetching photo gallery data:", error);
      }
    };

    void fetchPhotoGalleryData();
  }, [context, listId]);

  const scrollGallery = (direction: 'left' | 'right'): void => {
    if (scrollRef.current) {
      const firstThumb = scrollRef.current.querySelector(`.${styles.galThumb}`) as HTMLElement;
      const thumbWidth = firstThumb ? firstThumb.offsetWidth : 220;
      const gap = 14;
      const scrollAmount = thumbWidth + gap;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  const processedGalleryItems = React.useMemo(() => {
    const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
    const isImageFile = (fileName: string): boolean => {
      const extension = fileName.split('.').pop()?.toLowerCase();
      return extension ? imageExtensions.indexOf(extension) !== -1 : false;
    };

    return items
      .filter((item: any) => {
        const fileName = item.FileLeafRef ? item.FileLeafRef : '';
        return isImageFile(fileName) && !!item.IsActive;
      })
      .sort((a, b) => {
        const orderA = a.Order !== undefined && a.Order !== null && a.Order !== "" ? Number(a.Order) : (a.Order0 !== undefined && a.Order0 !== null && a.Order0 !== "" ? Number(a.Order0) : null);
        const orderB = b.Order !== undefined && b.Order !== null && b.Order !== "" ? Number(b.Order) : (b.Order0 !== undefined && b.Order0 !== null && b.Order0 !== "" ? Number(b.Order0) : null);

        const isNumA = orderA !== null && !isNaN(orderA);
        const isNumB = orderB !== null && !isNaN(orderB);

        if (isNumA && isNumB) {
          if (orderA === orderB) {
            const idA = a.ID !== undefined && a.ID !== null ? a.ID : (a.Id !== undefined && a.Id !== null ? a.Id : 0);
            const idB = b.ID !== undefined && b.ID !== null ? b.ID : (b.Id !== undefined && b.Id !== null ? b.Id : 0);
            return idA - idB;
          }
          return orderA! - orderB!;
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
  }, [processedGalleryItems]);


  if (!listId) {
    return (
      <div className={styles.s6} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
        <div style={{ color: '#b0b0b0', fontSize: '13px' }}>אנא בחר ספריית מסמכים בהגדרות ה-Web Part</div>
      </div>
    );
  }

  const tenantUrl = new URL(context.pageContext.web.absoluteUrl).origin;

  return (
    <div className={styles.s6}>
      <div className={styles.galTop}>
        <div className={styles.s6Head} style={{ marginBottom: 0 }}>
          <i className="fa-regular fa-images"></i>
          {" "}{title}
        </div>
        {/* <a
          href={allGalleriesUrl}
          className={styles.cardLink}
          style={{ marginTop: 0 }}
          target="_blank"
          data-interception="off"
          rel="noopener noreferrer"
        >
          לכל הגלריות
        </a> */}
      </div>

      <div className={styles.galSlider}>
        {showArrows && (
          <button
            className={styles.galArrow}
            onClick={() => scrollGallery('right')}
            aria-label="הקודם"
          >
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        )}

        <div className={styles.galTrack} ref={scrollRef}>
          {processedGalleryItems.length === 0 ? (
            <div className={styles.emptyState}>
              {emptyStateText}
            </div>
          ) : (
            processedGalleryItems
              .map((item, index) => {
                const imageUrl = item.FileRef ? `${tenantUrl}${item.FileRef}` : "";
                const url = item.Link?.Url || item.Link;

                return (
                  <a
                    key={index}
                    href={url}
                    className={styles.galThumb}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-interception="off"
                  >
                    {imageUrl && (
                      <img src={imageUrl} alt={item.Label || item.FileLeafRef || ""} loading="lazy" />
                    )}
                    <div className={styles.galLbl} title={item.Label || "ללא כותרת"}>
                      {item.Label || "ללא כותרת"}
                    </div>
                  </a>
                );
              })
          )}
        </div>

        {showArrows && (
          <button
            className={styles.galArrow}
            onClick={() => scrollGallery('left')}
            aria-label="הבא"
          >
            <i className="fa-solid fa-chevron-left"></i>
          </button>
        )}
      </div>
    </div>
  );
};

export default PhotoGallery;
