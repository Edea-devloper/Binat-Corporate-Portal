/* eslint-disable */
import * as React from 'react';
import styles from './Phonebook.module.scss';
import type { IPhonebookProps } from './IPhonebookProps';
import { IUser } from './IUser';
import OrgChartModal from './OrgChartModal';
import { readEmployeesCacheThenRefresh } from './SharePointEmployeeService';
import { getUserPhotoFromGraph } from '../../../utilities/graph/user-photo';

interface IMultiSelectDropdownProps {
  options: string[];
  selectedOptions: string[];
  onChange: (selected: string[]) => void;
  placeholder: string;
}

const MultiSelectDropdown: React.FC<IMultiSelectDropdownProps> = ({
  options,
  selectedOptions,
  onChange,
  placeholder
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleToggle = () => setIsOpen(!isOpen);

  const handleOptionClick = (option: string) => {
    if (selectedOptions.indexOf(option) !== -1) {
      onChange(selectedOptions.filter(o => o !== option));
    } else {
      onChange([...selectedOptions, option]);
    }
  };

  const handleSelectAll = () => {
    if (selectedOptions.length === options.length) {
      onChange([]);
    } else {
      onChange([...options]);
    }
  };

  const getDisplayText = () => {
    if (selectedOptions.length === 0) {
      return placeholder;
    }
    if (selectedOptions.length === 1) {
      return selectedOptions[0];
    }
    return `${placeholder} (${selectedOptions.length})`;
  };

  return (
    <div className={styles.modernDropdown} ref={containerRef}>
      <div className={`${styles.dropdownHeader} ${isOpen ? styles.open : ''}`} onClick={handleToggle}>
        <span className={styles.dropdownValue} title={getDisplayText()}>
          {getDisplayText()}
        </span>
        <i className={`fa-solid fa-chevron-down ${styles.dropdownArrow} ${isOpen ? styles.rotated : ''}`}></i>
      </div>
      {isOpen && (
        <div className={styles.dropdownListContainer}>
          <div className={styles.dropdownItem} onClick={handleSelectAll}>
            <input
              type="checkbox"
              checked={selectedOptions.length === options.length && options.length > 0}
              readOnly
            />
            <span style={{ fontWeight: 600 }}>בחר הכל</span>
          </div>
          <div className={styles.dropdownDivider} />
          <div className={styles.dropdownList}>
            {options.map((option, idx) => {
              const isSelected = selectedOptions.indexOf(option) !== -1;
              return (
                <div
                  key={idx}
                  className={`${styles.dropdownItem} ${isSelected ? styles.selected : ''}`}
                  onClick={() => handleOptionClick(option)}
                >
                  <input type="checkbox" checked={isSelected} readOnly />
                  <span>{option}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const Phonebook: React.FC<IPhonebookProps> = ({
  context,
  graphClient,
  listId,
  title,
  pageSize,
  sortBy = 'displayName',
  sortDirection = 'asc',
}) => {
  const [employees, setEmployees] = React.useState<IUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [tempSearchTerm, setTempSearchTerm] = React.useState('');
  const [selectedDepts, setSelectedDepts] = React.useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = React.useState<string[]>([]);
  const [selectedCompanies, setSelectedCompanies] = React.useState<string[]>([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [showOrgChart, setShowOrgChart] = React.useState(false);
  const [selectedUserForOrgChart, setSelectedUserForOrgChart] = React.useState<IUser | null>(null);
  const attemptedAdPhotoIds = React.useRef<Set<string>>(new Set());
  // Reset page when search/filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDepts, selectedRoles, selectedCompanies]);

  // Load employees from the configured Employee Directory list on mount.
  React.useEffect(() => {
    const loadEmployees = async () => {
      try {
        setLoading(true);
        attemptedAdPhotoIds.current.clear();
        if (!listId) {
          setEmployees([]);
          return;
        }
        const loadAdPhotos = (users: IUser[]): void => {
          if (!graphClient) return;
          users.forEach(user => {
            // A custom list image wins; otherwise use AD unless pictures were
            // explicitly disabled for this employee.
            if (user.showPicture === false || user.photoUrl || attemptedAdPhotoIds.current.has(user.id)) return;
            attemptedAdPhotoIds.current.add(user.id);
            void getUserPhotoFromGraph(graphClient, user.mail || user.userPrincipalName || '').then(photoUrl => {
              if (!photoUrl) return;
              setEmployees(current => current.map(item => item.id === user.id ? { ...item, photoUrl } : item));
            });
          });
        };
        const users = await readEmployeesCacheThenRefresh(context, listId, refreshed => {
          setEmployees(refreshed);
          loadAdPhotos(refreshed);
        });
        setEmployees(users);
        loadAdPhotos(users);
      } catch (error) {
        console.error("Error loading employees from the Employee Directory list:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEmployees().catch(console.error);
  }, [context, graphClient, listId]);


  // Dynamically extract filter lists from retrieved data
  const departments = React.useMemo(() => {
    const depts = new Set<string>();
    employees.forEach(emp => {
      if (emp.department) depts.add(emp.department.trim());
    });
    return Array.from(depts).sort();
  }, [employees]);

  const roles = React.useMemo(() => {
    const jobTitles = new Set<string>();
    employees.forEach(emp => {
      if (emp.jobTitle) jobTitles.add(emp.jobTitle.trim());
    });
    return Array.from(jobTitles).sort();
  }, [employees]);

  const companies = React.useMemo(() => {
    const comps = new Set<string>();
    employees.forEach(emp => {
      if (emp.companyName) comps.add(emp.companyName.trim());
    });
    return Array.from(comps).sort();
  }, [employees]);

  // Filtering Logic
  const filteredEmployees = employees.filter(emp => {
    const searchLower = searchTerm.toLowerCase().trim();

    const displayName = (emp.displayName || "").toLowerCase();
    const mail = (emp.mail || "").toLowerCase();
    const department = (emp.department || "").toLowerCase();
    const jobTitle = (emp.jobTitle || "").toLowerCase();
    const mobilePhone = (emp.mobilePhone || "").toLowerCase();
    const officeLocation = (emp.officeLocation || "").toLowerCase();
    const companyName = (emp.companyName || "").toLowerCase();
    const businessPhones = (emp.businessPhones || []).map(p => p.toLowerCase());

    const matchesSearch = !searchLower ||
      displayName.includes(searchLower) ||
      mail.includes(searchLower) ||
      department.includes(searchLower) ||
      jobTitle.includes(searchLower) ||
      mobilePhone.includes(searchLower) ||
      officeLocation.includes(searchLower) ||
      companyName.includes(searchLower) ||
      businessPhones.some(phone => phone.includes(searchLower));

    const matchesDept = selectedDepts.length === 0 || selectedDepts.indexOf(emp.department?.trim() || "") !== -1;
    const matchesRole = selectedRoles.length === 0 || selectedRoles.indexOf(emp.jobTitle?.trim() || "") !== -1;
    const matchesCompany = selectedCompanies.length === 0 || selectedCompanies.indexOf(emp.companyName?.trim() || "") !== -1;
    return matchesSearch && matchesDept && matchesRole && matchesCompany;
  });

  const sortedEmployees = React.useMemo(() => {
    return [...filteredEmployees].sort((a: any, b: any) => {
      const valA = (a[sortBy] || '').toString().trim().toLowerCase();
      const valB = (b[sortBy] || '').toString().trim().toLowerCase();

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredEmployees, sortBy, sortDirection]);

  const totalPages = Math.ceil(sortedEmployees.length / pageSize);
  const paginatedEmployees = sortedEmployees.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className={styles.viewPhonebook}>
      {/* Breadcrumbs */}
      {/* <div className={styles.crumb}>
        <a href="#">דף הבית</a>
        <i className="fa-solid fa-chevron-left" style={{ fontSize: '9px' }}></i>
        <span>ספר טלפונים ארגוני</span>
      </div> */}

      {/* Page Header */}
      <div className={styles.pageHead}>
        <div>
          <div className={styles.pageTitle}>
            <i className="fa-solid fa-address-book"></i>
            {" "}{title}
          </div>
          <div className={styles.pageSub}>
            חיפוש וצפייה בפרטי עובדים מתוך רשימת העובדים בפורטל
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.filterRow}>
          <div className={styles.fieldClear}>
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="חיפוש לפי שם, אימייל, מחלקה, תפקיד, טלפון..."
              value={tempSearchTerm}
              onChange={(e) => setTempSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSearchTerm(tempSearchTerm);
                }
              }}
            />
            {tempSearchTerm.trim() && (
              <i
                className={`fa-solid fa-circle-xmark ${styles.clearSearchIcon}`}
                onClick={() => {
                  setTempSearchTerm('');
                  setSearchTerm('');
                }}
                style={{ cursor: 'pointer', position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#a1a1aa' }}
              ></i>
            )}
          </div>

          <MultiSelectDropdown
            options={departments}
            selectedOptions={selectedDepts}
            onChange={setSelectedDepts}
            placeholder="כל המחלקות"
          />

          <MultiSelectDropdown
            options={roles}
            selectedOptions={selectedRoles}
            onChange={setSelectedRoles}
            placeholder="כל התפקידים"
          />

          <MultiSelectDropdown
            options={companies}
            selectedOptions={selectedCompanies}
            onChange={setSelectedCompanies}
            placeholder="כל החברות"
          />

          <button
            className={styles.srchBtn}
            onClick={() => setSearchTerm(tempSearchTerm)}
          >
            <i className="fa-solid fa-magnifying-glass"></i>
            חיפוש
          </button>

          {(searchTerm.trim() || tempSearchTerm.trim() || selectedDepts.length > 0 || selectedRoles.length > 0 || selectedCompanies.length > 0) && (
            <button
              className={styles.clearFiltersBtn}
              onClick={() => {
                setTempSearchTerm('');
                setSearchTerm('');
                setSelectedDepts([]);
                setSelectedRoles([]);
                setSelectedCompanies([]);
              }}
            >
              <i className="fa-solid fa-filter-circle-xmark"></i>
              נקה מסננים
            </button>
          )}
        </div>
      </div>

      {/* Results Metadata */}
      <div className={styles.resultMeta}>
        <div className={styles.resultCount}>
          {loading ? (
            <span>טוען נתוני עובדים...</span>
          ) : filteredEmployees.length === 0 ? (
            <span>לא נמצאו עובדים</span>
          ) : (
            <span>
              מציג <b>{paginatedEmployees.length}</b> מתוך <b>{filteredEmployees.length}</b> עובדים
            </span>
          )}
        </div>
        <div className={styles.viewNote}>
          <i className="fa-solid fa-eye"></i>
          תצוגה בלבד – הנתונים והתמונות נשלפים מרשימת העובדים בפורטל
        </div>
      </div>

      {/* Loading indicator */}
      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '200px', flexDirection: 'column', gap: '15px' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '32px', color: '#e2231a' }}></i>
          <span style={{ fontSize: '14px', color: '#6b7280' }}>טוען רשימת עובדים ותמונות...</span>
        </div>
      )}


      {/* Employee Cards Grid */}
      {!loading && (
        <>
          {filteredEmployees.length === 0 ? (
            <div className={styles.emptyState}>
              {"לא נמצאו עובדים התואמים לחיפוש"}
            </div>
          ) : (
            <div className={styles.empGrid}>
              {paginatedEmployees.map((emp) => {
                const officePhone = emp.businessPhones?.[0] || "";
                const mobilePhone = emp.mobilePhone || "";
                const emailAddress = emp.mail || emp.userPrincipalName || "";
                const managerName = emp.manager?.displayName || "";

                return (
                  <div key={emp.id} className={styles.emp}>
                    <div className={styles.empTop}>
                      {emp.showPicture !== false && emp.photoUrl ? (
                        <img className={styles.empAv} src={emp.photoUrl} alt={emp.displayName} onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                          if (fallback) fallback.style.display = 'flex';
                        }} />
                      ) : null}
                      <div className={styles.empAv} style={{ display: emp.photoUrl ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e2231a', fontSize: '18px', fontWeight: 'bold', color: '#ffffff', border: '2px solid #e0e7ff' }}>
                        {emp.initials || "?"}
                      </div>
                      <div className={styles.empId}>
                        <div className={styles.empName}>{emp.displayName}</div>
                        <div className={styles.empRole}>{emp.jobTitle || " "}</div>
                      </div>
                      {emp.department && (
                        <span className={styles.deptTag}>{emp.department}</span>
                      )}
                    </div>
                    <div className={styles.empRows}>
                      <div>
                        <i className="fa-solid fa-phone"></i>
                        <span className={styles.lbl}>משרד</span>
                        {officePhone ? (
                          <a href={`tel:${officePhone}`} className={styles.vLtrLink} title={officePhone}>
                            {officePhone}
                          </a>
                        ) : (
                          <span className={styles.vLtr}>-</span>
                        )}
                      </div>
                      <div>
                        <i className="fa-solid fa-mobile-screen"></i>
                        <span className={styles.lbl}>נייד</span>
                        {mobilePhone ? (
                          <a href={`tel:${mobilePhone}`} className={styles.vLtrLink} title={mobilePhone}>
                            {mobilePhone}
                          </a>
                        ) : (
                          <span className={styles.vLtr}>-</span>
                        )}
                      </div>
                      <div>
                        <i className="fa-regular fa-envelope"></i>
                        <span className={styles.lbl}>מייל</span>
                        {emailAddress ? (
                          <a href={`mailto:${emailAddress}`} className={styles.vLtrLink} title={emailAddress}>
                            {emailAddress}
                          </a>
                        ) : (
                          <span className={styles.vLtr}>-</span>
                        )}
                      </div>
                      <div>
                        <i className="fa-solid fa-user-tie"></i>
                        <span className={styles.lbl}>מנהל</span>
                        <span className={styles.managerVal} title={managerName || "-"}>
                          {managerName || "-"}
                        </span>
                      </div>
                    </div>
                    <div className={styles.empActions}>
                      {mobilePhone ? (
                        <a href={`tel:${mobilePhone}`}>
                          <i className="fa-solid fa-phone"></i>
                          חיוג
                        </a>
                      ) : (
                        <a style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                          <i className="fa-solid fa-phone"></i>
                          חיוג
                        </a>
                      )}
                      {emailAddress ? (
                        <a href={`mailto:${emailAddress}`}>
                          <i className="fa-regular fa-envelope"></i>
                          מייל
                        </a>
                      ) : (
                        <a style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                          <i className="fa-regular fa-envelope"></i>
                          מייל
                        </a>
                      )}
                      <a
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setSelectedUserForOrgChart(emp);
                          setShowOrgChart(true);
                        }}
                      >
                        <i className="fa-solid fa-sitemap"></i>
                        בעץ
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  className={`${styles.pageBtn} ${page === currentPage ? styles.activePage : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
            </div>
          )}        </>
      )}

      {/* Org Chart Modal */}
      {showOrgChart && (
        <OrgChartModal
          users={employees}
          onDismiss={() => setShowOrgChart(false)}
          onUserClick={(user) => {
            setShowOrgChart(false);
            setTempSearchTerm(user.displayName);
            setSearchTerm(user.displayName);
          }}
          selectedUser={selectedUserForOrgChart}
        />
      )}
    </div>
  );
};

export default Phonebook;
