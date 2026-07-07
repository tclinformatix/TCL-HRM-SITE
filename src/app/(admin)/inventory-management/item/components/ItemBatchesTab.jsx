'use client'

import { CardHeader } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import BatchManager from '@/app/(admin)/inventory-management/batch/components/BatchManager'

const ItemBatchesTab = ({ companyId, itemId, isActive = true }) => {
  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('batch', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking Batch Permissions...
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Batch" onBack={() => {}} />
  }

  return (
    <BatchManager
      companyId={companyId}
      itemId={itemId}
      can={can}
      hideItemColumn={true}
      isActive={isActive}
    >
      {({ createModal, modelHistoryModal }) => (
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between bg-light-subtle">
          <h6 className="mb-0 text-muted fs-13">Batches</h6>
          <div className="d-flex align-items-center gap-2">
            {can.create && (
              <AppButton
                variant="soft-primary"
                size="sm"
                onClick={createModal.show}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 32 }}
                disabled={!companyId || !itemId}>
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                Create Batch
              </AppButton>
            )}
            {can.auditViewModel && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                onClick={modelHistoryModal.show}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 32 }}
                disabled={!companyId}>
                <IconifyIcon icon="solar:history-broken" className="fs-16" />
                History
              </AppButton>
            )}
          </div>
        </CardHeader>
      )}
    </BatchManager>
  )
}

export default ItemBatchesTab
