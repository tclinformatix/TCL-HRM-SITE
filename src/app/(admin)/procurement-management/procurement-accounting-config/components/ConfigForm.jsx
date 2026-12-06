import React from 'react';
import { Alert, Card, CardBody, CardHeader, Form, Row } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

import ApPurchaseAccountsSection from './ApPurchaseAccountsSection';
import TaxVatAccountsSection from './TaxVatAccountsSection';
import JournalsConfigSection from './JournalsConfigSection';
import ControlsTolerancesSection from './ControlsTolerancesSection';

const ConfigForm = ({
  formData,
  config,
  isEditing,
  submitting,
  canUpdate,
  canAudit,
  accountOptions,
  journalOptions,
  noAccountingConfig = false,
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
                  disabled={submitting || noAccountingConfig}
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
                <ModelHistoryButton show={canAudit} onClick={onShowHistory} />
              </>
            )}
          </div>
        </CardHeader>
        <CardBody className="p-4">
          {noAccountingConfig && (
            <Alert variant="warning" className="mb-4 py-2 px-3 fs-13">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              <strong>No Accounting Configuration Found:</strong> This company has no base
              Accounting Configuration yet (accounts cannot be mapped). Configure it under{' '}
              <em>Accounting Configuration</em> before saving Procurement Accounting settings.
            </Alert>
          )}
          <Row className="g-4">
            <ApPurchaseAccountsSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              accountOptions={accountOptions}
              onFormChange={onFormChange}
            />

            <TaxVatAccountsSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              accountOptions={accountOptions}
              onFormChange={onFormChange}
            />

            <JournalsConfigSection
              isEditing={isEditing}
              formData={formData}
              config={config}
              journalOptions={journalOptions}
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
  );
};

export default ConfigForm;
