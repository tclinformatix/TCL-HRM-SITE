'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { employeeIdSettingsApi, ID_FORMAT_CHOICES } from './utils/employeeIdSettingsApi';
import EmployeeIdSettingsFilters from './components/EmployeeIdSettingsFilters';
import { useEmployeeIdSettingsTableConfig } from './hooks/useEmployeeIdSettingsTableConfig';
import CreateEmployeeIdSettingsModal from './modals/CreateEmployeeIdSettingsModal';
import EditEmployeeIdSettingsModal from './modals/EditEmployeeIdSettingsModal';
import PreviewEmployeeIdModal from './modals/PreviewEmployeeIdModal';
import GenerateEmployeeIdModal from './modals/GenerateEmployeeIdModal';
import AnalyzeEmployeeIdModal from './modals/AnalyzeEmployeeIdModal';

const FEATURE_NAME = 'employee-id-settings';

export default function EmployeeIdSettingsManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'preview', 'generate', 'analysis', 'audit-view', 'audit-view-model'
    ]);

    // 2. Global Company Filter
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        employeeIdSettingsApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. Static Utils Metadata (Format choices, etc.)
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [formatChoices, setFormatChoices] = useState(ID_FORMAT_CHOICES);

    const loadUtils = useCallback(async () => {
        setUtilsLoading(true);
        try {
            const staticRes = await employeeIdSettingsApi.getUtils({ static: 'true' }).catch(() => ({}));
            if (staticRes?.id_format && Array.isArray(staticRes.id_format)) {
                setFormatChoices(staticRes.id_format.map(([val, lbl]) => ({ value: val, label: lbl })));
            }
        } catch (err) {
            console.error('[EmployeeIdSettingsPage] Failed to fetch utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUtils();
    }, [loadUtils]);

    // 4. URL Search, Filters & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';
    const urlIdFormat = searchParams.get('id_format') || '';
    const urlIsActive = searchParams.get('is_active') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlIdFormat) filters.id_format = urlIdFormat;
        if (urlIsActive !== '') filters.is_active = urlIsActive;
        return filters;
    }, [urlSearch, urlIdFormat, urlIsActive]);

    // 5. Paginated List Fetching
    const {
        dataList: settingsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchSettings,
    } = useFetchList(employeeIdSettingsApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch employee ID creation settings.',
    });

    // 6. Modals State Setup
    const createModal = useModal();
    const editModal = useModal();
    const previewModal = useModal();
    const generateModal = useModal();
    const analyzeModal = useModal();

    const [activeRecord, setActiveRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateSettings = async (payload) => {
        setSubmitting(true);
        try {
            const res = await employeeIdSettingsApi.create(payload);
            showToast('Employee ID settings created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/employee-id-settings/${res.id}`);
            } else {
                fetchSettings(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create employee ID settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateSettings = async (id, payload) => {
        setSubmitting(true);
        try {
            await employeeIdSettingsApi.update(id, payload);
            showToast('Employee ID settings updated successfully.', 'success');
            editModal.hide();
            fetchSettings(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update employee ID settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Action Handlers for Modals
    const handleOpenPreview = (row) => {
        setActiveRecord(row);
        previewModal.show();
    };

    const handleOpenGenerate = (row) => {
        setActiveRecord(row);
        generateModal.show();
    };

    const handleOpenAnalyze = (row) => {
        setActiveRecord(row);
        analyzeModal.show();
    };

    // 8. Record Actions Orchestration (View, Audit History, Delete Confirmation, Model History)
    const recordActions = useRecordActions({
        modelName: 'Employee ID Settings',
        basePath: '/business-company/employee-id-settings',
        selectedCompany: company,
        deleteApiFn: employeeIdSettingsApi.delete,
        historyApiFn: employeeIdSettingsApi.getHistory,
        modelHistoryApiFn: employeeIdSettingsApi.getModelHistory,
        recordLabel: (row) => row?.company_name || 'Employee ID Settings',
        onDeleteSuccess: () => {
            fetchSettings(company, pageNo, pageSize, activeFilters);
        },
    });

    // 9. Table Configuration with column renders & action handlers
    const { columns, actions } = useEmployeeIdSettingsTableConfig({
        can,
        onView: recordActions.handleView,
        onPreview: handleOpenPreview,
        onGenerate: handleOpenGenerate,
        onAnalyze: handleOpenAnalyze,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ id_format: undefined, is_active: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading || utilsLoading}
                subName="Business & Company"
                title="Employee ID Settings Management"
            >
                <PageTitle title="Employee ID Settings Management" />

                <Row>
                    <Col xl={12}>
                        <EmployeeIdSettingsFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            formatOptions={formatChoices}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading || initLoading}
                        />

                        <SmartTableSection
                            guideId="employee-id-settings.list"
                            title="Employee ID Formats & Sequence Rules"
                            titleIcon="solar:user-id-bold-duotone"
                            data={settingsList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by company name, format template, prefix, separator..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No employee ID settings found for this company."
                        />
                    </Col>
                </Row>

                {/* Modals */}
                <CreateEmployeeIdSettingsModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateSettings}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <EditEmployeeIdSettingsModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateSettings}
                    record={activeRecord}
                    submitting={submitting}
                />

                <PreviewEmployeeIdModal
                    show={previewModal.open}
                    onHide={previewModal.hide}
                    setting={activeRecord}
                />

                <GenerateEmployeeIdModal
                    show={generateModal.open}
                    onHide={generateModal.hide}
                    setting={activeRecord}
                    onGenerated={() => fetchSettings(company, pageNo, pageSize, activeFilters)}
                />

                <AnalyzeEmployeeIdModal
                    show={analyzeModal.open}
                    onHide={analyzeModal.hide}
                    setting={activeRecord}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}