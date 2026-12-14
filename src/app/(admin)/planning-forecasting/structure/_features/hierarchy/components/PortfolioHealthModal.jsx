'use client'

import React from 'react'
import { Spinner } from 'react-bootstrap'
import { AppModal } from '@/core'
import RagChip from '@/components/planning/RagChip'

const PortfolioHealthModal = ({ show, onHide, healthData }) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Portfolio Health${healthData?.portfolio?.name ? ` — ${healthData.portfolio.name}` : ''}`}
      icon="solar:heart-pulse-broken"
      showSubmit={false}
      cancelLabel="Close"
    >
      {healthData?.loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" size="sm" />
        </div>
      ) : healthData?.error ? (
        <div className="alert alert-danger mb-0">{healthData.error}</div>
      ) : (
        <>
          <div className="mb-3 d-flex align-items-center gap-2">
            <span className="text-muted">Composite:</span>
            <RagChip
              level={healthData?.data?.composite || healthData?.data?.health || 'not_planned'}
              size="md"
            />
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
    </AppModal>
  )
}

export default PortfolioHealthModal
