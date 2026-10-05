'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { guideAnchor } from '@/guidance/anchor';

import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import CardTabs from '@/components/ui/CardTabs';
import SmartTableSection from '@/components/table/SmartTableSection';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { useModal } from '@/hooks/useModalView';

import { hierarchyApi } from './utils/hierarchyApi';
import { useHierarchyTableConfig } from './hooks/useHierarchyTableConfig';
import { useHierarchyGraph } from './hooks/useHierarchyGraph';
import HierarchyFilters from './components/HierarchyFilters';
import HierarchyGraphPanel from './components/HierarchyGraphPanel';
import HierarchyAnalyticsCards from './components/HierarchyAnalyticsCards';
import HierarchyIntegrityPanel from './components/HierarchyIntegrityPanel';
import HierarchyLineModal from './modals/HierarchyLineModal';
import BulkAssignManagerModal from './modals/BulkAssignManagerModal';
import ReassignManagerModal from './modals/ReassignManagerModal';
import EmployeeGraphModal from './modals/EmployeeGraphModal';

const FEATURE_NAME = 'employee-hierarchy';

const EmployeeHierarchyPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();

    const activeTab = searchParams.get('tab') || 'graph';
    const [focusEmployeeId, setFocusEmployeeId] = useState(searchParams.get('employee') || '');
    const [direction, setDirection] = useState('both');
    const [depth, setDepth] = useState('');
    const [includeInactive, setIncludeInactive] = useState(false);

    const [editingRecord, setEditingRecord] = useState(null);
    const [graphModalEmployee, setGraphModalEmployee] = useState(null);
    const [presetReassignManager, setPresetReassignManager] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState(null);

    const [analytics, setAnalytics] = useState(null);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [integrity, setIntegrity] = useState(null);
    const [integrityLoading, setIntegrityLoading] = useState(false);
    // Per-section page numbers. Each integrity section pages independently --
    // the panel is an accordion, and paging the 300-row unassigned list must not
    // reset another section the reader also has open.
    const [issuePages, setIssuePages] = useState({});
    const [issuePageSize, setIssuePageSize] = useState(10);
    const [issueSectionLoading, setIssueSectionLoading] = useState(null);

    const lineModal = useModal();
    const bulkAssignModal = useModal();
    const reassignModal = useModal();
    const graphModal = useModal();

    // ── 1. RBAC Permissions ──────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'analysis', 'audit-view', 'audit-view-model',
    ]);

    // ── 2. Cascading Dropdown Schema ─────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        location: {
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            searchParam: 'location_search',
            pageParam: 'location_page',
            label: 'Location',
            valueKey: 'id',
            labelKey: 'name',
        },
        department: {
            dependsOn: 'company',
            optionalDependsOn: ['location'],
            apiKey: 'department',
            queryParamKey: 'department_id',
            responseKey: 'departments',
            searchParam: 'department_search',
            pageParam: 'department_page',
            label: 'Department',
            valueKey: 'id',
            labelKey: 'name',
        },
        designation: {
            dependsOn: 'company',
            apiKey: 'designation',
            queryParamKey: 'designation_id',
            responseKey: 'designations',
            searchParam: 'designation_search',
            pageParam: 'designation_page',
            label: 'Designation',
            valueKey: 'id',
            labelKey: 'title',
        },
        employee: {
            dependsOn: 'company',
            optionalDependsOn: ['location', 'department'],
            apiKey: 'employee',
            queryParamKey: 'employee_id',
            responseKey: 'employees',
            searchParam: 'employee_search',
            pageParam: 'employee_page',
            label: 'Employee',
            valueKey: 'employee_id',
            // A composed label, not a single key: `employee_first_name` alone
            // renders every one of these people as "Md.", which is unusable in a
            // picker. Same shape as the salary-advance page's employee filter.
            labelKey: (employee) => {
                const name = [
                    employee.employee_first_name,
                    employee.employee_middle_name,
                    employee.employee_last_name,
                ].filter(Boolean).join(' ');
                const designation = employee.employee_designation__title;
                return `${name || employee.employee_id} (${employee.employee_id})`
                    + (designation ? ` — ${designation}` : '');
            },
        },
    }), []);

    // ── 3. Global Company Context ────────────────────────────────────────────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        () => hierarchyApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
        { urlKey: 'company_id' }
    );

    // ── 4. Cascading filters & URL sync ──────────────────────────────────────
    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(
        hierarchyApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            location: dropdownFields.location,
            department: dropdownFields.department,
            designation: dropdownFields.designation,
            employee: dropdownFields.employee,
        },
        { defaultPageSize: 20 }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');
    const departmentName = departmentField?.options?.find(
        (o) => String(o.value) === String(activeFilters.department_id)
    )?.label;

    // ── 5. Reporting lines list ──────────────────────────────────────────────
    const {
        dataList: hierarchies,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchHierarchies,
    } = useFetchList(hierarchyApi.get, {
        companyId: company,
        page: pageNo,
        pageSize,
        filters: {
            location_id: activeFilters.location_id || undefined,
            department_id: activeFilters.department_id || undefined,
            designation_id: activeFilters.designation_id || undefined,
            employee_id: activeFilters.employee_id || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch reporting lines.',
    });

    // ── 6. Org graph ─────────────────────────────────────────────────────────
    const {
        nodes, edges, stats,
        loading: graphLoading,
        error: graphError,
        refetch: refetchGraph,
    } = useHierarchyGraph({
        company,
        departmentId: activeFilters.department_id || '',
        locationId: activeFilters.location_id || '',
        employeeId: focusEmployeeId,
        direction,
        depth,
        includeInactive,
        enabled: !initLoading && activeTab === 'graph',
    });

    // ── 7. Analytics & integrity, loaded with their tab ──────────────────────
    const loadAnalytics = useCallback(async () => {
        if (!company || !can.analysis) return;
        setAnalyticsLoading(true);
        try {
            setAnalytics(await hierarchyApi.getAnalytics({ company_id: company }));
        } catch (e) {
            setApiError(e.message);
        } finally {
            setAnalyticsLoading(false);
        }
    }, [company, can.analysis, setApiError]);

    const loadIntegrity = useCallback(async (sectionKey = null) => {
        if (!company || !can.analysis) return;
        // A page change inside one section shows a spinner over that section
        // only; a full load replaces the whole card.
        if (sectionKey) setIssueSectionLoading(sectionKey);
        else setIntegrityLoading(true);
        try {
            setIntegrity(await hierarchyApi.getIntegrity({
                company_id: company,
                issue_page_size: issuePageSize,
                ...Object.fromEntries(
                    Object.entries(issuePages).map(([key, page]) => [`${key}_page`, page])
                ),
            }));
        } catch (e) {
            setApiError(e.message);
        } finally {
            setIssueSectionLoading(null);
            setIntegrityLoading(false);
        }
    }, [company, can.analysis, setApiError, issuePages, issuePageSize]);

    const handleSectionPageChange = useCallback((sectionKey, page) => {
        setIssuePages((previous) => ({ ...previous, [sectionKey]: page }));
        setIssueSectionLoading(sectionKey);
    }, []);

    useEffect(() => {
        if (activeTab !== 'analytics') return;
        loadAnalytics();
    }, [activeTab, loadAnalytics]);

    // Separate from the analytics effect: this one also re-runs when a section's
    // page or the page size changes, which analytics does not care about.
    useEffect(() => {
        if (activeTab !== 'analytics') return;
        loadIntegrity();
    }, [activeTab, loadIntegrity]);

    // Keep the focused employee in the URL so a focused chart is shareable.
    useEffect(() => {
        patchUrl({ employee: focusEmployeeId || undefined });
    }, [focusEmployeeId, patchUrl]);

    // ── 8. Row actions ───────────────────────────────────────────────────────
    const refreshAll = useCallback(() => {
        fetchHierarchies(company, pageNo, pageSize, activeFilters);
        refetchGraph();
        if (activeTab === 'analytics') {
            loadAnalytics();
            loadIntegrity();
        }
    }, [fetchHierarchies, company, pageNo, pageSize, activeFilters, refetchGraph, activeTab, loadAnalytics, loadIntegrity]);

    const recordActions = useRecordActions({
        modelName: 'EmployeeReportingHierarchy',
        basePath: '/employees/employee-hierarchy',
        selectedCompany: company,
        deleteApiFn: hierarchyApi.delete,
        historyApiFn: hierarchyApi.getHistory,
        modelHistoryApiFn: hierarchyApi.getHistory,
        recordLabel: (row) => (
            row?.employee_full_name
                ? `${row.employee_full_name} → ${row.manager_full_name || 'no manager'}`
                : row?.employee || 'Reporting line'
        ),
        onDeleteSuccess: refreshAll,
    });

    const handleDeactivate = useCallback(async (row) => {
        try {
            const result = await hierarchyApi.deactivate(row.id);
            toast.success(result?.success || 'Reporting line deactivated.');
            refreshAll();
        } catch (e) {
            toast.error(e.message);
        }
    }, [refreshAll]);

    const handleSubmitLine = useCallback(async (payload) => {
        setSubmitting(true);
        setModalError(null);
        try {
            if (editingRecord?.id) {
                await hierarchyApi.update(editingRecord.id, payload);
                toast.success('Reporting line updated.');
            } else {
                await hierarchyApi.create(payload);
                toast.success('Reporting line created.');
            }
            lineModal.hide();
            setEditingRecord(null);
            refreshAll();
        } catch (e) {
            setModalError(e.message);
        } finally {
            setSubmitting(false);
        }
    }, [editingRecord, lineModal, refreshAll]);

    const handleBulkAssign = useCallback(async (assignments) => {
        setSubmitting(true);
        setModalError(null);
        try {
            const result = await hierarchyApi.bulkAssign(assignments);
            toast.success(result?.success || 'Reporting lines assigned.');
            bulkAssignModal.hide();
            refreshAll();
        } catch (e) {
            setModalError(e.message);
        } finally {
            setSubmitting(false);
        }
    }, [bulkAssignModal, refreshAll]);

    const handleReassign = useCallback(async (payload) => {
        setSubmitting(true);
        setModalError(null);
        try {
            const result = await hierarchyApi.reassignManager(payload);
            toast.success(result?.success || 'Reports reassigned.');
            reassignModal.hide();
            setPresetReassignManager('');
            refreshAll();
        } catch (e) {
            setModalError(e.message);
        } finally {
            setSubmitting(false);
        }
    }, [reassignModal, refreshAll]);

    // "View" means the person, not the row. A reporting line has nothing to show
    // in a read-only detail view that the table row does not already display, so
    // it opens the employee's profile on their Reporting tab -- which is where
    // someone clicking a name in an org chart is actually trying to get to.
    const openEmployeeProfile = useCallback((employeeId) => {
        if (!employeeId) return;
        router.push(`/employees/${employeeId}?tab=reporting`);
    }, [router]);

    const { columns, actions } = useHierarchyTableConfig({
        onView: (row) => openEmployeeProfile(row?.employee),
        onEdit: (row) => { setEditingRecord(row); setModalError(null); lineModal.show(); },
        onDelete: recordActions.deleteConfirmModal.show,
        onDeactivate: handleDeactivate,
        onHistory: recordActions.recordHistoryModal.show,
        onGraph: (row) => {
            setGraphModalEmployee({ id: row.employee, name: row.employee_full_name });
            graphModal.show();
        },
    });

    const tabs = [
        { eventKey: 'graph', label: 'Org Chart', icon: 'solar:users-group-rounded-broken' },
        {
            eventKey: 'records',
            label: 'Reporting Lines',
            icon: 'solar:list-broken',
            badge: pagination?.count,
        },
        {
            eventKey: 'analytics',
            label: 'Analytics & Integrity',
            icon: 'solar:chart-square-broken',
            badge: integrity?.issue_count || undefined,
            visible: can.analysis,
        },
    ];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Employee Management"
                title="Employee Hierarchy"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            >
                <PageTitle title="Employee Hierarchy" />

                <Row>
                    <Col xl={12}>
                        <HierarchyFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            can={can}
                            onCreateClick={() => { setEditingRecord(null); setModalError(null); lineModal.show(); }}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            onBulkAssign={() => { setModalError(null); bulkAssignModal.show(); }}
                            onReassignManager={() => { setModalError(null); reassignModal.show(); }}
                            utilsLoading={initLoading}
                        />

                        <div className="my-3" {...guideAnchor('employee-hierarchy.tabs')}>
                            <CardTabs
                                tabs={tabs}
                                activeKey={activeTab}
                                onSelect={(key) => patchUrl({ tab: key === 'graph' ? undefined : key })}
                            />
                        </div>

                        {activeTab === 'graph' && (
                            <div {...guideAnchor('employee-hierarchy.graph')}>
                            <HierarchyGraphPanel
                                nodes={nodes}
                                edges={edges}
                                stats={stats}
                                loading={graphLoading}
                                error={graphError}
                                company={company}
                                departmentName={departmentName}
                                focusEmployeeId={focusEmployeeId}
                                onFocusEmployee={setFocusEmployeeId}
                                onOpenProfile={openEmployeeProfile}
                                onClearFocus={() => setFocusEmployeeId('')}
                                direction={direction}
                                onDirectionChange={setDirection}
                                depth={depth}
                                onDepthChange={setDepth}
                                includeInactive={includeInactive}
                                onIncludeInactiveChange={setIncludeInactive}
                                onRefresh={refetchGraph}
                            />
                            </div>
                        )}

                        {activeTab === 'records' && (
                            <SmartTableSection
                                guideId="employee-hierarchy.list"
                                data={hierarchies}
                                columns={columns}
                                actions={actions}
                                can={can}
                                searchPlaceholder="Search by employee or manager..."
                                pagination={pagination}
                                tableLoading={tableLoading}
                                searchText={searchText}
                                onSearchChange={setSearchText}
                                pageSize={pageSize}
                                onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                                onPageChange={(p) => patchUrl({ page: String(p) })}
                                company={company}
                                requireCompany
                                onRowClick={(row) => openEmployeeProfile(row?.employee)}
                                emptyText="No reporting lines found for this company."
                                selectCompanyText="Select a company to load reporting lines."
                                emptyAction={can.create ? {
                                    label: 'Add Reporting Line',
                                    icon: 'solar:add-circle-broken',
                                    onClick: () => { setEditingRecord(null); lineModal.show(); },
                                } : null}
                            />
                        )}

                        {activeTab === 'analytics' && (
                            <>
                                <div {...guideAnchor('employee-hierarchy.analytics')}>
                                    <HierarchyAnalyticsCards analytics={analytics} loading={analyticsLoading} />
                                </div>
                                <div className="mt-4" {...guideAnchor('employee-hierarchy.integrity')}>
                                    <HierarchyIntegrityPanel
                                        integrity={integrity}
                                        loading={integrityLoading}
                                        sectionLoading={issueSectionLoading}
                                        onRefresh={() => loadIntegrity()}
                                        canUpdate={can.update}
                                        pages={issuePages}
                                        onSectionPageChange={handleSectionPageChange}
                                        issuePageSize={issuePageSize}
                                        onIssuePageSizeChange={(size) => {
                                            setIssuePageSize(size);
                                            setIssuePages({});
                                        }}
                                        onFixManager={(managerId) => {
                                            setPresetReassignManager(managerId);
                                            setModalError(null);
                                            reassignModal.show();
                                        }}
                                    />
                                </div>
                            </>
                        )}
                    </Col>
                </Row>

                <ModuleActionModals recordActions={recordActions} />

                <HierarchyLineModal
                    show={lineModal.open}
                    onHide={() => { lineModal.hide(); setEditingRecord(null); }}
                    onSubmit={handleSubmitLine}
                    record={editingRecord}
                    submitting={submitting}
                    apiError={modalError}
                    employeeField={employeeField}
                    managerField={employeeField}
                />

                <BulkAssignManagerModal
                    show={bulkAssignModal.open}
                    onHide={bulkAssignModal.hide}
                    onSubmit={handleBulkAssign}
                    submitting={submitting}
                    apiError={modalError}
                    employeeField={employeeField}
                    managerField={employeeField}
                />

                <ReassignManagerModal
                    show={reassignModal.open}
                    onHide={() => { reassignModal.hide(); setPresetReassignManager(''); }}
                    onSubmit={handleReassign}
                    submitting={submitting}
                    apiError={modalError}
                    presetFromManagerId={presetReassignManager}
                    managerField={employeeField}
                />

                <EmployeeGraphModal
                    show={graphModal.open}
                    onHide={graphModal.hide}
                    company={company}
                    employeeId={graphModalEmployee?.id}
                    employeeName={graphModalEmployee?.name}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeHierarchyPage;
