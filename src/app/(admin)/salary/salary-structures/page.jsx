'use client';

import { useCallback, useMemo, useState, useEffect } from 'react';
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
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { salaryStructureApi } from './utils/salaryStructureApi';
import SalaryStructureFilters from './components/SalaryStructureFilters';
import SalaryStructureSummaryCards from './components/SalaryStructureSummaryCards';
import { useSalaryStructureTableConfig } from './hooks/useSalaryStructureTableConfig';
import CreateSalaryStructureModal from './modals/CreateSalaryStructureModal';
import CloneSalaryStructureModal from './modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from './modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from './modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from './modals/CompareSalaryStructuresModal';

const FEATURE_NAME = 'salary-structures';

export default function SalaryStructuresPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Global Company Filter Context and Static Utils Data
    const [staticSalaryTypeOptions, setStaticSalaryTypeOptions] = useState([]);
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await salaryStructureApi.getUtils({ static: 'true' });
        if (res?.salary_type && typeof res.salary_type === 'object') {
            const types = Object.entries(res.salary_type).map(([key, label]) => ({
                value: String(key),
                label: String(label),
            }));
            setStaticSalaryTypeOptions(types);
        }
        return res?.companies || [];
    });

    // 3. Dropdown Config for Dependencies, Status, and URL Sync
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            salary_grade_id: {
                dependsOn: 'company',
                apiKey: 'salary_grade',
                queryParamKey: 'salary_grade_id',
                responseKey: 'salary_grade',
                valueKey: 'id',
                labelKey: (item) =>
                    item.grade_code ? `${item.grade_name} (${item.grade_code})` : item.grade_name,
                label: 'Salary Grade',
            },
            salary_type: {
                queryParamKey: 'salary_type',
                label: 'Salary Type',
                options: staticSalaryTypeOptions.length > 0 ? staticSalaryTypeOptions : [
                    { value: 'BASE_SALARY', label: 'Base Salary' },
                    { value: 'HOURLY_RATE', label: 'Hourly Rate' },
                ],
                isStatic: true,
            },
            is_active: {
                queryParamKey: 'is_active',
                label: 'Status',
                options: [
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                ],
                isStatic: true,
            },
        }),
        [company, staticSalaryTypeOptions]
    );

    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        handlePageChange,
        handlePageSizeChange,
    } = useDependencyDropdowns(salaryStructureApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Filter Removal Callback
    const handleRemoveFilter = useCallback(
        (filterKey) => {
            handleFilterChange(filterKey, '');
        },
        [handleFilterChange]
    );

    // 5. Paginated List Fetching (No search parameter per specifications)
    const {
        dataList: salaryStructures,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(salaryStructureApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch salary structures.',
    });

    // 6. Record Actions (View Details, Model History, Record History)
    const createModal = useModal();
    const cloneModal = useModal();
    const breakdownModal = useModal();
    const validateModal = useModal();
    const compareModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [selectedStructureToClone, setSelectedStructureToClone] = useState(null);
    const [selectedStructureForBreakdown, setSelectedStructureForBreakdown] = useState(null);
    const [selectedStructureForValidation, setSelectedStructureForValidation] = useState(null);
    const [initialCompareIds, setInitialCompareIds] = useState([]);
    const [showSummary, setShowSummary] = useState(false);
    const [summaryData, setSummaryData] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);

    const reloadSummary = useCallback(() => {
        if (!company) return;
        setSummaryLoading(true);
        salaryStructureApi
            .getSummary({ company_id: company, include_inactive: 'true' })
            .then((res) => {
                setSummaryData(res);
            })
            .catch((err) => {
                console.error('Failed to prefetch salary structures summary:', err);
            })
            .finally(() => {
                setSummaryLoading(false);
            });
    }, [company]);

    // Eagerly prefetch analytics summary data in background whenever company changes
    useEffect(() => {
        if (!company) {
            setSummaryData(null);
            return;
        }

        let isMounted = true;
        setSummaryLoading(true);

        salaryStructureApi
            .getSummary({ company_id: company, include_inactive: 'true' })
            .then((res) => {
                if (isMounted) {
                    setSummaryData(res);
                }
            })
            .catch((err) => {
                console.error('Failed to prefetch salary structures summary:', err);
            })
            .finally(() => {
                if (isMounted) {
                    setSummaryLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [company]);

    const recordActions = useRecordActions({
        modelName: 'Salary Structure',
        basePath: '/salary/salary-structures',
        selectedCompany: company,
        deleteApiFn: salaryStructureApi.delete,
        historyApiFn: salaryStructureApi.getHistory,
        modelHistoryApiFn: salaryStructureApi.getModelHistory,
        recordLabel: (row) => row?.structure_name || `Salary Structure #${row?.id}`,
        onDeleteSuccess: () => {
            fetchList(company, pageNo, pageSize, activeFilters);
            reloadSummary();
        },
    });

    const handleCloneClick = (row) => {
        setSelectedStructureToClone(row);
        cloneModal.show();
    };

    const handleBreakdownClick = (row) => {
        setSelectedStructureForBreakdown(row);
        breakdownModal.show();
    };

    const handleValidateClick = (row) => {
        setSelectedStructureForValidation(row);
        validateModal.show();
    };

    const handleCompareClick = (row = null) => {
        if (row?.id) {
            // Find another structure in list to pair up as initial 2
            const other = (salaryStructures || []).find((s) => s.id !== row.id);
            setInitialCompareIds(other ? [row.id, other.id] : [row.id]);
        } else {
            setInitialCompareIds((salaryStructures || []).slice(0, 2).map((s) => s.id));
        }
        compareModal.show();
    };

    // 7. Table Configuration (View Details, Breakdown, Validate, Compare, Clone, Record History)
    const { columns, actions } = useSalaryStructureTableConfig({
        can,
        onView: (row) => router.push(`/salary/salary-structures/${row.id}`),
        onBreakdown: handleBreakdownClick,
        onValidate: handleValidateClick,
        onCompare: handleCompareClick,
        onClone: handleCloneClick,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await salaryStructureApi.create(formData);
            showToast('Salary structure created successfully.', 'success');
            createModal.hide();
            reloadSummary();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-structures/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 9. Clone Handler
    const handleConfirmClone = async (struct, clonePayload) => {
        setSubmitting(true);
        try {
            const res = await salaryStructureApi.clone(struct.id, clonePayload);
            showToast(`Salary structure cloned successfully.`, 'success');
            cloneModal.hide();
            setSelectedStructureToClone(null);
            reloadSummary();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-structures/${newId}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to clone salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Salary"
                title="Salary Structures"
            >
                <PageTitle title="Salary Structures" />

                <Row>
                    <Col xl={12}>
                        {/* High-density Filter Bar */}
                        <SalaryStructureFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            onRemoveFilter={handleRemoveFilter}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onCompareClick={() => handleCompareClick(null)}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            showSummary={showSummary}
                            onToggleSummary={() => setShowSummary((prev) => !prev)}
                        />

                        {/* Financial Analytics & Summary Statistics Cards */}
                        <SmoothCollapse in={showSummary && Boolean(company)}>
                            <div className="pt-2">
                                <SalaryStructureSummaryCards
                                    companyId={company}
                                    summaryData={summaryData}
                                    loading={summaryLoading}
                                />
                            </div>
                        </SmoothCollapse>

                        {/* Paginated Data Grid with Row Click Navigation (No search box per specifications) */}
                        <SmartTableSection
                            data={salaryStructures}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={(row) => router.push(`/salary/salary-structures/${row.id}`)}
                            title="Salary Structures"
                            titleIcon="solar:bill-list-broken"
                        />
                    </Col>
                </Row>

                {/* Create Modal Dialog */}
                <CreateSalaryStructureModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Clone Modal Dialog */}
                <CloneSalaryStructureModal
                    show={cloneModal.open}
                    onHide={() => {
                        cloneModal.hide();
                        setSelectedStructureToClone(null);
                    }}
                    onConfirm={handleConfirmClone}
                    record={selectedStructureToClone}
                    submitting={submitting}
                />

                {/* Salary Breakdown & Simulation Modal Dialog */}
                <SalaryBreakdownModal
                    show={breakdownModal.open}
                    onHide={() => {
                        breakdownModal.hide();
                        setSelectedStructureForBreakdown(null);
                    }}
                    structureId={selectedStructureForBreakdown?.id}
                    initialStructure={selectedStructureForBreakdown}
                />

                {/* Salary Structure Validation Modal Dialog */}
                <ValidateSalaryStructureModal
                    show={validateModal.open}
                    onHide={() => {
                        validateModal.hide();
                        setSelectedStructureForValidation(null);
                    }}
                    structureId={selectedStructureForValidation?.id}
                    structureName={selectedStructureForValidation?.structure_name}
                />

                {/* Salary Structures Comparison Modal Dialog */}
                <CompareSalaryStructuresModal
                    show={compareModal.open}
                    onHide={() => {
                        compareModal.hide();
                        setInitialCompareIds([]);
                    }}
                    availableStructures={salaryStructures || []}
                    initialSelectedIds={initialCompareIds}
                />

                {/* Global Delete Confirm & History Modals */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}