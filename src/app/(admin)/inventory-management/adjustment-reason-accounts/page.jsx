'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { Card, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  applyServerErrors,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import FilterContainer from '@/components/ui/FilterContainer';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { reasonAccountApi } from './utils/reasonAccountApi';
import { ADJUSTMENT_REASON_ACCOUNTS_CONFIG } from './config/module.config';
import ReasonAccountTable from './components/ReasonAccountTable';
import ReasonAccountModal from './components/ReasonAccountModal';

function AdjustmentReasonAccountsContent() {
  const queryClient = useQueryClient();
  const { can, loading: permissionsLoading } = useFeaturePermissions(
    ADJUSTMENT_REASON_ACCOUNTS_CONFIG
  );

  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanySolver(reasonAccountApi.getUtils, {
    autoSelectFirst: true,
    syncUrl: true,
  });

  const companyOptions = useMemo(
    () =>
      (companies || []).map((c) => ({
        value: String(c.id),
        label: c.company_name || c.name || `Company #${c.id}`,
      })),
    [companies]
  );

  const {
    data: listData,
    isLoading: rowsLoading,
    error: queryError,
  } = useQuery({
    queryKey: ['adjustment-reason-accounts', company],
    queryFn: () => reasonAccountApi.get({ company_id: company }),
    enabled: Boolean(company),
  });

  const rows = useMemo(
    () => (Array.isArray(listData) ? listData : listData?.results || []),
    [listData]
  );

  const [activeRow, setActiveRow] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const editModal = useModal();
  const deleteModal = useModal();

  const invalidate = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: ['adjustment-reason-accounts', company],
      }),
    [company, queryClient]
  );

  const handleEdit = useCallback(
    (row) => {
      setActiveRow(row);
      editModal.show();
    },
    [editModal]
  );

  const handleRemove = useCallback(
    (row) => {
      setActiveRow(row);
      deleteModal.show();
    },
    [deleteModal]
  );

  const handleSave = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        if (activeRow?.id) {
          await reasonAccountApi.update(activeRow.id, payload);
          showToast(`${activeRow.reason_code_display} mapping updated.`, 'success');
        } else {
          await reasonAccountApi.create(payload);
          showToast(`${activeRow?.reason_code_display || 'Reason'} mapped.`, 'success');
        }
        editModal.hide();
        setActiveRow(null);
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to save the mapping.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [activeRow, editModal, invalidate]
  );

  const handleConfirmRemove = useCallback(async () => {
    if (!activeRow?.id) return;
    setSubmitting(true);
    try {
      await reasonAccountApi.delete(activeRow.id);
      showToast(`${activeRow.reason_code_display} mapping removed.`, 'success');
      deleteModal.hide();
      setActiveRow(null);
      await invalidate();
    } catch (err) {
      showToast(err?.message || 'Failed to remove the mapping.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, [activeRow, deleteModal, invalidate]);

  const mappedCount = rows.filter((r) => r.gl_account).length;
  const canEditRow = Boolean(can?.create || can?.update);
  const canDeleteRow = Boolean(can?.delete);

  return (
    <ModuleGuard
      config={ADJUSTMENT_REASON_ACCOUNTS_CONFIG}
      loading={permissionsLoading || companyLoading}
      error={queryError}
    >
      <PageTitle
        title="Adjustment Reason Accounts"
        subName="Inventory Management"
        titleIcon="solar:book-bookmark-broken"
      />

      <div {...guideAnchor('adjustment-reason-accounts.filters')}>
        <FilterContainer activeFilterCount={0}>
          <Row className="g-2 align-items-stretch">
            <Col
              xs={12}
              sm={6}
              md={4}
              lg={3}
              className="d-flex"
              {...guideAnchor('adjustment-reason-accounts.filters.company')}
            >
              <CompanyFilter
                options={companyOptions}
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      {!company && (
        <Card className="mt-3">
          <Card.Body className="text-center text-muted py-5">
            <IconifyIcon icon="solar:buildings-3-broken" className="fs-24 d-block mb-2" />
            No company is available for your account, so there is nothing to configure. Ask an
            administrator to grant you access to a company.
          </Card.Body>
        </Card>
      )}

      {company && (
        <Card className="mt-3" {...guideAnchor('adjustment-reason-accounts.list')}>
          <Card.Header className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <h5 className="mb-0 fs-15 fw-semibold">Reason → GL Account</h5>
              <div className="fs-12 text-muted mt-1">
                Unmapped reasons post to the item category adjustment account.
              </div>
            </div>
            <span className="fs-12 text-muted">
              {mappedCount} of {rows.length} reasons mapped
            </span>
          </Card.Header>
          <Card.Body className="p-0">
            {rowsLoading ? (
              <div className="text-center text-muted py-5">Loading…</div>
            ) : (
              <ReasonAccountTable
                rows={rows}
                canUpdate={canEditRow}
                canDelete={canDeleteRow}
                onEdit={handleEdit}
                onRemove={handleRemove}
              />
            )}
          </Card.Body>
        </Card>
      )}

      <ReasonAccountModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setActiveRow(null);
        }}
        row={activeRow}
        companyId={company}
        onSubmit={handleSave}
        submitting={submitting}
        guideId="adjustment-reason-accounts.edit"
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setActiveRow(null);
        }}
        onConfirm={handleConfirmRemove}
        actionName="Remove Mapping"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="This reason will fall back to the item category adjustment account. Journals already posted are unaffected."
        itemName={activeRow?.reason_code_display || ''}
        submitting={submitting}
      />
    </ModuleGuard>
  );
}

export default function AdjustmentReasonAccountsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Adjustment Reason Accounts"
          message="Loading reason mappings…"
        />
      }
    >
      <AdjustmentReasonAccountsContent />
    </Suspense>
  );
}
