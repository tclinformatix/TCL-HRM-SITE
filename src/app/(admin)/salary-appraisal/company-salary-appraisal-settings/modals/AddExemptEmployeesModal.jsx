'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import {
    companySalaryAppraisalSettingsApi,
    formatEmployeeFullName,
} from '../utils/companySalaryAppraisalSettingsApi';
import { showToast } from '@/utils/toast';

const AddExemptEmployeesModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
}) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeesPage, setEmployeesPage] = useState(1);
    const [employeesHasMore, setEmployeesHasMore] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const searchDebounceRef = useRef(null);

    const companyId = record?.company || record?.company_details?.id;
    const companyName = record?.company_details?.name || record?.company_name || '—';

    // Current exempted IDs from record
    const alreadyExemptIds = useMemo(() => {
        return Array.isArray(record?.skip_employees)
            ? record.skip_employees.map(String)
            : [];
    }, [record?.skip_employees]);

    useEffect(() => {
        if (show) {
            setSelectedIds([]);
            setEmployeesPage(1);
            setEmployeesHasMore(false);
            setEmployeeSearchTerm('');
            setEmployeesList([]);
        }
    }, [show]);

    // Fetch employees from API
    const fetchEmployees = useCallback(
        async (compCompanyId, page = 1, search = '', append = false) => {
            if (!compCompanyId) return;

            if (append) {
                setLoadingMoreEmployees(true);
            } else {
                setLoadingEmployees(true);
            }

            try {
                const params = {
                    employee: 'true',
                    company_id: compCompanyId,
                    employees_page: page,
                };
                if (search.trim()) {
                    params.employee_search = search.trim();
                }

                const res = await companySalaryAppraisalSettingsApi.getUtils(params);
                const results = res?.employees?.results || [];
                const nextUrl = res?.employees?.next;

                setEmployeesList((prev) => {
                    const existingMap = new Map(prev.map((e) => [String(e.employee_id), e]));
                    if (append) {
                        results.forEach((e) => {
                            if (!existingMap.has(String(e.employee_id))) {
                                existingMap.set(String(e.employee_id), e);
                            }
                        });
                        return Array.from(existingMap.values());
                    }

                    // Preserve any currently selected employee items
                    const selectedSet = new Set((selectedIds || []).map(String));
                    const preservedSelected = prev.filter((e) => selectedSet.has(String(e.employee_id)));

                    const resultMap = new Map(results.map((e) => [String(e.employee_id), e]));
                    preservedSelected.forEach((e) => {
                        if (!resultMap.has(String(e.employee_id))) {
                            resultMap.set(String(e.employee_id), e);
                        }
                    });
                    return Array.from(resultMap.values());
                });

                setEmployeesHasMore(Boolean(nextUrl));
                setEmployeesPage(page);
            } catch (err) {
                showToast(err.message || 'Failed to load company employees', 'warning');
            } finally {
                setLoadingEmployees(false);
                setLoadingMoreEmployees(false);
            }
        },
        []
    );

    useEffect(() => {
        if (show && companyId) {
            fetchEmployees(companyId, 1, '');
        }
    }, [show, companyId, fetchEmployees]);

    // Debounced search
    const handleEmployeeSearch = (searchTerm) => {
        setEmployeeSearchTerm(searchTerm);
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

        searchDebounceRef.current = setTimeout(() => {
            if (companyId) {
                fetchEmployees(companyId, 1, searchTerm, false);
            }
        }, 400);
    };

    const handleLoadMoreEmployees = () => {
        if (!loadingMoreEmployees && employeesHasMore && companyId) {
            fetchEmployees(companyId, employeesPage + 1, employeeSearchTerm, true);
        }
    };

    // Format employee items - mark already exempt ones with pill and exclude from selectable if already exempt
    const employeeCheckboxItems = useMemo(() => {
        return employeesList.map((emp) => {
            const empId = String(emp.employee_id);
            const isAlreadyExempt = alreadyExemptIds.includes(empId);
            return {
                id: empId,
                name: formatEmployeeFullName(emp),
                pills: isAlreadyExempt
                    ? [{ text: 'Already Exempt', variant: 'warning' }]
                    : undefined,
            };
        });
    }, [employeesList, alreadyExemptIds]);

    const handleToggleEmployee = (id) => {
        const idStr = String(id);
        setSelectedIds((prev) =>
            prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr]
        );
    };

    const handleSelectAllEmployees = (ids, isSelectAll) => {
        // Only select those not already exempt
        const availableIds = ids.map(String).filter((id) => !alreadyExemptIds.includes(id));
        setSelectedIds((prev) =>
            isSelectAll
                ? Array.from(new Set([...prev, ...availableIds]))
                : prev.filter((x) => !ids.map(String).includes(x))
        );
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (selectedIds.length === 0) return;

        // Merge newly selected IDs with already exempt IDs
        const updatedSkipEmployees = Array.from(new Set([...alreadyExemptIds, ...selectedIds]));

        onSubmit(record?.id, {
            policy: String(parseFloat(record?.policy || 0).toFixed(2)),
            date: Number(record?.date || 1),
            month: Number(record?.month || 7),
            skip_employees: updatedSkipEmployees,
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Add Exempt Employees"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={`Add ${selectedIds.length > 0 ? `(${selectedIds.length})` : ''} Exempt Employee${selectedIds.length === 1 ? '' : 's'}`}
            submitting={submitting}
            submitDisabled={submitting || selectedIds.length === 0}
        >
            <div className="mb-3 d-flex align-items-center justify-content-between p-2 px-3 border rounded bg-light-subtle">
                <div>
                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                        Company
                    </span>
                    <span className="fw-semibold text-dark fs-14">{companyName}</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <Badge bg="secondary-subtle" className="text-secondary border fs-12 fw-normal px-2 py-1">
                        {alreadyExemptIds.length} Currently Exempt
                    </Badge>
                    <Badge bg="primary-subtle" className="text-primary border fs-12 fw-normal px-2 py-1">
                        {selectedIds.length} To Add
                    </Badge>
                </div>
            </div>

            <Row className="g-3">
                <Col md={12}>
                    <p className="text-muted fs-12 mb-2">
                        Select eligible employees to add to this appraisal policy&apos;s exemption list.
                    </p>
                    <SearchableCheckboxList
                        items={employeeCheckboxItems}
                        selectedIds={selectedIds}
                        onToggle={handleToggleEmployee}
                        onSelectAll={handleSelectAllEmployees}
                        onSearchChange={handleEmployeeSearch}
                        loading={loadingEmployees}
                        hasMore={employeesHasMore}
                        onLoadMore={handleLoadMoreEmployees}
                        loadMoreLoading={loadingMoreEmployees}
                        placeholder="Search employees by ID or name..."
                        emptyText={loadingEmployees ? 'Loading employees...' : 'No employees found for this company'}
                        dropdown={false}
                        maxHeight="320px"
                        showIdBadge={true}
                    />
                </Col>
            </Row>
        </AppModal>
    );
};

export default React.memo(AddExemptEmployeesModal);
