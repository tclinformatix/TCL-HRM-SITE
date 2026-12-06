'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Col, Dropdown, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudDetailsPage,
  IconifyIcon,
  showToast,
  UniversalSearchableDropdown,
  useModal,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { assetApi } from '../utils/assetApi';
import { ASSET_CONFIG } from '../config/module.config';
import { ASSET_DETAIL_CONFIG } from '../config/detail.config';
import AssetModal from '../modals/AssetModal';
import AssetLogsTabs from '../components/AssetLogsTabs';
import {
  AssetAssignmentHistoryModal,
  AssetCustodianHistoryModal,
  AssetStatusHistoryModal,
} from '../components/AssetHistoryModals';

function AssetHeaderControls({
  record,
  can,
  reload,
  statusOptions,
  onOpenAudit,
  onOpenCustodian,
  onOpenStatus,
  onOpenAssignment,
}) {
  const [statusValue, setStatusValue] = useState(record?.status || '');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    setStatusValue(record?.status || '');
  }, [record?.status]);

  const handleStatusChange = useCallback(async () => {
    if (!record?.id || !statusValue || statusValue === record.status) return;
    setUpdatingStatus(true);
    try {
      const res = await assetApi.changeStatus(record.id, statusValue);
      showToast(res?.message || 'Status updated successfully.', 'success');
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to update status.', 'danger');
    } finally {
      setUpdatingStatus(false);
    }
  }, [record?.id, record?.status, statusValue, reload]);

  return (
    <div className="d-inline-flex align-items-center flex-wrap gap-2">
      {can?.update && statusOptions.length > 0 && (
        <>
          <div style={{ width: '175px' }}>
            <UniversalSearchableDropdown
              compact
              options={statusOptions}
              value={String(statusValue)}
              onChange={(e) => setStatusValue(e?.target ? e.target.value : e)}
              placeholder="Select status..."
              showIcon={false}
              disabled={updatingStatus || !record}
            />
          </div>
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:restart-broken"
            loading={updatingStatus}
            disabled={updatingStatus || !statusValue || statusValue === record?.status}
            onClick={handleStatusChange}
          >
            Change Status
          </AppButton>
        </>
      )}

      <Dropdown align="end" className="d-inline-block">
        <Dropdown.Toggle
          variant="soft-secondary"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap arrow-none"
        >
          <IconifyIcon icon="solar:history-broken" className="me-1" />
          History
        </Dropdown.Toggle>

        <Dropdown.Menu>
          {can?.auditView && (
            <Dropdown.Item onClick={onOpenAudit}>
              <IconifyIcon icon="solar:history-bold-duotone" className="me-2 text-secondary" />
              Audit Trail
            </Dropdown.Item>
          )}
          {can?.view && (
            <Dropdown.Item onClick={onOpenCustodian}>
              <IconifyIcon
                icon="solar:users-group-rounded-bold-duotone"
                className="me-2 text-info"
              />
              Custodian History
            </Dropdown.Item>
          )}
          {can?.view && (
            <Dropdown.Item onClick={onOpenStatus}>
              <IconifyIcon icon="solar:bill-list-bold-duotone" className="me-2 text-primary" />
              Status History
            </Dropdown.Item>
          )}
          {can?.view && (
            <Dropdown.Item onClick={onOpenAssignment}>
              <IconifyIcon
                icon="solar:clipboard-list-bold-duotone"
                className="me-2 text-warning"
              />
              Assignment History
            </Dropdown.Item>
          )}
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
}

function AssetDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const auditHistoryModal = useModal();
  const custodianHistoryModal = useModal();
  const statusHistoryModal = useModal();
  const assignmentHistoryModal = useModal();

  const { data: staticUtils } = useQuery({
    queryKey: ['erp-asset-static-utils'],
    queryFn: () => assetApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });

  const statusOptions = useMemo(() => {
    const raw = staticUtils?.asset_status || {};
    return Object.entries(raw)
      .filter(([key]) => key !== 'ASSIGNED')
      .map(([value, label]) => ({ value, label: String(label) }));
  }, [staticUtils]);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_DETAIL_CONFIG,
      fallbackUrl: qs ? `/asset-management/asset?${qs}` : '/asset-management/asset',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: 'edit', visibleWhen: (r) => Boolean(r?.can_edit) },
      { key: 'delete', visibleWhen: (r) => Boolean(r?.can_delete) },
    ],
    []
  );

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetModal
        {...props}
        companyId={urlCompany || props.record?.company}
      />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_CONFIG}
      detailConfig={detailConfig}
      api={assetApi}
      recordId={id}
      actions={actions}
      EditModal={BoundEditModal}
      headerExtra={({ record, can, reload }) => (
        <AssetHeaderControls
          record={record}
          can={can}
          reload={reload}
          statusOptions={statusOptions}
          onOpenAudit={auditHistoryModal.show}
          onOpenCustodian={custodianHistoryModal.show}
          onOpenStatus={statusHistoryModal.show}
          onOpenAssignment={assignmentHistoryModal.show}
        />
      )}
      extraModals={({ record }) => (
        <>
          <RecordHistoryModal
            show={auditHistoryModal.open}
            onHide={auditHistoryModal.hide}
            fetchData={() => assetApi.getHistory(id)}
            modelName="Asset"
          />
          <AssetCustodianHistoryModal
            show={custodianHistoryModal.open}
            onHide={custodianHistoryModal.hide}
            rows={Array.isArray(record?.asset_custodian_history) ? record.asset_custodian_history : []}
          />
          <AssetStatusHistoryModal
            show={statusHistoryModal.open}
            onHide={statusHistoryModal.hide}
            rows={Array.isArray(record?.asset_status_history) ? record.asset_status_history : []}
          />
          <AssetAssignmentHistoryModal
            show={assignmentHistoryModal.open}
            onHide={assignmentHistoryModal.hide}
            rows={Array.isArray(record?.asset_assignment_history) ? record.asset_assignment_history : []}
          />
        </>
      )}
    >
      {({ record }) =>
        record ? (
          <Row className="g-3 mb-3">
            <Col xl={12}>
              <AssetLogsTabs asset={record} />
            </Col>
          </Row>
        ) : null
      }
    </CrudDetailsPage>
  );
}

export default function AssetDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Details"
          message="Loading asset details..."
        />
      }
    >
      <AssetDetailContent />
    </Suspense>
  );
}
