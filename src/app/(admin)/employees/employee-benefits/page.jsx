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
import { employeeBenefitApi } from './utils/employeeBenefitApi';
import EmployeeBenefitFilters from './components/EmployeeBenefitFilters';
import { useEmployeeBenefitTableConfig } from './hooks/useEmployeeBenefitTableConfig';
import CreateEmployeeBenefitModal from './modals/CreateEmployeeBenefitModal';
import BulkCreateEmployeeBenefitModal from './modals/BulkCreateEmployeeBenefitModal';
import BulkUploadModal from '@/components/ui/BulkUploadModal';

const FEATURE_NAME = 'employee-allowances';

const parseErrorMessage = (err) => {
    if (!err) return '';
    try {
        const parsed = JSON.parse(err.message || err);
        if (typeof parsed === 'string') return parsed;
        if (typeof parsed === 'object') {
            const first = parsed.error || parsed.detail || parsed.message || Object.values(parsed)[0];
            return Array.isArray(first) ? first[0] : String(first);
        }
    } catch {
        // Not JSON
    }
    return err.message || String(err);
};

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
        'bulk-upload',
    ]);

    const canBulkUpload = Boolean(can?.bulk_upload || can?.bulkUpload);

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
    const [submitting, setSubmitting] = useState(false);
    const [bulkSubmitting, setBulkSubmitting] = useState(false);
    const [bulkUploading, setBulkUploading] = useState(false);
    const [bulkDownloading, setBulkDownloading] = useState(false);
    const [bulkUploadError, setBulkUploadError] = useState('');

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

    const handleOpenBulkUpload = () => {
        if (!canBulkUpload) {
            showToast('You do not have permission to bulk upload employee benefits.', 'danger');
            return;
        }
        setBulkUploadError('');
        bulkUploadModal.show();
    };

    const handleDownloadTemplate = async () => {
        if (!canBulkUpload) {
            showToast('You do not have permission to download the upload template.', 'danger');
            return;
        }
        try {
            setBulkDownloading(true);
            setBulkUploadError('');
            await employeeBenefitApi.downloadTemplate(company);
            showToast('Template downloaded successfully.', 'success');
        } catch (err) {
            const errMsg = parseErrorMessage(err) || 'Failed to download template.';
            setBulkUploadError(errMsg);
            showToast(errMsg, 'danger');
        } finally {
            setBulkDownloading(false);
        }
    };

    const handleBulkUpload = async (file) => {
        if (!canBulkUpload) {
            showToast('You do not have permission to perform bulk upload.', 'danger');
            return;
        }
        if (!company) {
            showToast('Please select a company before uploading.', 'warning');
            return;
        }
        try {
            setBulkUploading(true);
            setBulkUploadError('');
            const res = await employeeBenefitApi.bulkCreateFromExcel(company, file);

            if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
                window.__pendingInterceptorToasts.forEach((t) => t.cancel());
                window.__pendingInterceptorToasts = [];
            }

            const message = res?.message || 'Bulk upload completed successfully.';
            showToast(message, 'success');
            bulkUploadModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            const errMsg = parseErrorMessage(err) || 'Failed to upload file.';
            setBulkUploadError(errMsg);
            showToast(errMsg, 'danger');
        } finally {
            setBulkUploading(false);
        }
    };

    const { columns, actions } = useEmployeeBenefitTableConfig({
        can,
        onView: handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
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
                            canBulkUpload={canBulkUpload}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onBulkCreateClick={bulkCreateModal.show}
                            onBulkUploadClick={handleOpenBulkUpload}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Enterprise Smart Table Section */}
                        <SmartTableSection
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

                {/* Bulk Upload Excel Modal */}
                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    onDownloadTemplate={handleDownloadTemplate}
                    onUpload={handleBulkUpload}
                    submitting={bulkUploading}
                    downloading={bulkDownloading}
                    error={bulkUploadError}
                    title="Bulk Upload Employee Benefits"
                    step1Description="Download the Excel template with employee and allowance data structure, fill in the details, and upload it here."
                    step2Description="Select the completed Excel file (.xlsx, .xls) to upload and import employee benefits."
                />

                {/* Shared Action Modals (History, Delete Confirm) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
