/* eslint-disable */
import * as React from 'react';
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { IUser } from './IUser';
import styles from './Phonebook.module.scss';

interface OrgNode {
  user: IUser;
  children: OrgNode[];
}

export interface IOrgChartModalProps {
  users: IUser[];
  onDismiss: () => void;
  onUserClick: (user: IUser) => void;
  selectedUser?: IUser | null;
}

const AVATAR_COLORS = ['#0078d4', '#107c10', '#d83b01', '#8764b8', '#038387', '#c43e1c', '#0099bc', '#7a7574'];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function buildTree(users: IUser[]): OrgNode[] {
  const nodeMap = new Map<string, OrgNode>(users.map(u => [u.id, { user: u, children: [] }]));
  const roots: OrgNode[] = [];
  const usersById = new Map(users.map(user => [user.id, user]));

  // Remove only the link that *closes* each malformed cycle. The rest of the
  // reporting chain stays intact, so the modal can show all employees up to
  // the point at which the loop was detected.
  const cycleClosingEmployeeIds = new Set<string>();
  const inspectedIds = new Set<string>();
  users.forEach(user => {
    if (inspectedIds.has(user.id)) return;
    const chain: string[] = [];
    const indexById = new Map<string, number>();
    let currentId: string | undefined = user.id;

    while (currentId && usersById.has(currentId) && !inspectedIds.has(currentId)) {
      const repeatedIndex = indexById.get(currentId);
      if (repeatedIndex !== undefined) {
        const cycleIds = chain.slice(repeatedIndex);
        // `currentId` is the final, repeated employee where the loop was
        // detected. Remove that employee's manager link, not the preceding
        // link, so the full chain remains visible through the last pair.
        const closingEmployeeId = currentId;
        cycleClosingEmployeeIds.add(closingEmployeeId);
        console.warn('Circular manager relationship detected; final repeated link removed for the chart.', {
          cycleIds,
          closingEmployeeId,
          managerId: usersById.get(closingEmployeeId)?.manager?.id
        });
        break;
      }
      indexById.set(currentId, chain.length);
      chain.push(currentId);
      currentId = usersById.get(currentId)?.manager?.id;
    }
    chain.forEach(id => inspectedIds.add(id));
  });

  users.forEach(u => {
    const node = nodeMap.get(u.id)!;
    if (u.manager && nodeMap.has(u.manager.id) && !cycleClosingEmployeeIds.has(u.id)) {
      nodeMap.get(u.manager.id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortNode = (n: OrgNode, visited = new Set<string>()): void => {
    if (visited.has(n.user.id)) {
      console.warn('Circular organization tree detected at:', n.user.id);
      return;
    }
    visited.add(n.user.id);
    n.children.sort((a, b) => a.user.displayName.localeCompare(b.user.displayName));
    n.children.forEach(child => sortNode(child, new Set(visited)));
  };
  roots.sort((a, b) => a.user.displayName.localeCompare(b.user.displayName));
  roots.forEach(root => sortNode(root));
  return roots;
}

// ── Tree Node ──────────────────────────────────────────────────────────────────
const OrgHNode: React.FC<{
  node: OrgNode;
  searchText: string;
  onUserClick: (user: IUser) => void;
  selectedUser?: IUser | null;
  ancestorIds: Set<string>;
}> = ({ node, searchText, onUserClick, selectedUser, ancestorIds }) => {
  const { user } = node;
  const isAncestor = ancestorIds.has(user.id);
  const [expanded, setExpanded] = useState(isAncestor);

  useEffect(() => {
    setExpanded(isAncestor);
  }, [isAncestor]);

  const hasChildren = node.children.length > 0;
  const color = getAvatarColor(user.displayName);
  const isExpanded = searchText.length >= 2 ? true : expanded;
  const isMatch = searchText.length >= 2 &&
    user.displayName.toLowerCase().includes(searchText.toLowerCase());
  const isSelected = selectedUser && selectedUser.id === user.id;

  return (
    <div className={styles.orgHNodeWrapper}>
      <div
        data-user-id={user.id}
        className={`${styles.orgHCard}${isMatch ? ` ${styles.orgHCardHighlight}` : ''}${isSelected ? ` ${styles.orgHCardSelected}` : ''}`}
        onClick={() => onUserClick(user)}
        role="button"
        tabIndex={0}
        onKeyPress={e => e.key === 'Enter' && onUserClick(user)}
        title={`${user.displayName}${user.jobTitle ? ` — ${user.jobTitle}` : ''}`}
      >
        {user.showPicture !== false && user.photoUrl ? (
          <img src={user.photoUrl} alt={user.displayName} className={styles.orgHAvatar} onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
            if (fallback) fallback.style.display = 'flex';
          }} />
        ) : null}
        <div className={styles.orgHAvatarFallback} style={{ backgroundColor: color, display: user.photoUrl ? 'none' : 'flex' }}>
          {user.initials}
        </div>
        <p className={styles.orgHName}>{user.displayName}</p>
        {user.jobTitle && <p className={styles.orgHTitle}>{user.jobTitle}</p>}
        {user.department && <p className={styles.orgHDept}>{user.department}</p>}
      </div>

      {hasChildren && (
        <button
          className={`${styles.orgHCountBadge}${!isExpanded ? ` ${styles.orgHCountBadgeCollapsed}` : ''}`}
          onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
          title={isExpanded ? 'Collapse' : `Expand ${node.children.length} direct reports`}
        >
          {isExpanded && searchText.length < 2
            ? <svg viewBox="0 0 10 10" width="10" height="10" fill="currentColor"><path d="M1 7L5 3L9 7" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
            : node.children.length
          }
        </button>
      )}

      {hasChildren && isExpanded && (
        <>
          <div className={styles.orgHConnDown} />
          <div className={styles.orgHChildrenRow}>
            {node.children.map(child => (
              <div key={child.user.id} className={styles.orgHChildSlot}>
                <OrgHNode
                  node={child}
                  searchText={searchText}
                  onUserClick={onUserClick}
                  selectedUser={selectedUser}
                  ancestorIds={ancestorIds}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ── Modal ──────────────────────────────────────────────────────────────────────
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.1;

interface PanState { x: number; y: number; }

const OrgChartModal: React.FC<IOrgChartModalProps> = ({ users, onDismiss, onUserClick, selectedUser }) => {
  const getInitialZoom = (): number => {
    const width = window.innerWidth;
    if (width <= 425) return 0.7;
    if (width <= 768) return 0.8;
    return 1.0;
  };

  const [searchText, setSearchText] = useState('');
  const [zoom, setZoom] = useState(getInitialZoom());
  const [pan, setPan] = useState<PanState>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const contentRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  // Mutable refs hold live values — prevents stale closures in document-level handlers
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const fitRef = useRef<{ zoom: number; pan: PanState }>({ zoom: 1, pan: { x: 0, y: 0 } });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ mouseX: 0, mouseY: 0, panX: 0, panY: 0 });

  const ancestorIds = useMemo(() => {
    const ids = new Set<string>();
    if (!selectedUser) return ids;

    let current: IUser | undefined = selectedUser;
    const visitedManagerIds = new Set<string>();
    while (current) {
      ids.add(current.id);
      if (current.manager) {
        const managerId: string = current.manager.id;
        if (managerId === current.id || visitedManagerIds.has(managerId)) {
          console.warn('Circular manager relationship detected:', {
            employeeId: selectedUser.id,
            managerId
          });
          break;
        }
        visitedManagerIds.add(current.id);
        current = users.find((u: IUser) => u.id === managerId);
      } else {
        current = undefined;
      }
    }
    return ids;
  }, [selectedUser, users]);

  const roots = useMemo(() => buildTree(users), [users]);

  // Find and render only the root branch (department subtree) containing the selectedUser
  const relevantRoots = useMemo(() => {
    if (searchText.trim().length >= 2) return roots;
    if (!selectedUser) return roots;

    let topManagerId: string = selectedUser.id;
    let current: IUser | undefined = selectedUser;
    const visitedManagerIds = new Set<string>();

    while (current && current.manager) {
      const managerId: string = current.manager.id;
      if (managerId === current.id || visitedManagerIds.has(managerId)) {
        console.warn('Circular manager relationship detected:', {
          employeeId: selectedUser.id,
          managerId
        });
        break;
      }
      visitedManagerIds.add(current.id);
      const managerInList: IUser | undefined = users.find((u: IUser) => u.id === managerId);
      if (managerInList) {
        topManagerId = managerId;
        current = managerInList;
      } else {
        break;
      }
    }

    const rootNode = roots.find(r => r.user.id === topManagerId);
    if (rootNode) {
      return [rootNode];
    }

    const findInTree = (node: OrgNode, targetId: string, visited = new Set<string>()): boolean => {
      if (visited.has(node.user.id)) return false;
      if (node.user.id === targetId) return true;
      visited.add(node.user.id);
      return node.children.some(child => findInTree(child, targetId, new Set(visited)));
    };

    const containingRoot = roots.find(r => findInTree(r, selectedUser.id));
    if (containingRoot) {
      return [containingRoot];
    }

    return roots;
  }, [roots, selectedUser, users, searchText]);

  // ── Core helpers ────────────────────────────────────────────────────────────

  const commitTransform = useCallback((newZoom: number, newPan: PanState): void => {
    zoomRef.current = newZoom;
    panRef.current = newPan;
    setZoom(newZoom);
    setPan(newPan);
  }, []);

  // Zoom toward an arbitrary viewport pivot point (defaults to center)
  const doZoom = useCallback((delta: number, pivotX?: number, pivotY?: number): void => {
    const oldZ = zoomRef.current;
    const newZ = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN,
      Math.round((oldZ + delta) * 100) / 100));
    if (newZ === oldZ) return;
    const px = pivotX ?? (contentRef.current ? contentRef.current.clientWidth / 2 : 0);
    const py = pivotY ?? (contentRef.current ? contentRef.current.clientHeight / 2 : 0);
    const ratio = newZ / oldZ;
    const { x, y } = panRef.current;
    commitTransform(newZ, {
      x: px - (px - x) * ratio,
      y: py - (py - y) * ratio,
    });
  }, [commitTransform]);  // Pan and center viewport exactly on the selected employee's card
  const centerOnSelected = useCallback((userId?: string): void => {
    if (!contentRef.current || !treeRef.current) return;

    const targetId = userId || selectedUser?.id;
    if (!targetId) return;

    const selectedCard = treeRef.current.querySelector(`[data-user-id="${targetId}"]`) as HTMLElement;
    if (!selectedCard) return;

    const cardRect = selectedCard.getBoundingClientRect();
    if (cardRect.width === 0 || cardRect.height === 0) return; // Prevent corrupt coordinates if layout is not ready

    const cw = contentRef.current.clientWidth;
    const ch = contentRef.current.clientHeight;

    const contentRect = contentRef.current.getBoundingClientRect();

    const cardRectCenterX = cardRect.left + cardRect.width / 2;
    const cardRectCenterY = cardRect.top + cardRect.height / 2;

    // Origin of the tree in screen space
    const originScreenX = contentRect.left + panRef.current.x;
    const originScreenY = contentRect.top + panRef.current.y;

    // Calculate unscaled coordinates relative to the tree's (0,0) origin
    const cardCenterX = (cardRectCenterX - originScreenX) / zoomRef.current;
    const cardCenterY = (cardRectCenterY - originScreenY) / zoomRef.current;

    const targetZoom = getInitialZoom();
    const newPan: PanState = {
      x: cw / 2 - cardCenterX * targetZoom,
      y: ch / 2 - cardCenterY * targetZoom
    };

    commitTransform(targetZoom, newPan);
  }, [selectedUser, commitTransform]);
  // ── Fit-to-screen ───────────────────────────────────────────────────────────
  const applyFit = useCallback((): void => {
    if (!contentRef.current || !treeRef.current) return;

    if (selectedUser) {
      centerOnSelected(selectedUser.id);
      return;
    }

    const cw = contentRef.current.clientWidth;
    const ch = contentRef.current.clientHeight;
    const tw = treeRef.current.offsetWidth;
    const th = treeRef.current.offsetHeight;
    if (tw === 0 || th === 0) return;
    const pad = 40;
    const scale = Math.min((cw - pad * 2) / tw, (ch - pad * 2) / th, 1);
    const rounded = Math.max(ZOOM_MIN, Math.floor(scale / 0.05) * 0.05);
    const fp: PanState = {
      x: Math.max(pad, (cw - tw * rounded) / 2),
      y: Math.max(pad, (ch - th * rounded) / 2),
    };
    fitRef.current = { zoom: rounded, pan: fp };
    commitTransform(rounded, fp);
  }, [selectedUser, centerOnSelected, commitTransform]);

  // Auto-center or fit on mount / selectedUser change
  useEffect(() => {
    if (selectedUser) {
      centerOnSelected(selectedUser.id);
      const id = setTimeout(() => {
        centerOnSelected(selectedUser.id);
      }, 350);
      return () => clearTimeout(id);
    } else {
      const id = setTimeout(applyFit, 250);
      return () => clearTimeout(id);
    }
  }, [selectedUser]); // eslint-disable-line react-hooks/exhaustive-deps

  // Center on matched user when searching the tree
  useEffect(() => {
    if (searchText.length < 2) return;
    
    const matchedUser = users.find(u => 
      u.displayName.toLowerCase().includes(searchText.toLowerCase())
    );
    
    if (matchedUser) {
      centerOnSelected(matchedUser.id);
      const id = setTimeout(() => {
        centerOnSelected(matchedUser.id);
      }, 350);
      return () => clearTimeout(id);
    }
  }, [searchText, users, centerOnSelected]);

  // ── Drag (document-level for smooth pan even if cursor leaves the element) ──
  useEffect(() => {
    const onMove = (e: MouseEvent): void => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.mouseX;
      const dy = e.clientY - dragStartRef.current.mouseY;
      const np: PanState = {
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      };
      panRef.current = np;
      if (treeRef.current) {
        treeRef.current.style.transform =
          `translate(${np.x}px,${np.y}px) scale(${zoomRef.current})`;
      }
    };
    const onUp = (): void => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      setPan({ ...panRef.current });
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { onDismiss(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault(); doZoom(+ZOOM_STEP);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault(); doZoom(-ZOOM_STEP);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onDismiss, doZoom]);

  // ── Mouse wheel ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        doZoom(
          e.deltaY < 0 ? +ZOOM_STEP : -ZOOM_STEP,
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
      } else {
        const np: PanState = {
          x: panRef.current.x - e.deltaX,
          y: panRef.current.y - e.deltaY,
        };
        panRef.current = np;
        if (treeRef.current) {
          treeRef.current.style.transform =
            `translate(${np.x}px,${np.y}px) scale(${zoomRef.current})`;
        }
        setPan({ ...np });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [doZoom]);

  // ── Button handlers ─────────────────────────────────────────────────────────
  const zoomIn = (): void => doZoom(+ZOOM_STEP);
  const zoomOut = (): void => doZoom(-ZOOM_STEP);
  const zoomFit = (): void => commitTransform(fitRef.current.zoom, fitRef.current.pan);

  // ── Canvas mouse-down ───────────────────────────────────────────────────────
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest('button') || t.closest('[role="button"]') || t.closest('a')) return;
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      panX: panRef.current.x,
      panY: panRef.current.y,
    };
  };

  // ── Touch pan handlers ──────────────────────────────────────────────────────
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>): void => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    isDraggingRef.current = true;
    dragStartRef.current = {
      mouseX: touch.clientX,
      mouseY: touch.clientY,
      panX: panRef.current.x,
      panY: panRef.current.y,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>): void => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const np: PanState = {
      x: dragStartRef.current.panX + (touch.clientX - dragStartRef.current.mouseX),
      y: dragStartRef.current.panY + (touch.clientY - dragStartRef.current.mouseY),
    };
    panRef.current = np;
    if (treeRef.current) {
      treeRef.current.style.transform =
        `translate(${np.x}px,${np.y}px) scale(${zoomRef.current})`;
    }
  };

  const handleTouchEnd = (): void => {
    isDraggingRef.current = false;
    setPan({ ...panRef.current });
  };

  return (
    <div className={styles.panelOverlay} role="dialog" aria-modal="true" aria-label="Organization Chart">
      <div className={styles.orgChartModal} onClick={e => e.stopPropagation()}>

        {/* ── Close button ── */}
        <button className={styles.orgChartCloseBtn} onClick={onDismiss} aria-label="Close">✕</button>

        {/* ── Header ── */}
        <div className={styles.orgChartModalHeader}>
          <div className={styles.orgChartModalTitle}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3h7z" />
            </svg>
            <span>ספר טלפונים - עץ ארגוני</span>
            <span className={styles.orgChartUserCount}>{users.length} אנשים</span>
          </div>

          {/* Search */}
          <div className={styles.orgChartSearchWrapper}>
            <svg className={styles.orgChartSearchIcon} viewBox="0 0 16 16" width="14" height="14">
              <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.099zm-5.242 1.156a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z" />
            </svg>
            <input
              type="text"
              placeholder="חיפוש עובד בעץ..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              className={styles.orgChartSearchInput}
            />
            {searchText && (
              <button className={styles.clearSearch} onClick={() => setSearchText('')}>✕</button>
            )}
          </div>

          {/* Zoom controls */}
          <div className={styles.orgChartZoomControls}>
            <button className={styles.orgChartZoomBtn} onClick={zoomOut} title="Zoom out" disabled={zoom <= ZOOM_MIN}>−</button>
            <span className={styles.orgChartZoomLabel}>{Math.round(zoom * 100)}%</span>
            <button className={styles.orgChartZoomBtn} onClick={zoomIn} title="Zoom in" disabled={zoom >= ZOOM_MAX}>+</button>
            <button className={styles.orgChartZoomBtn} onClick={zoomFit} title="Fit to screen">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                <path d="M1.5 1h4v1.5h-2.5v2.5h-1.5v-4zm9 0h4v4h-1.5v-2.5h-2.5v-1.5zm-9 9h1.5v2.5h2.5v1.5h-4v-4zm10.5 2.5v-2.5h1.5v4h-4v-1.5h2.5z" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── Canvas ── */}
        <div
          className={styles.orgChartModalContent}
          ref={contentRef}
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            ref={treeRef}
            style={{
              position: 'absolute',
              transformOrigin: '0 0',
              transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
              willChange: 'transform',
            }}
          >
            <div className={styles.orgChartTree}>
              {relevantRoots.map(root => (
                <OrgHNode
                  key={root.user.id}
                  node={root}
                  searchText={searchText}
                  onUserClick={onUserClick}
                  selectedUser={selectedUser}
                  ancestorIds={ancestorIds}
                />
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OrgChartModal;
