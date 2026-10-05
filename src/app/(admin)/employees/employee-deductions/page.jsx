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

// Module-Specific API, Components, Modals, and Table Config
import { employeeDeductionApi, employeeDeductionBulkApi } from './utils/employeeDeductionApi';
import EmployeeDeductionFilters from './components/EmployeeDeductionFilters';
import { useEmployeeDeductionTableConfig } from './hooks/useEmployeeDeductionTableConfig';
import CreateEmployeeDeductionModal from './modals/CreateEmployeeDeductionModal';
import BulkCreateEmployeeDeductionModal from './modals/BulkCreateEmployeeDeductionModal';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const FEATURE_NAME = 'employee-deductions';

export default function EmployeeDeductionsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
        'bulk_upload',
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
    ]);

    // The legacy umbrella `bulk_upload` action still grants every format on the
    // backend, so it unlocks every format card in the shared bulk modal too.
    const bulkCan = useMemo(() => ({
        ...can,
        bulkUploadExcel: Boolean(can.bulkUploadExcel || can.bulk_upload),
        bulkUploadCsv: Boolean(can.bulkUploadCsv || can.bulk_upload),
        bulkUploadJson: Boolean(can.bulkUploadJson || can.bulk_upload),
    }), [can]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        async () => {
            const res = await employeeDeductionApi.getUtils({ static: 'true' });
            return res?.companies || [];
        },
        { urlKey: 'company_id' }
    );

    // 3. Cascading Dropdowns & URL Synchronization (deduction_type depends on company)
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            deduction_type: {
                dependsOn: 'company',
                apiKey: 'deduction_type',
                queryParamKey: 'deduction_type_id',
                responseKey: 'deduction_type',
                label: 'Deduction Type',
                valueKey: 'id',
                labelKey: (item) => `${item.deduction_name} (${item.deduction_code})`,
            },
            is_active: {
                apiKey: 'static',
                queryParamKey: 'is_active',
                label: 'Status',
                isStatic: true,
            },
        }),
        [company]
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
    } = useDependencyDropdowns(employeeDeductionApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    const deductionTypeField = fields.find(
        (f) => f.queryParamKey === 'deduction_type_id' || f.key === 'deduction_type'
    );
    const deductionTypeOptions = deductionTypeField?.options || [];

    // 5. Paginated List Fetching
    const {
        dataList: deductions,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeDeductionApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch employee deductions.',
    });

    // 6. Modal Controllers
    const createModal = useModal();
    const bulkCreateModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [bulkSubmitting, setBulkSubmitting] = useState(false);

    // 7. Record Actions (Row History, Model History, Delete)
    const recordActions = useRecordActions({
        modelName: 'Employee Deduction',
        basePath: '/employees/employee-deductions',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: employeeDeductionApi.delete,
        historyApiFn: employeeDeductionApi.getHistory,
        modelHistoryApiFn: employeeDeductionApi.getModelHistory,
        onDeleteSuccess: () => {
            fetchList(company, pageNo, pageSize, activeFilters);
        },
        recordLabel: (row) =>
            row?.employee_full_name
                ? `${row.deduction_name || 'Deduction'} (${row.employee_full_name})`
                : row?.deduction_name || `#${row?.id}`,
    });

    // Handlers
    const handleView = useCallback(
        (row) => {
            if (!row?.id) return;
            const companyQuery = company ? `?company_id=${company}` : '';
            router.push(`/employees/employee-deductions/${row.id}${companyQuery}`);
        },
        [company, router]
    );

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await employeeDeductionApi.create(payload);
            showToast('Employee deduction created successfully.', 'success');
            createModal.hide();
            if (res?.id) {
                const companyQuery = company ? `?company_id=${company}` : '';
                router.push(`/employees/employee-deductions/${res.id}${companyQuery}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create employee deduction.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCreate = async (payload) => {
        setBulkSubmitting(true);
        try {
            const res = await employeeDeductionApi.bulkCreate(payload);
            const count = res?.created_count || payload?.deductions?.length || 0;
            showToast(`Successfully created ${count} employee deduction${count === 1 ? '' : 's'}.`, 'success');
            bulkCreateModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to bulk create employee deductions.', 'danger');
        } finally {
            setBulkSubmitting(false);
        }
    };

    const { columns, actions } = useEmployeeDeductionTableConfig({
        can,
        onView: handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Employees"
                title="Employee Deductions"
            >
                <PageTitle title="Employee Deductions" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <EmployeeDeductionFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            deductionTypeOptions={deductionTypeOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            can={bulkCan}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onBulkCreateClick={bulkCreateModal.show}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Enterprise Smart Table Section */}
                        <SmartTableSection
                            guideId="employee-deductions.list"
                            title="Employee Deductions"
                            searchPlaceholder="Search by employee ID, name..."
                            data={deductions}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            requireCompany={true}
                            onRowClick={handleView}
                        />
                    </Col>
                </Row>

                {/* Single Create Modal */}
                <CreateEmployeeDeductionModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    deductionTypeOptions={deductionTypeOptions}
                    submitting={submitting}
                />

                {/* Bulk Create Modal */}
                <BulkCreateEmployeeDeductionModal
                    show={bulkCreateModal.open}
                    onHide={bulkCreateModal.hide}
                    onSubmit={handleBulkCreate}
                    companies={companies}
                    preselectedCompany={company}
                    deductionTypeOptions={deductionTypeOptions}
                    submitting={bulkSubmitting}
                />

                {/* Bulk Upload Modal (shared bulk engine: Excel / CSV / JSON) */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={employeeDeductionBulkApi}
                    company={company}
                    can={bulkCan}
                    title="Bulk Upload Employee Deductions"
                    onCompleted={() => fetchList(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Upload History Modal */}
                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={employeeDeductionBulkApi}
                    company={company}
                    title="Employee Deduction Bulk Upload History"
                />

                {/* Shared Action Modals (History, Delete Confirm) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
