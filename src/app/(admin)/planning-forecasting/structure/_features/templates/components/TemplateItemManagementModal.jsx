'use client'

import { useEffect, useState, useMemo } from 'react'
import { Modal, Spinner, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useModal } from '@/hooks/useModalView'
import { templateApi } from '../../../utils/structureApi'
import { showToast } from '@/utils/toast'
import TemplateItemModal from './TemplateItemModal'

const TemplateItemManagementModal = ({ show, onHide, template, companyId, can }) => {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)

  const addItemModal = useModal()
  const deleteItemModal = useModal()
  const [itemToDelete, setItemToDelete] = useState(null)
  const [deletingItem, setDeletingItem] = useState(false)

  const fetchDetails = async () => {
    if (!template?.id) return
    setLoading(true)
    try {
      const d = await templateApi.get(template.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load template details.', 'danger')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (show && template?.id) {
      fetchDetails()
    } else {
      setDetail(null)
    }
  }, [show, template])

  const items = useMemo(() => detail?.items || detail?.template_items || [], [detail])

  const itemOptions = useMemo(() => items.map((it) => ({
    value: String(it.id),
    label: `${it.wbs_code ? it.wbs_code + ' ' : ''}${it.name}`,
  })), [items])

  const handleTriggerDeleteItem = (item) => {
    setItemToDelete(item)
    deleteItemModal.show()
  }

  const confirmDeleteItem = async () => {
    if (!itemToDelete) return
    setDeletingItem(true)
    try {
      await templateApi.deleteItem(template.id, itemToDelete.id)
      showToast('Template item removed successfully.', 'success')
      deleteItemModal.hide()
      setItemToDelete(null)
      fetchDetails()
    } catch (err) {
      showToast(err.message || 'Failed to remove template item.', 'danger')
    } finally {
      setDeletingItem(false)
    }
  }

  return (
    <>
      <Modal show={show} onHide={onHide} centered size="lg" backdrop="static" className="animate__animated animate__fadeIn">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:folder-open-broken" className="fs-22" />
            Manage Template Items — {template?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
            <div>
              <span className="text-muted small">Template: </span>
              <span className="fw-semibold text-dark">{template?.name}</span>
            </div>
            {can?.update && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={addItemModal.show}
              >
                Add Template Item
              </AppButton>
            )}
          </div>

          {loading ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading template items…
            </div>
          ) : items.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No items added yet. Click &quot;Add Template Item&quot; to begin building the template hierarchy tree.
            </InfoAlert>
          ) : (
            <div className="d-flex flex-column gap-2" style={{
              maxHeight: '450px',
              overflowY: 'auto',
            }}>
              {items.map((it) => (
                <div key={it.id} className="d-flex align-items-center justify-content-between border rounded p-2 bg-light bg-opacity-50 hover-shadow transition-all">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {it.wbs_code && (
                      <span className="font-monospace text-primary bg-primary bg-opacity-10 px-1.5 py-0.5 rounded small fw-bold">
                        {it.wbs_code}
                      </span>
                    )}
                    <span className="fw-semibold text-dark fs-13">{it.name}</span>
                    <Badge bg="light" className="text-muted border px-2 py-1">
                      {it.item_type}
                    </Badge>
                    {it.default_duration_days != null && (
                      <span className="text-muted small d-flex align-items-center gap-0.5">
                        <IconifyIcon icon="solar:clock-circle-broken" />
                        {it.default_duration_days} days
                      </span>
                    )}
                  </div>
                  {can?.update && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      title="Delete Item"
                      onClick={() => handleTriggerDeleteItem(it)}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-0">
          <AppButton variant="secondary" onClick={onHide}>Close</AppButton>
        </Modal.Footer>
      </Modal>

      <TemplateItemModal
        show={addItemModal.open}
        onHide={addItemModal.hide}
        companyId={companyId}
        templateId={template?.id}
        itemOptions={itemOptions}
        onSuccess={fetchDetails}
      />

      <DeleteConfirmModal
        show={deleteItemModal.open}
        onHide={deleteItemModal.hide}
        onConfirm={confirmDeleteItem}
        title="Delete Template Item"
        message="Are you sure you want to remove this item from the template?"
        itemName={itemToDelete?.name}
        submitting={deletingItem}
      />
    </>
  )
}

export default TemplateItemManagementModal
