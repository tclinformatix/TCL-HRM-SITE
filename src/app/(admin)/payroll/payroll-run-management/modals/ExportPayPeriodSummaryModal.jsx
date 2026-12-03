'use client';

import React, { useState, useEffect } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon, showToast } from '@/core';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { payrollRunApi } from '../utils/payrollRunApi';

export const ExportPayPeriodSummaryModal = ({
  show,
  onHide,
  company,
  initialPayPeriod = '',
  payPeriodField = null,
  can = { export: true, excel_export: true },
}) => {
  const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
  const [systemGenerated, setSystemGenerated] = useState(false);
  const [exportFormat, setExportFormat] = useState(null);
  const [exporting, setExporting] = useState(false);

  const seedPayPeriod = initialPayPeriod || payPeriodField?.value || '';

  useEffect(() => {
    if (show) {
      setSelectedPayPeriod(seedPayPeriod);
      setSystemGenerated(false);
      setExporting(false);
      setExportFormat(null);
    }
  }, [show, seedPayPeriod]);

  const handleClearFilters = () => {
    setSelectedPayPeriod('');
    setSystemGenerated(false);
  };

  const handleTriggerExport = async (format) => {
    if (!company) {
      showToast('Please select a company on the page first.', 'warning');
      return;
    }
    if (!selectedPayPeriod) {
      showToast('Please select a pay period.', 'warning');
      return;
    }

    setExportFormat(format);
    setExporting(true);

    try {
      const params = {
        company,
        pay_period: selectedPayPeriod,
        system_generated: systemGenerated ? 'true' : 'false',
        type: format,
        export_format: format,
      };

      const response = await payrollRunApi.exportPayPeriodSummary(params);
      const fallbackFilename = `pay_period_summary_${selectedPayPeriod}_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      await downloadBlobResponse(response, fallbackFilename);
      showToast(`Report exported successfully in ${format.toUpperCase()} format.`, 'success');
      onHide();
    } catch (err) {
      showToast(err?.message || 'Failed to export pay period summary.', 'danger');
    } finally {
      setExportFormat(null);
      setExporting(false);
    }
  };

  const hasActiveOptionalFilters = Boolean(selectedPayPeriod || systemGenerated);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:calendar-broken" className="text-primary" />
          <span>Export Pay Period Summary</span>
        </span>
      }
      size="lg"
      centered={true}
      showSubmit={false}
      cancelLabel="Cancel"
      extraFooterContent={
        <AppButton
          variant="secondary"
          onClick={handleClearFilters}
          icon="solar:refresh-broken"
          disabled={exporting || !hasActiveOptionalFilters}
        >
          Clear Filters
        </AppButton>
      }
      extraRight={
        <ExportDropdown
          onExport={handleTriggerExport}
          can={can}
          exportFormat={exportFormat}
          disabled={exporting || !company || !selectedPayPeriod}
          label="Export"
          variant="primary"
        />
      }
    >
      <div className="alert alert-info d-flex align-items-start gap-2 py-2 px-3 fs-13 mb-3 border-0 bg-info bg-opacity-10 text-info">
        <IconifyIcon icon="solar:info-circle-broken" className="fs-18 mt-0_5" />
        <div>Generate and download a summary report filtered by a specific pay period.</div>
      </div>

      <Row className="g-3">
        <Col md={12}>
          <GlobalDropdown
            name="pay_period_id"
            type="pay_period"
            label="Pay Period"
            required
            utilsApi={payrollRunApi.getUtils}
            companyId={company}
            value={selectedPayPeriod}
            onChange={(val) => setSelectedPayPeriod(val)}
            placeholder="Select Pay Period"
            disabled={exporting || !company}
          />
          {!selectedPayPeriod && (
            <Form.Text className="text-warning d-flex align-items-center gap-1 mt-1">
              <IconifyIcon icon="solar:danger-triangle-broken" />
              Please select a pay period to enable exporting.
            </Form.Text>
          )}
        </Col>

        <Col md={12} className="mt-2">
          <Form.Group className="mb-0">
            <Form.Check
              type="checkbox"
              id="system-generated-checkbox"
              label="System Generated"
              checked={systemGenerated}
              onChange={(e) => setSystemGenerated(e.target.checked)}
              disabled={exporting}
              className="fs-13 fw-medium text-body cursor-pointer"
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  );
};

export default ExportPayPeriodSummaryModal;
