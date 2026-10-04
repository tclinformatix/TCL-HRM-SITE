'use client'

import React, { useState, useEffect } from 'react'
import { Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { messFoodingApi } from '../utils/messFoodingApi'

const MessFoodingDetailsModal = ({
  show,
  onHide,
  detail = null,
  onEdit = null,
  canEdit = false,
}) => {
  const [recordData, setRecordData] = useState(detail)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show && detail) {
      setRecordData(detail)
      const pk = detail.pk || detail.id
      if (pk) {
        let active = true
        setLoading(true)
        messFoodingApi
          .getDetail(pk)
          .then((data) => {
            if (active && data) {
              setRecordData((prev) => ({
                ...prev,
                ...data,
              }))
            }
          })
          .catch(() => {})
          .finally(() => {
            if (active) setLoading(false)
          })

        return () => {
          active = false
        }
      }
    }
  }, [show, detail])

  if (!detail && !recordData) return null

  const record = recordData || detail
  const companyName =
    record.company_information?.name || record.company_name || 'N/A'
  const companyShortName = record.company_information?.short_name || ''
  const locationName =
    record.location_information?.name || record.location_name || 'N/A'
  const locationCode = record.location_information?.location_code || ''

  const handleEditClick = () => {
    onHide()
    if (onEdit) {
      onEdit(record)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:tuning-square-2-bold-duotone" className="fs-20 text-primary" />
          <h6 className="mb-0 fw-semibold fs-15">Mess Fooding Details</h6>
        </div>
      }
      size="md"
      centered
      loading={loading}
      cancelLabel="Close"
      cancelVariant="outline-secondary"
      showSubmit={Boolean(canEdit && onEdit)}
      submitLabel="Edit"
      submitIcon="solar:pen-2-broken"
      submitVariant="primary"
      onSubmit={handleEditClick}
    >
      <div className="py-2">
        <div className="d-flex flex-column">
          <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
            <span className="text-muted fs-13">Company</span>
            <div className="d-flex align-items-center gap-1.5 text-end">
              <span className="fw-medium text-body fs-13">{companyName}</span>
              {companyShortName && (
                <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-20 fs-11 fw-normal">
                  {companyShortName}
                </Badge>
              )}
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center py-2.5 border-bottom">
            <span className="text-muted fs-13">Location</span>
            <span className="fw-medium text-body fs-13 text-end">{locationName}</span>
          </div>

          {locationCode && (
            <div className="d-flex justify-content-between align-items-center py-2.5">
              <span className="text-muted fs-13">Location Code</span>
              <span className="font-monospace text-muted fs-12 text-end">{locationCode}</span>
            </div>
          )}
        </div>
      </div>
    </AppModal>
  )
}

export default React.memo(MessFoodingDetailsModal)
