import React from 'react'
import { Card, CardBody } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AccessDeniedView = ({ tabName, featureName, card = false, onBack }) => {
  const name = tabName || featureName || 'this page'

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else if (typeof window !== 'undefined') {
      window.history.back()
    }
  }

  const content = (
    <CardBody className="text-center py-5">
      <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-48 text-danger mb-3" />
      <h5 className="text-danger fw-semibold">Access Denied</h5>
      <p className="text-muted mb-3">
        You do not have permission to view <strong>{name}</strong>.
      </p>
      <p className="text-muted fs-13 mb-3">
        Contact your administrator to request access.
      </p>
      <div className="d-flex gap-2 justify-content-center">
        <AppButton
          variant="outline-secondary"
          size="sm"
          onClick={handleBack}
          className="d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:arrow-left-broken" className="fs-16" />
          Go Back
        </AppButton>
        <AppButton
          variant="outline-secondary"
          size="sm"
          onClick={() => window.location.reload()}
          className="d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:refresh-broken" className="fs-16" />
          Refresh Page
        </AppButton>
      </div>
    </CardBody>
  )

  if (card) {
    return (
      <Card className="w-100 my-3">
        {content}
      </Card>
    )
  }

  return (
    <div className="d-flex justify-content-center align-items-center w-100" style={{ minHeight: '350px' }}>
      {content}
    </div>
  )
}

export default AccessDeniedView
