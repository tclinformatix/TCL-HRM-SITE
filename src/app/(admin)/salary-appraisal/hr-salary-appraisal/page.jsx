'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

import { hrSalaryAppraisalApi } from './utils/hrSalaryAppraisalApi';
import HrSalaryAppraisalFilters from './components/HrSalaryAppraisalFilters';
import { useHrSalaryAppraisalTableConfig } from './hooks/useHrSalaryAppraisalTableConfig';
import CreateSalaryAppraisalModal from './modals/CreateSalaryAppraisalModal';
import {
    EMPLOYEE_DROPDOWN_CONFIG,
    APPRAISAL_TYPE_DROPDOWN_CONFIG,
    APPROVAL_STATUS_DROPDOWN_CONFIG,
} from './utils/dropdownConfigs';

const FEATURE_NAME = 'hr-salary-appraisal';

export default function HrSalaryAppraisalPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
        'export',
        'excel_export',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await hrSalaryAppraisalApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Appraisal types & Approval status)
    const [staticUtils, setStaticUtils] = useState({
        appraisalTypeOptions: [],
        approvalStatusOptions: [],
        rawAppraisalTypes: {},
    });

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await hrSalaryAppraisalApi.getUtils({ static: 'true' });
                const formatAppraisalType = (val, lbl) => {
                    const text = String(lbl || val || '').toLowerCase();
                    return text.charAt(0).toUpperCase() + text.slice(1);
                };
                const appraisalTypeOptions = Object.entries(res?.appraisal_types || {}).map(([val, lbl]) => ({
                    value: val,
                    label: formatAppraisalType(val, lbl),
                }));
                const approvalStatusOptions = Object.entries(res?.approval_status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({
                    appraisalTypeOptions,
                    approvalStatusOptions,
                    rawAppraisalTypes: res?.appraisal_types || {},
                });
            } catch (err) {
                console.error('[HrSalaryAppraisalPage] Failed to fetch static utils:', err);
            }
        };
        loadStaticUtils();
    }, []);

    // 4. Cascading Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            employee: {
                ...EMPLOYEE_DROPDOWN_CONFIG,
                dependsOn: 'company',
            },
            appraisal_type: {
                ...APPRAISAL_TYPE_DROPDOWN_CONFIG,
                options: staticUtils.appraisalTypeOptions,
            },
            approval_status: {
                ...APPROVAL_STATUS_DROPDOWN_CONFIG,
                options: staticUtils.approvalStatusOptions,
            },
        }),
        [company, staticUtils.appraisalTypeOptions, staticUtils.approvalStatusOptions]
    );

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
    } = useDependencyDropdowns(hrSalaryAppraisalApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(hrSalaryAppraisalApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !companyLoading && Boolean(company),
    });

    // 6. Record Actions Orchestration
    const createModal = useModal();
    const recordActions = useRecordActions({
        modelName: 'Employee Salary Appraisal',
        basePath: '/salary-appraisal/hr-salary-appraisal',
        selectedCompany: company,
        historyApiFn: hrSalaryAppraisalApi.getHistory,
        modelHistoryApiFn: hrSalaryAppraisalApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name ||
            row?.employee_details?.employee_id ||
            'Appraisal Record',
    });

    const handleViewRecord = useCallback(
        (row) => {
            if (!row?.id) return;
            router.push(`/salary-appraisal/hr-salary-appraisal/${row.id}`);
        },
        [router]
    );

    // Note: List page only exposes View and History actions
    const { columns, actions } = useHrSalaryAppraisalTableConfig({
        can,
        onView: handleViewRecord,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 7. Creation Flow
    const [submittingCreate, setSubmittingCreate] = useState(false);

    const handleCreate = async (payload) => {
        setSubmittingCreate(true);
        try {
            const res = await hrSalaryAppraisalApi.create(payload);
            showToast('Employee salary appraisal record created successfully.', 'success');
            createModal.hide();
            if (res?.id) {
                router.push(`/salary-appraisal/hr-salary-appraisal/${res.id}`);
            } else {
                fetchList();
            }
        } catch (err) {
            console.error('Failed to create salary appraisal:', err);
            showToast(err.message || 'Failed to create salary appraisal record', 'danger');
        } finally {
            setSubmittingCreate(false);
        }
    };

    // 8. Export Flow (List Page only)
    const [exportFormat, setExportFormat] = useState(null);

    const handleExport = async (format) => {
        if (!company) {
            showToast('Please select a company to export reports.', 'warning');
            return;
        }
        setExportFormat(format);
        try {
            const params = {
                company_id: company,
                ...(activeFilters || {}),
                search: searchText || '',
            };
            if (format === 'pdf') {
                await hrSalaryAppraisalApi.exportPdf(params);
            } else {
                await hrSalaryAppraisalApi.exportExcel(params);
            }
            showToast(`Exported ${format.toUpperCase()} report successfully.`, 'success');
        } catch (err) {
            console.error('Failed to export report:', err);
            showToast(err.message || `Failed to export ${format.toUpperCase()} report`, 'danger');
        } finally {
            setExportFormat(null);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Salary Appraisal"
                title="Employee Salary Appraisal Management"
            >
                <PageTitle title="Employee Salary Appraisal Management" />

                <Row>
                    <Col xl={12}>
                        <HrSalaryAppraisalFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            appraisalTypeOptions={staticUtils.appraisalTypeOptions}
                            approvalStatusOptions={staticUtils.approvalStatusOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            canExport={can.export}
                            canExcelExport={can.excelExport || can.excel_export}
                            exportFormat={exportFormat}
                            onExport={handleExport}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Salary Appraisal Records"
                            titleIcon="solar:hand-money-broken"
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by name or employee id..."
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={handleViewRecord}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No salary appraisal records found."
                        />
                    </Col>
                </Row>

                {/* Create Salary Appraisal Modal */}
                <CreateSalaryAppraisalModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    appraisalTypes={staticUtils.rawAppraisalTypes}
                    submitting={submittingCreate}
                />

                {/* Global Action Modals (Record History & Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
