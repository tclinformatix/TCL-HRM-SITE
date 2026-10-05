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
import { employeeBenefitApi, employeeBenefitBulkApi } from './utils/employeeBenefitApi';
import EmployeeBenefitFilters from './components/EmployeeBenefitFilters';
import { useEmployeeBenefitTableConfig } from './hooks/useEmployeeBenefitTableConfig';
import CreateEmployeeBenefitModal from './modals/CreateEmployeeBenefitModal';
import BulkCreateEmployeeBenefitModal from './modals/BulkCreateEmployeeBenefitModal';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const FEATURE_NAME = 'employee-allowances';

export default function EmployeeBenefitsPage() {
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
            const res = await employeeBenefitApi.getUtils({ static: 'true' });
            return res?.companies || [];
        },
        { urlKey: 'company_id' }
    );

    // 3. Cascading Dropdowns & URL Synchronization (allowance_type depends on company)
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            allowance_type: {
                dependsOn: 'company',
                apiKey: 'allowance_type',
                queryParamKey: 'allowance_type_id',
                responseKey: 'allowance_type',
                label: 'Benefit Type',
                valueKey: 'id',
                labelKey: (item) => `${item.allowance_name} (${item.allowance_code})`,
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
    } = useDependencyDropdowns(employeeBenefitApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    const allowanceTypeField = fields.find(
        (f) => f.queryParamKey === 'allowance_type_id' || f.key === 'allowance_type'
    );
    const allowanceTypeOptions = allowanceTypeField?.options || [];

    // 5. Paginated List Fetching
    const {
        dataList: benefits,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeBenefitApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch employee benefits.',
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
        modelName: 'Employee Benefit',
        basePath: '/employees/employee-benefits',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        deleteApiFn: employeeBenefitApi.delete,
        historyApiFn: employeeBenefitApi.getHistory,
        modelHistoryApiFn: employeeBenefitApi.getModelHistory,
        onDeleteSuccess: () => {
            fetchList(company, pageNo, pageSize, activeFilters);
        },
        recordLabel: (row) =>
            row?.employee_full_name
                ? `${row.allowance_name || 'Benefit'} (${row.employee_full_name})`
                : row?.allowance_name || `#${row?.id}`,
    });

    // Handlers
    const handleView = useCallback(
        (row) => {
            if (!row?.id) return;
            const companyQuery = company ? `?company_id=${company}` : '';
            router.push(`/employees/employee-benefits/${row.id}${companyQuery}`);
        },
        [company, router]
    );

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await employeeBenefitApi.create(payload);
            showToast('Employee benefit created successfully.', 'success');
            createModal.hide();
            if (res?.id) {
                const companyQuery = company ? `?company_id=${company}` : '';
                router.push(`/employees/employee-benefits/${res.id}${companyQuery}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create employee benefit.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCreate = async (payload) => {
        setBulkSubmitting(true);
        try {
            const res = await employeeBenefitApi.bulkCreate(payload);
            const count = res?.created_count || payload?.allowances?.length || 0;
            showToast(`Successfully created ${count} employee benefit${count === 1 ? '' : 's'}.`, 'success');
            bulkCreateModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to bulk create employee benefits.', 'danger');
        } finally {
            setBulkSubmitting(false);
        }
    };

    const { columns, actions } = useEmployeeBenefitTableConfig({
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
                title="Employee Benefits"
            >
                <PageTitle title="Employee Benefits" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <EmployeeBenefitFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            allowanceTypeOptions={allowanceTypeOptions}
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
                            guideId="employee-allowances.list"
                            title="Employee Benefits"
                            searchPlaceholder="Search by employee name, id..."
                            data={benefits}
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
                <CreateEmployeeBenefitModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    allowanceTypeOptions={allowanceTypeOptions}
                    submitting={submitting}
                />

                {/* Bulk Create Modal */}
                <BulkCreateEmployeeBenefitModal
                    show={bulkCreateModal.open}
                    onHide={bulkCreateModal.hide}
                    onSubmit={handleBulkCreate}
                    companies={companies}
                    preselectedCompany={company}
                    allowanceTypeOptions={allowanceTypeOptions}
                    submitting={bulkSubmitting}
                />

                {/* Bulk Upload Modal (shared bulk engine: Excel / CSV / JSON) */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={employeeBenefitBulkApi}
                    company={company}
                    can={bulkCan}
                    title="Bulk Upload Employee Benefits"
                    onCompleted={() => fetchList(company, pageNo, pageSize, activeFilters)}
                />

                {/* Bulk Upload History Modal */}
                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={employeeBenefitBulkApi}
                    company={company}
                    title="Employee Benefit Bulk Upload History"
                />

                {/* Shared Action Modals (History, Delete Confirm) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
