'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { showToast } from '@/core';
import { payrollRunApi } from '../utils/payrollRunApi';

// The location the run selected an employee by (salary location, else working). Rows from
// the verify endpoints carry it as `payroll_location`; rows already normalised for the
// tables carry it in `working_location`.
const employeeLocationName = (emp) => emp.payroll_location || emp.working_location || '';

// `locationNames` empty means every location.
export const matchesEmployeeFilters = (emp, searchTerm, locationNames) => {
    if (locationNames.size > 0 && !locationNames.has(employeeLocationName(emp))) return false;
    const search = searchTerm.trim().toLowerCase();
    if (!search) return true;
    return (
        emp.employee_full_name?.toLowerCase().includes(search) ||
        String(emp.employee_id).toLowerCase().includes(search) ||
        emp.designation?.toLowerCase().includes(search) ||
        emp.department?.toLowerCase().includes(search)
    );
};

/**
 * Who a run (or a simulation of one) would cover: the eligible employees at the selected
 * locations for the pay period, less anyone taken out by hand, plus anyone pulled in from
 * the excluded list. Shared by Create Run and Simulate so both pick employees by the same
 * rules — `allIncludedEmployees` is what either one submits.
 *
 * `locationItems` is the full location list as `{ id, name }`; only the selected ones feed
 * the per-table location filters.
 */
const useRunEmployeeSelection = ({ companyId, payPeriodId, selectedLocations, locationItems = [] }) => {
    const includedScrollRef = useRef(null);

    // States for manually included employees and table lists
    const [manuallyIncludedEmployees, setManuallyIncludedEmployees] = useState([]);
    const [manuallyExcludedEmployeeIds, setManuallyExcludedEmployeeIds] = useState([]);
    const [excludedEmployees, setExcludedEmployees] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [excludedPage, setExcludedPage] = useState(1);
    const [excludedSearch, setExcludedSearch] = useState('');
    const [debouncedExcludedSearch, setDebouncedExcludedSearch] = useState('');
    const [excludedLoading, setExcludedLoading] = useState(false);
    const [loadMoreLoading, setLoadMoreLoading] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [excludedTotalCount, setExcludedTotalCount] = useState(0);
    const [includedLocationFilter, setIncludedLocationFilter] = useState([]);
    const [excludedLocationFilter, setExcludedLocationFilter] = useState([]);

    // Drag-over hover states
    const [isDragOverIncluded, setIsDragOverIncluded] = useState(false);
    const [isDragOverExcluded, setIsDragOverExcluded] = useState(false);

    // Scroll to bottom when an employee is manually included
    useEffect(() => {
        if (manuallyIncludedEmployees.length > 0 && includedScrollRef.current) {
            setTimeout(() => {
                if (includedScrollRef.current) {
                    includedScrollRef.current.scrollTo({
                        top: includedScrollRef.current.scrollHeight,
                        behavior: 'smooth',
                    });
                }
            }, 100);
        }
    }, [manuallyIncludedEmployees.length]);

    // Debounce the excluded search, which goes to the server. The included search does
    // not: that list is fully loaded and filtered locally, see filteredIncludedEmployees.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedExcludedSearch(excludedSearch);
        }, 400);
        return () => clearTimeout(timer);
    }, [excludedSearch]);

    // Only the locations picked for this run can appear in either table.
    const selectedLocationItems = useMemo(() => {
        const selected = new Set(selectedLocations.map(String));
        return locationItems.filter((loc) => selected.has(loc.id));
    }, [locationItems, selectedLocations]);

    const locationFilterOptions = useMemo(
        () => selectedLocationItems.map((loc) => ({ value: loc.id, label: loc.name })),
        [selectedLocationItems]
    );

    const locationNamesFor = (ids) => {
        const picked = new Set(ids.map(String));
        return new Set(selectedLocationItems.filter((loc) => picked.has(loc.id)).map((loc) => loc.name));
    };
    const includedLocationNames = useMemo(
        () => locationNamesFor(includedLocationFilter),
        [selectedLocationItems, includedLocationFilter]
    );
    const excludedLocationNames = useMemo(
        () => locationNamesFor(excludedLocationFilter),
        [selectedLocationItems, excludedLocationFilter]
    );

    // Reset manually included employees, excluded list when locations or pay period change
    useEffect(() => {
        setManuallyIncludedEmployees([]);
        setManuallyExcludedEmployeeIds([]);
        setExcludedEmployees([]);
        setEmployeeSearchTerm('');
        setExcludedSearch('');
        setExcludedTotalCount(0);
        setIncludedLocationFilter([]);
        setExcludedLocationFilter([]);
    }, [selectedLocations, payPeriodId]);

    const handleExcludeEmployee = (emp) => {
        const empId = String(emp.employee_id);
        setManuallyIncludedEmployees((prev) =>
            prev.filter((item) => String(item.employee_id) !== empId)
        );

        const defaultIncluded = verificationResult?.included_employees || [];
        const isDefault = defaultIncluded.some((item) => String(item.employee_id) === empId);
        if (isDefault) {
            setManuallyExcludedEmployeeIds((prev) => {
                if (prev.includes(empId)) return prev;
                return [...prev, empId];
            });
        }
    };

    // Fetch Excluded Employees
    const fetchExcludedEmployees = async (searchVal = '', pageNum = 1, isLoadMore = false) => {
        if (!companyId || selectedLocations.length === 0 || !payPeriodId) return;

        if (pageNum === 1) {
            setExcludedLoading(true);
        } else {
            setLoadMoreLoading(true);
        }
        try {
            const res = await payrollRunApi.fetchExcluded({
                company_id: companyId,
                pay_period_id: payPeriodId,
                // Narrowed server-side so the count and "Load More" paging follow the filter.
                location_ids: excludedLocationFilter.length > 0 ? excludedLocationFilter : selectedLocations,
                page: pageNum,
                employee_search: searchVal,
            });

            const mappedResults = (res?.results || []).map(emp => ({
                employee_id: String(emp.employee_id),
                employee_full_name: emp.employee_full_name,
                designation: emp.designation || '',
                department: emp.department || '',
                // Shown under "Location": the payroll location the run selected by.
                working_location: emp.payroll_location || emp.working_location || '',
                excluded_reason: emp.excluded_reason || '',
            }));

            if (isLoadMore) {
                setExcludedEmployees(prev => {
                    const existingIds = new Set(prev.map(emp => String(emp.employee_id)));
                    const filteredNew = mappedResults.filter(emp => !existingIds.has(String(emp.employee_id)));
                    return [...prev, ...filteredNew];
                });
            } else {
                setExcludedEmployees(mappedResults);
            }
            setExcludedTotalCount(res?.count || 0);
            setHasMore(!!res?.next);
            setExcludedPage(pageNum);
        } catch (err) {
            console.error('Failed to fetch excluded employees:', err);
            showToast('Failed to load excluded employees.', 'danger');
        } finally {
            setExcludedLoading(false);
            setLoadMoreLoading(false);
        }
    };

    // Auto-fetch Excluded Employees when dependencies change
    useEffect(() => {
        if (companyId && selectedLocations.length > 0 && payPeriodId) {
            fetchExcludedEmployees(debouncedExcludedSearch, 1, false);
        } else {
            setExcludedEmployees([]);
        }
    }, [companyId, selectedLocations, payPeriodId, debouncedExcludedSearch, excludedLocationFilter]);

    // Verification Auto-Trigger via TanStack Query
    // No employee_search here: the result is the run's whole eligible list, and it is what
    // Create Run submits. Narrowing it by the search box dropped everyone not matching the
    // search from the run, and hid hand-excluded employees from the excluded table.
    const canVerify = Boolean(companyId && selectedLocations.length > 0 && payPeriodId);
    const lastVerifyErrorAtRef = useRef(0);
    const {
        data: verificationQueryData = null,
        isFetching: verifyLoading,
        error: verifyError,
        errorUpdatedAt: verifyErrorAt,
    } = useQuery({
        queryKey: ['payroll-run-verify', companyId, selectedLocations, payPeriodId],
        queryFn: () =>
            payrollRunApi.verify({
                company_id: companyId,
                location_ids: selectedLocations,
                pay_period_id: payPeriodId,
            }),
        enabled: canVerify,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
    });
    useEffect(() => {
        if (!verifyError || !verifyErrorAt || lastVerifyErrorAtRef.current === verifyErrorAt) return;
        lastVerifyErrorAtRef.current = verifyErrorAt;
        showToast(verifyError?.message || 'Failed to verify eligible employees.', 'danger');
    }, [verifyError, verifyErrorAt]);
    const verificationResult = canVerify ? verificationQueryData : null;

    // Computed total list of included employees
    const allIncludedEmployees = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const excludedIdsSet = new Set(manuallyExcludedEmployeeIds.map(String));
        const filteredDefault = defaultIncluded.filter(emp => !excludedIdsSet.has(String(emp.employee_id)));
        // Normalised the same way the excluded table maps its rows: the run selected these
        // people by their payroll location (salary, else working), so that is what the
        // Location column has to show. Spreading the row raw left this table reading
        // `working_location` while the excluded table beside it read the payroll location,
        // so the two disagreed for exactly the transferred employees the rule exists for.
        const defaultMapped = filteredDefault.map(emp => ({
            ...emp,
            working_location: emp.payroll_location || emp.working_location || '',
            isManuallyIncluded: false,
        }));

        const defaultIds = new Set(defaultMapped.map(emp => String(emp.employee_id)));
        const filteredManual = manuallyIncludedEmployees.filter(emp => !defaultIds.has(String(emp.employee_id)));
        const manualMapped = filteredManual.map(emp => ({ ...emp, isManuallyIncluded: true }));

        return [...defaultMapped, ...manualMapped];
    }, [verificationResult?.included_employees, manuallyIncludedEmployees, manuallyExcludedEmployeeIds]);

    // Filtered employees for frontend search on Included Employees
    const filteredIncludedEmployees = useMemo(() => {
        return allIncludedEmployees.filter(emp =>
            matchesEmployeeFilters(emp, employeeSearchTerm, includedLocationNames)
        );
    }, [allIncludedEmployees, employeeSearchTerm, includedLocationNames]);

    // Filtered visible Excluded Employees (hide any employee who is currently manually included)
    const visibleExcludedEmployees = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const excludedDefaultSet = new Set(manuallyExcludedEmployeeIds.map(String));
        // These were eligible and the operator took them out by hand, so they carry no
        // reason from the server. Saying so beats leaving the column blank next to rows
        // that explain themselves.
        const manuallyExcludedObjects = defaultIncluded
            .filter(emp => excludedDefaultSet.has(String(emp.employee_id)))
            .map(emp => ({ ...emp, excluded_reason: 'Removed from this run by you' }));

        const combined = [...excludedEmployees, ...manuallyExcludedObjects];
        const includedIds = new Set(allIncludedEmployees.map(emp => String(emp.employee_id)));

        const result = [];
        const seenIds = new Set();
        for (const emp of combined) {
            const idStr = String(emp.employee_id);
            if (!includedIds.has(idStr) && !seenIds.has(idStr)) {
                seenIds.add(idStr);
                result.push(emp);
            }
        }

        return result.filter(emp =>
            matchesEmployeeFilters(emp, excludedSearch, excludedLocationNames)
        );
    }, [excludedEmployees, manuallyExcludedEmployeeIds, verificationResult?.included_employees, allIncludedEmployees, excludedSearch, excludedLocationNames]);

    // The server count already honours the search and location filter, so only the local
    // moves (excluded by hand, or pulled across into the included list) that match the
    // same filters adjust it.
    const visibleExcludedCount = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const defaultIncludedSet = new Set(defaultIncluded.map(emp => String(emp.employee_id)));
        const manuallyExcludedSet = new Set(manuallyExcludedEmployeeIds.map(String));
        const matches = (emp) => matchesEmployeeFilters(emp, excludedSearch, excludedLocationNames);

        const matchingManuallyExcludedCount = defaultIncluded.filter(emp =>
            manuallyExcludedSet.has(String(emp.employee_id)) && matches(emp)
        ).length;

        const matchingManuallyIncludedFromExcludedCount = manuallyIncludedEmployees.filter(emp =>
            !defaultIncludedSet.has(String(emp.employee_id)) && matches(emp)
        ).length;

        return Math.max(0, excludedTotalCount + matchingManuallyExcludedCount - matchingManuallyIncludedFromExcludedCount);
    }, [excludedTotalCount, manuallyExcludedEmployeeIds, manuallyIncludedEmployees, verificationResult?.included_employees, excludedSearch, excludedLocationNames]);

    // Drag-and-drop helpers
    const includeEmployee = (emp) => {
        const empId = String(emp.employee_id);
        if (manuallyExcludedEmployeeIds.includes(empId)) {
            setManuallyExcludedEmployeeIds(prev => prev.filter(id => id !== empId));
            return;
        }

        setManuallyIncludedEmployees(prev => {
            const exists = prev.some(item => String(item.employee_id) === empId);
            if (exists) return prev;
            return [...prev, {
                employee_id: emp.employee_id,
                employee_full_name: emp.employee_full_name,
                designation: emp.designation,
                department: emp.department,
                working_location: emp.payroll_location || emp.working_location || '',
            }];
        });
    };

    // Bulk moves, applied to the rows a table is currently showing — so a search or a
    // location filter narrows what "all" means, as it does on screen.
    const excludeMany = (emps) => {
        const ids = new Set(emps.map((emp) => String(emp.employee_id)));
        if (ids.size === 0) return;
        const defaultIds = new Set(
            (verificationResult?.included_employees || []).map((emp) => String(emp.employee_id))
        );
        setManuallyIncludedEmployees((prev) => prev.filter((emp) => !ids.has(String(emp.employee_id))));
        setManuallyExcludedEmployeeIds((prev) => {
            const next = new Set(prev);
            ids.forEach((id) => { if (defaultIds.has(id)) next.add(id); });
            return Array.from(next);
        });
    };

    const includeMany = (emps) => {
        const ids = new Set(emps.map((emp) => String(emp.employee_id)));
        if (ids.size === 0) return;
        const defaultIds = new Set(
            (verificationResult?.included_employees || []).map((emp) => String(emp.employee_id))
        );
        setManuallyExcludedEmployeeIds((prev) => prev.filter((id) => !ids.has(String(id))));
        setManuallyIncludedEmployees((prev) => {
            const existing = new Set(prev.map((emp) => String(emp.employee_id)));
            const added = emps
                .filter((emp) => !defaultIds.has(String(emp.employee_id)) && !existing.has(String(emp.employee_id)))
                .map((emp) => ({
                    employee_id: emp.employee_id,
                    employee_full_name: emp.employee_full_name,
                    designation: emp.designation,
                    department: emp.department,
                    working_location: emp.payroll_location || emp.working_location || '',
                }));
            return added.length ? [...prev, ...added] : prev;
        });
    };

    const dragStart = (source) => (e, employee) => {
        e.dataTransfer.setData('application/json', JSON.stringify({
            source,
            employeeId: employee.employee_id,
            employee: employee
        }));
        e.dataTransfer.effectAllowed = 'move';
    };

    const dragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const dropFrom = (expectedSource, setDragOver, onEmployee) => (e) => {
        e.preventDefault();
        setDragOver(false);
        try {
            const dataStr = e.dataTransfer.getData('application/json');
            if (!dataStr) return;
            const data = JSON.parse(dataStr);
            if (data.source === expectedSource) {
                onEmployee(data.employee);
            }
        } catch (err) {
            console.error('Drop failed:', err);
        }
    };

    const isReady = Boolean(companyId && selectedLocations.length > 0 && payPeriodId);

    return {
        isReady,
        includedScrollRef,
        verifyLoading,
        excludedLoading,
        loadMoreLoading,
        hasMore,
        locationFilterOptions,

        allIncludedEmployees,
        filteredIncludedEmployees,
        visibleExcludedEmployees,
        visibleExcludedCount,
        manuallyIncludedCount: manuallyIncludedEmployees.length,

        employeeSearchTerm,
        setEmployeeSearchTerm,
        excludedSearch,
        setExcludedSearch,
        includedLocationFilter,
        setIncludedLocationFilter,
        excludedLocationFilter,
        setExcludedLocationFilter,

        includeEmployee,
        excludeEmployee: handleExcludeEmployee,
        excludeAllShown: () => excludeMany(filteredIncludedEmployees),
        includeAllShown: () => includeMany(visibleExcludedEmployees),
        loadMoreExcluded: () => fetchExcludedEmployees(debouncedExcludedSearch, excludedPage + 1, true),

        isDragOverIncluded,
        isDragOverExcluded,
        onDragStartFromIncluded: dragStart('included'),
        onDragStartFromExcluded: dragStart('excluded'),
        includedDropZone: {
            onDragOver: dragOver,
            onDragEnter: (e) => { e.preventDefault(); setIsDragOverIncluded(true); },
            onDragLeave: () => setIsDragOverIncluded(false),
            onDrop: dropFrom('excluded', setIsDragOverIncluded, includeEmployee),
        },
        excludedDropZone: {
            onDragOver: dragOver,
            onDragEnter: (e) => { e.preventDefault(); setIsDragOverExcluded(true); },
            onDragLeave: () => setIsDragOverExcluded(false),
            onDrop: dropFrom('included', setIsDragOverExcluded, handleExcludeEmployee),
        },
    };
};

export default useRunEmployeeSelection;
