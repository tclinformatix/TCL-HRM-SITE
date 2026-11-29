import React from 'react'
import { Card, CardBody, CardHeader, Form, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

import ApPurchaseAccountsSection from './ApPurchaseAccountsSection'
import TaxVatAccountsSection from './TaxVatAccountsSection'
import JournalsConfigSection from './JournalsConfigSection'
import ControlsTolerancesSection from './ControlsTolerancesSection'

const ConfigForm = ({
  formData,
  config,
  isEditing,
  submitting,
  canUpdate,
  canAudit,
  accountOptions,
  accountDropdown,
  journalOptions,
  journalDropdown,
  onCancel,
  onEdit,
  onSubmit,
  onFormChange,
  onShowHistory,
}) => {
  return (
    <Form onSubmit={onSubmit} className="mt-4">
      <Card className="border shadow-sm">
        <CardHeader className="d-flex justify-content-between align-items-center py-2 bg-light-subtle border-bottom">
          <h6 className="mb-0 fw-semibold">
            <IconifyIcon icon="solar:settings-broken" className="me-2 text-primary" />
            Procurement Accounting Configuration Setup
          </h6>
          <div className="d-flex gap-2">
            {isEditing ? (
              <>
                {config && (
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={onCancel}
                    disabled={submitting}
                    className="d-inline-flex align-items-center gap-1"
                    style={{ height: 32 }}
                  >
                    <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                    Cancel
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                  className="d-inline-flex align-items-center gap-1"
                  style={{ height: 32 }}
                >
                  <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                  Save Configuration
                </Button>
              </>
            ) : (
              <>
                {canUpdate && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={onEdit}
                    className="d-inline-flex align-items-center gap-1"
                    style={{ height: 32 }}
                  >
                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                    Edit Configuration
                  </Button>
                )}
                <ModelHistoryButton
                  show={canAudit}
                  onClick={onShowHistory}
                />
              </>
            )}
          </div>
        </CardHeader>
        <CardBody className="p-4">
          <Row className="g-4">
            <ApPurchaseAccountsSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              accountOptions={accountOptions}
              accountDropdown={accountDropdown}
              onFormChange={onFormChange}
            />

            <TaxVatAccountsSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              accountOptions={accountOptions}
              accountDropdown={accountDropdown}
              onFormChange={onFormChange}
            />

            <JournalsConfigSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              journalOptions={journalOptions}
              journalDropdown={journalDropdown}
              onFormChange={onFormChange}
            />

            <ControlsTolerancesSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              onFormChange={onFormChange}
            />
          </Row>
        </CardBody>
      </Card>
    </Form>
  )
}

export default ConfigForm
