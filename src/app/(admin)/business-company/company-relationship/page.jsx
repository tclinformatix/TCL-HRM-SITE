'use client';

import React, { useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCrudList,
  CrudWorkbenchPage,
  CrudFilterPanel,
  CrudHeaderActions,
  CrudRedirectOverlay,
  SmartTableSection,
  ModuleActionModals,
  useModal,
  AppButton,
  applyServerErrors,
  showToast,
  guideAnchor,
} from '@/core';

import { COMPANY_RELATIONSHIP_CONFIG } from './config/module.config';
import { companyRelationshipApi } from './utils/companyRelationshipApi';
import { useCompanyRelationshipTableConfig } from './hooks/useCompanyRelationshipTableConfig';
import CompanyRelationshipHierarchyTree from './components/CompanyRelationshipHierarchyTree';
import CreateCompanyRelationshipModal from './modals/CreateCompanyRelationshipModal';
import EditCompanyRelationshipModal from './modals/EditCompanyRelationshipModal';

/**
 * Company Relationship Management Workbench
 *
 * Powered by @/core useCrudList & core primitives with dual-mode
 * Table + Interactive Corporate Hierarchy Visualizer toggle.
 */
function CompanyRelationshipWorkbench() {
  const queryClient = useQueryClient();
  const crud = useCrudList(COMPANY_RELATIONSHIP_CONFIG, companyRelationshipApi);
  const { columns } = useCompanyRelationshipTableConfig();

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'hierarchy'
  const createModal = useModal();
  const editModal = useModal();
  const [editingRecord, setEditingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (payload, form) => {
    setSubmitting(true);
    try {
      await companyRelationshipApi.create(payload);
      showToast('Company relationship created successfully.', 'success');
      createModal.hide();
      queryClient.invalidateQueries({ queryKey: [COMPANY_RELATIONSHIP_CONFIG.queryKey] });
      crud.refetch();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to create company relationship.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (payload, form) => {
    if (!editingRecord?.id) return;
    setSubmitting(true);
    try {
      await companyRelationshipApi.update(editingRecord.id, payload);
      showToast('Company relationship updated successfully.', 'success');
      editModal.hide();
      setEditingRecord(null);
      queryClient.invalidateQueries({ queryKey: [COMPANY_RELATIONSHIP_CONFIG.queryKey] });
      crud.refetch();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to update company relationship.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (row) => {
    setEditingRecord(row);
    editModal.show();
  };

  const viewToggleButtons = (
    <div className="btn-group btn-group-sm" role="group" aria-label="View Mode">
      <AppButton
        variant={viewMode === 'table' ? 'primary' : 'outline-secondary'}
        size="sm"
        icon="solar:list-bold"
        onClick={() => setViewMode('table')}
        {...guideAnchor('company-relationship.view-table')}
      >
        Table
      </AppButton>
      <AppButton
        variant={viewMode === 'hierarchy' ? 'primary' : 'outline-secondary'}
        size="sm"
        icon="solar:branching-paths-down-bold"
        onClick={() => setViewMode('hierarchy')}
        {...guideAnchor('company-relationship.view-tree')}
      >
        Hierarchy Tree
      </AppButton>
    </div>
  );

  return (
    <>
      <div className="crud-page-viewport">
        {crud.apiError && (
          <Alert variant="danger" className="mb-3">
            {crud.apiError?.message || 'Failed to load company relationships.'}
          </Alert>
        )}

        <div className="crud-mobile-sticky-controls">
          <CrudFilterPanel
            {...crud.filterProps}
            totalFilterCount={crud.totalFilterCount}
            guideId="company-relationship.filters"
            guideFilterAliases={COMPANY_RELATIONSHIP_CONFIG.guideFilterAliases}
            defaultCollapsed={true}
          />

          <Row className="g-0 mb-1 mb-md-2 crud-action-row">
            <Col xs={12}>
              <CrudHeaderActions
                config={COMPANY_RELATIONSHIP_CONFIG}
                guideId="company-relationship.filters"
                hasFilters={crud.totalFilterCount > 0}
                activeFilterCount={crud.activeFilterCount}
                onResetFilters={crud.handleResetFilters}
                canCreate={Boolean(crud.can.create)}
                onCreateClick={createModal.show}
                canAuditViewModel={Boolean(crud.can.auditViewModel)}
                onOpenHistory={crud.recordActions?.modelHistoryModal?.show}
                preActions={viewToggleButtons}
              />
            </Col>
          </Row>
        </div>

        {viewMode === 'table' ? (
          <Row className="g-0 crud-table-row">
            <Col xl={12}>
              <SmartTableSection
                title="Inter-Company Relationships"
                titleIcon="solar:link-bold-duotone"
                columns={columns}
                actions={COMPANY_RELATIONSHIP_CONFIG.listActions}
                can={crud.can}
                isNavigation={true}
                onRowClick={crud.handleView}
                rowClassName="entity-list-row cursor-pointer"
                emptyText="No company relationships found."
                guideId="company-relationship.list"
                {...crud.tableProps}
                onView={crud.handleView}
                onEdit={handleOpenEdit}
              />
            </Col>
          </Row>
        ) : (
          <div {...guideAnchor('company-relationship.tree')}>
            <CompanyRelationshipHierarchyTree
              companyId={crud.company}
              companies={crud.companies}
              onSelectCompany={crud.handleCompanyChange}
            />
          </div>
        )}
      </div>

      <CreateCompanyRelationshipModal
        guideId="company-relationship.create"
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        defaultCompany={crud.company}
        submitting={submitting}
      />

      <EditCompanyRelationshipModal
        guideId="company-relationship.edit"
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setEditingRecord(null);
        }}
        record={editingRecord}
        onSubmit={handleEdit}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={crud.recordActions} />
      <CrudRedirectOverlay show={false} modelName={COMPANY_RELATIONSHIP_CONFIG.modelName} />
    </>
  );
}

export default function CompanyRelationshipManagementPage() {
  return (
    <CrudWorkbenchPage
      config={COMPANY_RELATIONSHIP_CONFIG}
      companyScope={false}
      filterContainer={false}
    >
      <CompanyRelationshipWorkbench />
    </CrudWorkbenchPage>
  );
}
