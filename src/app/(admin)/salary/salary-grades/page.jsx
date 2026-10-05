'use client';

import { useCallback, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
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
import { salaryGradeApi } from './utils/salaryGradeApi';
import SalaryGradeFilters from './components/SalaryGradeFilters';
import { useSalaryGradeTableConfig } from './hooks/useSalaryGradeTableConfig';
import CreateSalaryGradeModal from './modals/CreateSalaryGradeModal';
import EditSalaryGradeModal from './modals/EditSalaryGradeModal';
import CloneSalaryGradeModal from './modals/CloneSalaryGradeModal';
import SalaryGradeDetailsModal from './modals/SalaryGradeDetailsModal';

const FEATURE_NAME = 'salary-grade';

export default function SalaryGradesPage() {
    const searchParams = useSearchParams();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await salaryGradeApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Status and Cascading Dropdowns Config
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            is_active: {
                apiKey: 'static',
                queryParamKey: 'is_active',
                label: 'Status',
                options: [
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                ],
                isStatic: true,
            },
        }),
        [company]
    );

    const {
        appliedFilters: baseAppliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters: baseActiveFilters,
        patchUrl,
    } = useDependencyDropdowns(salaryGradeApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Min/Max Salary Filters from URL search params
    const minSalary = searchParams.get('min_salary') || '';
    const maxSalary = searchParams.get('max_salary') || '';

    const handleMinSalaryChange = useCallback(
        (val) => {
            patchUrl({ min_salary: val || null, page: '1' });
        },
        [patchUrl]
    );

    const handleMaxSalaryChange = useCallback(
        (val) => {
            patchUrl({ max_salary: val || null, page: '1' });
        },
        [patchUrl]
    );

    // Merge active filters with min_salary & max_salary
    const activeFilters = useMemo(() => {
        const filters = { ...baseActiveFilters };
        if (minSalary) filters.min_salary = minSalary;
        if (maxSalary) filters.max_salary = maxSalary;
        return filters;
    }, [baseActiveFilters, minSalary, maxSalary]);

    // Combine applied filters for display and removal tags in FilterContainer
    const appliedFilters = useMemo(() => {
        const list = baseAppliedFilters.map((f) => {
            if (f.key === 'is_active') {
                const isTrue = String(f.value) === 'true';
                return {
                    ...f,
                    value: isTrue ? 'Active' : 'Inactive',
                };
            }
            return f;
        });

        if (minSalary) {
            list.push({
                key: 'min_salary',
                label: 'Min Salary',
                value: `≥ ৳${minSalary}`,
            });
        }
        if (maxSalary) {
            list.push({
                key: 'max_salary',
                label: 'Max Salary',
                value: `≤ ৳${maxSalary}`,
            });
        }
        return list;
    }, [baseAppliedFilters, minSalary, maxSalary]);

    const activeFilterCount = appliedFilters.length;

    const handleRemoveFilter = useCallback(
        (filterKey) => {
            if (filterKey === 'min_salary') {
                patchUrl({ min_salary: null, page: '1' });
            } else if (filterKey === 'max_salary') {
                patchUrl({ max_salary: null, page: '1' });
            } else if (filterKey === 'is_active') {
                handleFilterChange('is_active', '');
                patchUrl({ is_active: null, page: '1' });
            }
        },
        [patchUrl, handleFilterChange]
    );

    const handleResetAllFilters = useCallback(() => {
        handleClearFilters();
        patchUrl({ is_active: null, min_salary: null, max_salary: null, page: '1' });
    }, [handleClearFilters, patchUrl]);

    // 5. Paginated List Fetching
    const {
        dataList: salaryGrades,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(salaryGradeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch salary grades.',
    });

    // 6. Modal States & Record Actions
    const detailsModal = useModal();
    const createModal = useModal();
    const editModal = useModal();
    const cloneModal = useModal();

    const [selectedGradeForDetails, setSelectedGradeForDetails] = useState(null);
    const [selectedGradeToEdit, setSelectedGradeToEdit] = useState(null);
    const [selectedGradeToClone, setSelectedGradeToClone] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [cloning, setCloning] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Salary Grade',
        basePath: '/salary/salary-grades',
        selectedCompany: company,
        deleteApiFn: salaryGradeApi.delete,
        historyApiFn: salaryGradeApi.getHistory,
        modelHistoryApiFn: salaryGradeApi.getModelHistory,
        recordLabel: (row) => row?.grade_name || `Salary Grade #${row?.id}`,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    const handleViewClick = (row) => {
        setSelectedGradeForDetails(row);
        detailsModal.show();
    };

    const handleEditClick = (row) => {
        setSelectedGradeToEdit(row);
        editModal.show();
    };

    const handleCloneClick = (row) => {
        setSelectedGradeToClone(row);
        cloneModal.show();
    };

    // 7. Table Configuration (View Details, Edit, Clone, Audit History, Delete)
    const { columns, actions } = useSalaryGradeTableConfig({
        can,
        onView: handleViewClick,
        onEdit: handleEditClick,
        onClone: handleCloneClick,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            await salaryGradeApi.create(formData);
            showToast('Salary grade created successfully.', 'success');
            createModal.hide();
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to create salary grade.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 9. Update Handler
    const handleUpdate = async (formData) => {
        if (!selectedGradeToEdit?.id) return;
        setUpdating(true);
        try {
            await salaryGradeApi.update(selectedGradeToEdit.id, formData);
            showToast('Salary grade updated successfully.', 'success');
            editModal.hide();
            setSelectedGradeToEdit(null);
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update salary grade.', 'danger');
        } finally {
            setUpdating(false);
        }
    };

    // 10. Clone Handler
    const handleConfirmClone = async (grade) => {
        if (!grade?.id) return;
        setCloning(true);
        try {
            await salaryGradeApi.clone(grade.id);
            showToast(`Salary grade "${grade.grade_name}" cloned successfully.`, 'success');
            cloneModal.hide();
            setSelectedGradeToClone(null);
            fetchList(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to clone salary grade.', 'danger');
        } finally {
            setCloning(false);
        }
    };

    const statusField = fields.find((f) => f.queryParamKey === 'is_active');

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                selectedCompany={company}
                subName="Salary"
                title="Salary Grades"
            >
                <PageTitle title="Salary Grades" />

                <Row>
                    <Col xl={12}>
                        <SalaryGradeFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            status={statusField ? statusField.value : (searchParams.get('is_active') || '')}
                            onStatusChange={(val) => handleFilterChange('is_active', val)}
                            minSalary={minSalary}
                            onMinSalaryChange={handleMinSalaryChange}
                            maxSalary={maxSalary}
                            onMaxSalaryChange={handleMaxSalaryChange}
                            onResetFilters={handleResetAllFilters}
                            onRemoveFilter={handleRemoveFilter}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Salary Grades"
                            titleIcon="solar:card-broken"
                            data={salaryGrades}
                            columns={columns}
                            actions={actions}
                            can={can}
                            isNavigation={false}
                            searchPlaceholder="search by grade name, grade code"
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
                            onRowClick={handleViewClick}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No salary grades found."
                        />
                    </Col>
                </Row>

                {/* View Salary Grade Details Modal */}
                <SalaryGradeDetailsModal
                    show={detailsModal.open}
                    onHide={() => {
                        detailsModal.hide();
                        setSelectedGradeForDetails(null);
                    }}
                    record={selectedGradeForDetails}
                />

                {/* Create Salary Grade Modal */}
                <CreateSalaryGradeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Edit Salary Grade Modal */}
                <EditSalaryGradeModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setSelectedGradeToEdit(null);
                    }}
                    onSubmit={handleUpdate}
                    record={selectedGradeToEdit}
                    submitting={updating}
                />

                {/* Clone Salary Grade Modal */}
                <CloneSalaryGradeModal
                    show={cloneModal.open}
                    onHide={() => {
                        cloneModal.hide();
                        setSelectedGradeToClone(null);
                    }}
                    onConfirm={handleConfirmClone}
                    record={selectedGradeToClone}
                    submitting={cloning}
                />

                {/* Global Action Modals (Delete Confirm, Record History, Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}