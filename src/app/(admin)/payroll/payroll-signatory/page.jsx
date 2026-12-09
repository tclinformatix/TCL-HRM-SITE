'use client';

import React, { useMemo, useState } from 'react';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  UniversalSearchableDropdown,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { PAYROLL_SIGNATORY_CONFIG } from './config/module.config';
import { payrollSignatoryApi } from './utils/payrollSignatoryApi';
import { usePayrollSignatoryTableConfig } from './hooks/usePayrollSignatoryTableConfig';
import SignatoryLayerFormModal from './modals/SignatoryLayerFormModal';
import ViewSignatoryLayerModal from './modals/ViewSignatoryLayerModal';

export default function PayrollSignatoryPage() {
  const queryClient = useQueryClient();
  const { loading: permissionsLoading, can } = useFeaturePermissions(PAYROLL_SIGNATORY_CONFIG);

  const [selectedCompany, setSelectedCompany] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeLayer, setActiveLayer] = useState(null);
  const [formMode, setFormMode] = useState('create');

  const formModal = useModal();
  const viewModal = useModal();
  const deleteModal = useModal();

  const enabled = Boolean(can.view && !permissionsLoading);

  const {
    data: signatoryLayers = [],
    isLoading: layersLoading,
    error: layersError,
    refetch: refetchLayers,
  } = useQuery({
    queryKey: ['payroll-signatory', 'layers'],
    queryFn: payrollSignatoryApi.getAll,
    enabled,
    staleTime: 30 * 1000,
  });

  const { data: companies = [], isLoading: companiesLoading } = useQuery({
    queryKey: ['payroll-signatory', 'companies'],
    queryFn: payrollSignatoryApi.getCompanies,
    enabled,
    staleTime: 5 * 60 * 1000,
  });

  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        value: String(c.id),
        label: c.name || c.company_name || `Company #${c.id}`,
      })),
    [companies]
  );

  const filteredLayers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const filtered = signatoryLayers.filter((layer) => {
      const matchesCompany =
        !selectedCompany || String(layer.company) === String(selectedCompany);
      const matchesSearch =
        !q ||
        layer.company_name?.toLowerCase().includes(q) ||
        String(layer.signatory_layer ?? '').includes(q) ||
        layer.signatory_details?.some(
          (emp) =>
            emp.name?.toLowerCase().includes(q) ||
            String(emp.employee_id ?? '')
              .toLowerCase()
              .includes(q)
        );
      return matchesCompany && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      const cmp = (a.company_name || '').localeCompare(b.company_name || '');
      if (cmp !== 0) return cmp;
      return (Number(a.signatory_layer) || 0) - (Number(b.signatory_layer) || 0);
    });
  }, [signatoryLayers, selectedCompany, searchText]);

  const totalRecords = filteredLayers.length;
  const totalPage = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(page, totalPage);
  const pagedLayers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLayers.slice(start, start + pageSize);
  }, [filteredLayers, safePage, pageSize]);

  const pagination = useMemo(
    () => ({
      currentPage: safePage,
      totalPage,
      totalRecords,
      pageSize,
    }),
    [safePage, totalPage, totalRecords, pageSize]
  );

  const invalidateLayers = () =>
    queryClient.invalidateQueries({ queryKey: ['payroll-signatory'] });

  const createMutation = useMutation({
    mutationFn: (payload) => payrollSignatoryApi.create(payload),
    onSuccess: async () => {
      showToast('Signatory layer created successfully.', 'success');
      formModal.hide();
      setActiveLayer(null);
      await invalidateLayers();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => payrollSignatoryApi.update(id, payload),
    onSuccess: async () => {
      showToast('Signatory layer updated successfully.', 'success');
      formModal.hide();
      setActiveLayer(null);
      await invalidateLayers();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => payrollSignatoryApi.delete(id),
    onSuccess: async () => {
      showToast('Signatory layer deleted successfully.', 'success');
      deleteModal.hide();
      setActiveLayer(null);
      await invalidateLayers();
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to delete signatory layer.', 'danger');
    },
  });

  const { columns } = usePayrollSignatoryTableConfig();

  const handleOpenCreate = () => {
    setFormMode('create');
    setActiveLayer(null);
    formModal.show();
  };

  const handleOpenEdit = (row) => {
    setFormMode('edit');
    setActiveLayer(row);
    formModal.show();
  };

  const handleOpenView = (row) => {
    setActiveLayer(row);
    viewModal.show();
  };

  const handleOpenDelete = (row) => {
    setActiveLayer(row);
    deleteModal.show();
  };

  const handleFormSubmit = async (payload) => {
    if (formMode === 'edit' && activeLayer?.id) {
      await updateMutation.mutateAsync({ id: activeLayer.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeLayer?.id) return;
    await deleteMutation.mutateAsync(activeLayer.id);
  };

  const handleClearFilters = () => {
    setSelectedCompany('');
    setSearchText('');
    setPage(1);
  };

  return (
    <ModuleGuard
      featureName={PAYROLL_SIGNATORY_CONFIG.featureName}
      requiredAction="view"
      apiError={layersError?.message || null}
      initLoading={permissionsLoading}
      title="Payroll Signatory"
      subName="Payroll"
      onRetry={refetchLayers}
    >
      <PageTitle
        title="Payroll Signatory"
        subName="Payroll"
        actions={
          can.create ? (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={handleOpenCreate}
            >
              Add Signatory Layer
            </AppButton>
          ) : null
        }
      />

      <Card className="mb-3">
        <CardBody className="py-2">
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Company"
                placeholder={companiesLoading ? 'Loading companies...' : 'All Companies'}
                options={companyOptions}
                value={selectedCompany}
                onValueChange={(val) => {
                  setSelectedCompany(val || '');
                  setPage(1);
                }}
                isClearable
              />
            </Col>
            <Col md={2}>
              <AppButton
                variant="outline-secondary"
                className="w-100"
                icon="solar:refresh-broken"
                onClick={handleClearFilters}
                disabled={!selectedCompany && !searchText}
              >
                Clear
              </AppButton>
            </Col>
          </Row>
        </CardBody>
      </Card>

      <SmartTableSection
        title="Payroll Signatory Layers Management"
        titleIcon="solar:user-speak-broken"
        data={pagedLayers}
        columns={columns}
        actions={PAYROLL_SIGNATORY_CONFIG.listActions}
        can={can}
        isNavigation={false}
        onView={handleOpenView}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
        onRowClick={handleOpenView}
        tableLoading={layersLoading}
        pagination={pagination}
        searchText={searchText}
        onSearchChange={(val) => {
          setSearchText(val);
          setPage(1);
        }}
        searchPlaceholder={PAYROLL_SIGNATORY_CONFIG.search.placeholder}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        emptyText={
          searchText || selectedCompany
            ? 'No signatory layers match your filter criteria.'
            : 'No signatory layers configured yet.'
        }
      />

      <SignatoryLayerFormModal
        show={formModal.visible}
        onHide={() => {
          formModal.hide();
          setActiveLayer(null);
        }}
        mode={formMode}
        layer={activeLayer}
        companies={companies}
        allLayers={signatoryLayers}
        onSubmit={handleFormSubmit}
        submitting={createMutation.isPending || updateMutation.isPending}
      />

      <ViewSignatoryLayerModal
        show={viewModal.visible}
        onHide={() => {
          viewModal.hide();
          setActiveLayer(null);
        }}
        layer={activeLayer}
      />

      <ActionConfirmModal
        show={deleteModal.visible}
        onHide={() => {
          deleteModal.hide();
          setActiveLayer(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Signatory Layer"
        actionName="Delete Layer"
        variant="danger"
        message="Are you sure you want to delete this payroll signatory layer?"
        itemName={
          activeLayer
            ? `${activeLayer.company_name || 'Company'} — Layer ${activeLayer.signatory_layer} (${activeLayer.signatory_count ?? 0} employees)`
            : ''
        }
        submitting={deleteMutation.isPending}
      >
        <Alert variant="danger" className="mb-0 py-2 small">
          Deleting this signatory layer removes it permanently and may affect pending payroll
          approvals.
        </Alert>
      </ActionConfirmModal>
    </ModuleGuard>
  );
}
