'use client';

import React, { useMemo, useState } from 'react';
import { Alert, Col } from 'react-bootstrap';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  CrudListPage,
  UniversalSearchableDropdown,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import { PAYROLL_SIGNATORY_CONFIG } from './config/module.config';
import { payrollSignatoryApi } from './utils/payrollSignatoryApi';
import { usePayrollSignatoryTableConfig } from './hooks/usePayrollSignatoryTableConfig';
import SignatoryLayerFormModal from './modals/SignatoryLayerFormModal';
import ViewSignatoryLayerModal from './modals/ViewSignatoryLayerModal';

function CreateSignatoryModal(props) {
  return <SignatoryLayerFormModal {...props} mode="create" layer={null} />;
}

function EditSignatoryModal({ record, ...props }) {
  return <SignatoryLayerFormModal {...props} mode="edit" layer={record} />;
}

export default function PayrollSignatoryPage() {
  const queryClient = useQueryClient();
  const [activeLayer, setActiveLayer] = useState(null);

  const viewModal = useModal();
  const deleteModal = useModal();

  const signatoryListApi = useMemo(
    () => ({
      get: async ({ page = 1, page_size = 10, search = '', company: selectedCompany = '' } = {}) => {
        const layers = await queryClient.ensureQueryData({
          queryKey: ['payroll-signatory', 'layers'],
          queryFn: payrollSignatoryApi.getAll,
          staleTime: 30 * 1000,
        });
        const q = String(search || '').trim().toLowerCase();
        const filtered = (Array.isArray(layers) ? layers : [])
          .filter((layer) => {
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
          })
          .sort((a, b) => {
            const cmp = (a.company_name || '').localeCompare(b.company_name || '');
            if (cmp !== 0) return cmp;
            return (Number(a.signatory_layer) || 0) - (Number(b.signatory_layer) || 0);
          });

        const totalRecords = filtered.length;
        const totalPage = Math.max(1, Math.ceil(totalRecords / page_size));
        const safePage = Math.min(page, totalPage);
        const start = (safePage - 1) * page_size;
        return {
          results: filtered.slice(start, start + page_size),
          count: totalRecords,
          total_pages: totalPage,
          current_page: safePage,
        };
      },
      create: payrollSignatoryApi.create,
      update: payrollSignatoryApi.update,
      delete: payrollSignatoryApi.delete,
    }),
    [queryClient]
  );

  const crud = useCrudList(PAYROLL_SIGNATORY_CONFIG, signatoryListApi, {
    extraFilterKeys: ['company'],
  });
  const { can, filterValues } = crud;

  const { data: signatoryLayers = [] } = useQuery({
    queryKey: ['payroll-signatory', 'layers'],
    queryFn: payrollSignatoryApi.getAll,
    enabled: Boolean(can.view && !crud.permissionsLoading),
    staleTime: 30 * 1000,
  });

  const { data: companies = [], isLoading: companiesLoading } = useQuery({
    queryKey: ['payroll-signatory', 'companies'],
    queryFn: payrollSignatoryApi.getCompanies,
    enabled: Boolean(can.view && !crud.permissionsLoading),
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

  const deleteMutation = useMutation({
    mutationFn: (id) => payrollSignatoryApi.delete(id),
    onSuccess: async () => {
      showToast('Signatory layer deleted successfully.', 'success');
      deleteModal.hide();
      setActiveLayer(null);
      await queryClient.invalidateQueries({ queryKey: ['payroll-signatory'] });
      crud.refetch();
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to delete signatory layer.', 'danger');
    },
  });

  const { columns } = usePayrollSignatoryTableConfig();

  const handleOpenView = (row) => {
    setActiveLayer(row);
    viewModal.show();
  };

  const handleOpenDelete = (row) => {
    setActiveLayer(row);
    deleteModal.show();
  };

  const handleCreateSubmit = async (payload, { createModal, setSubmitting }) => {
    setSubmitting(true);
    try {
      await payrollSignatoryApi.create(payload);
      showToast('Signatory layer created successfully.', 'success');
      createModal.hide();
      await queryClient.invalidateQueries({ queryKey: ['payroll-signatory'] });
      crud.refetch();
    } catch (err) {
      showToast(err?.message || 'Failed to create signatory layer.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (payload, { editModal, editingRecord, setSubmitting }) => {
    const id = editingRecord?.id;
    if (!id) return;
    setSubmitting(true);
    try {
      await payrollSignatoryApi.update(id, payload);
      showToast('Signatory layer updated successfully.', 'success');
      editModal.hide();
      await queryClient.invalidateQueries({ queryKey: ['payroll-signatory'] });
      crud.refetch();
    } catch (err) {
      showToast(err?.message || 'Failed to update signatory layer.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeLayer?.id) return;
    await deleteMutation.mutateAsync(activeLayer.id);
  };

  const selectedCompany = filterValues?.company || '';

  return (
    <CrudListPage
      config={PAYROLL_SIGNATORY_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Payroll Signatory Layers Management"
      titleIcon="solar:user-speak-broken"
      isNavigation={false}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      onDelete={handleOpenDelete}
      CreateModal={CreateSignatoryModal}
      EditModal={EditSignatoryModal}
      createModalProps={{
        companies,
        allLayers: signatoryLayers,
      }}
      editModalProps={{
        companies,
        allLayers: signatoryLayers,
      }}
      onCreateSubmit={handleCreateSubmit}
      onEditSubmit={handleEditSubmit}
      canExport={false}
      viewportLocked={false}
      extraFilters={
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Company"
            placeholder={companiesLoading ? 'Loading companies...' : 'All Companies'}
            options={companyOptions}
            value={selectedCompany}
            onValueChange={(val) => crud.handleFilterChange('company', val || '')}
            isClearable
          />
        </Col>
      }
      emptyText={
        crud.searchText || selectedCompany
          ? 'No signatory layers match your filter criteria.'
          : 'No signatory layers configured yet.'
      }
    >
      <ViewSignatoryLayerModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setActiveLayer(null);
        }}
        layer={activeLayer}
      />

      <ActionConfirmModal
        show={deleteModal.open}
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
    </CrudListPage>
  );
}
