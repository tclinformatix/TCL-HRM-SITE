'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { employeeInvestmentRequestApi } from './utils/employeeInvestmentRequestApi';
import EmployeeInvestmentRequestFilters from './components/EmployeeInvestmentRequestFilters';
import { useEmployeeInvestmentRequestTableConfig } from './hooks/useEmployeeInvestmentRequestTableConfig';
import CreateEmployeeInvestmentRequestModal from './modals/CreateEmployeeInvestmentRequestModal';

const FEATURE_NAME = 'employee-investment-request';

export default function MyInvestmentRequestsPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit',
    ]);

    // 2. Static Utilities (Investment Types, Declaration Statuses, Fiscal Years)
    const [staticUtils, setStaticUtils] = useState({
        investmentTypeOptions: [],
        statusOptions: [],
    });
    const [utilsLoading, setUtilsLoading] = useState(true);

    const fiscalYearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 7 }, (_, i) => {
            const year = String(currentYear - 3 + i);
            return { value: year, label: year };
        });
    }, []);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await employeeInvestmentRequestApi.getUtils({ static: 'true' });
                const investmentTypeOptions = Object.entries(res?.investment_type || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const statusOptions = Object.entries(res?.declaration_status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({ investmentTypeOptions, statusOptions });
            } catch (err) {
                console.error('[MyInvestmentRequestsPage] Failed to fetch static utils:', err);
            } finally {
                setUtilsLoading(false);
            }
        };
        loadStaticUtils();
    }, []);

    // 3. Dropdown Filters & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Status',
                options: staticUtils.statusOptions,
                isStatic: true,
            },
            investment_type: {
                apiKey: 'static',
                queryParamKey: 'investment_type',
                label: 'Investment Type',
                options: staticUtils.investmentTypeOptions,
                isStatic: true,
            },
            fiscal_year: {
                apiKey: 'static',
                queryParamKey: 'fiscal_year',
                label: 'Fiscal Year',
                options: fiscalYearOptions,
                isStatic: true,
            },
        }),
        [staticUtils.statusOptions, staticUtils.investmentTypeOptions, fiscalYearOptions]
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
    } = useDependencyDropdowns(employeeInvestmentRequestApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    const statusField = fields.find((f) => f.queryParamKey === 'status');
    const investmentTypeField = fields.find((f) => f.queryParamKey === 'investment_type');
    const fiscalYearField = fields.find((f) => f.queryParamKey === 'fiscal_year');

    // 4. Paginated List Fetching (Self-service module, no companyId required)
    const {
        dataList: investmentRequests,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeInvestmentRequestApi.get, {
        requireCompany: false,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading && !permissionsLoading,
        errorMessage: 'Failed to fetch investment requests.',
    });

    // 5. Record Actions (View Navigation)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Investment Request',
        basePath: '/investment-management/employee-investment-requests',
        recordLabel: (row) => row?.investment_type_display || 'Investment Request',
    });

    // 6. Table Configuration (Only View action on list page)
    const { columns, actions } = useEmployeeInvestmentRequestTableConfig({
        can,
        onView: recordActions.handleView,
    });

    // 7. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await employeeInvestmentRequestApi.create(formData);
            showToast('Investment request submitted successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/investment-management/employee-investment-requests/${res.id}`);
            } else {
                fetchList(null, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to submit investment request.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || utilsLoading}
                subName="Investment Management"
                title="My Investment Requests"
            >
                <PageTitle title="My Investment Requests" />

                <Row>
                    <Col xl={12}>
                        <EmployeeInvestmentRequestFilters
                            statusOptions={staticUtils.statusOptions}
                            investmentTypeOptions={staticUtils.investmentTypeOptions}
                            fiscalYearOptions={fiscalYearOptions}
                            status={statusField?.value || ''}
                            investmentType={investmentTypeField?.value || ''}
                            fiscalYear={fiscalYearField?.value || ''}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                        />

                        <SmartTableSection
                            title="My Investment Requests"
                            titleIcon="solar:wallet-money-broken"
                            data={investmentRequests}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No investment requests found."
                        />
                    </Col>
                </Row>

                {/* Create Investment Modal */}
                <CreateEmployeeInvestmentRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    investmentTypeOptions={staticUtils.investmentTypeOptions}
                    fiscalYearOptions={fiscalYearOptions}
                    submitting={submitting}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
