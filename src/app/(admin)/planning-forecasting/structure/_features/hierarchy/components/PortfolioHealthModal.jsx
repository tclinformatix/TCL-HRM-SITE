'use client'

import React from 'react'
import { Modal, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RagChip from '@/components/planning/RagChip'

const PortfolioHealthModal = ({ show, onHide, healthData }) => {
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:heart-pulse-broken" className="text-info" />
          Portfolio Health — {healthData?.portfolio?.name}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {healthData?.loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" size="sm" />
          </div>
        ) : healthData?.error ? (
          <div className="alert alert-danger">{healthData.error}</div>
        ) : (
          <>
            <div className="mb-3 d-flex align-items-center gap-2">
              <span className="text-muted">Composite:</span>
              <RagChip level={healthData?.data?.composite || healthData?.data?.health || 'not_planned'} size="md" />
            </div>
            <div className="d-flex gap-2 flex-wrap">
              {['green', 'amber', 'red', 'unknown'].map((k) => (
                <span key={k} className="badge bg-light text-dark border">
                  {k}: {healthData?.data?.rag?.[k] ?? 0}
                </span>
              ))}
            </div>
          </>
        )}
      </Modal.Body>
    </Modal>
  )
}

export default PortfolioHealthModal
