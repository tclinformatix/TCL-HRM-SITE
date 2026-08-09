'use client';

import React, { useState, useEffect } from 'react';
import { Form, Row, Col, Modal } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { payrollRunApi } from '../utils/payrollRunApi';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { showToast } from '@/utils/toast';

export const ExportPayPeriodSummaryModal = ({
    show,
    onHide,
    company,
    payPeriodField,
    can = { export: true, excel_export: true },
}) => {
    const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
    const [systemGenerated, setSystemGenerated] = useState(false);
    const [exportFormat, setExportFormat] = useState(null);
    const [exporting, setExporting] = useState(false);

    // Sync preselected values from search params / filters when modal is shown
    useEffect(() => {
        if (show) {
            setSelectedPayPeriod(payPeriodField?.value || '');
            setSystemGenerated(false);
            setExporting(false);
            setExportFormat(null);
        }
    }, [show, payPeriodField]);

    const handleClearFilters = () => {
        setSelectedPayPeriod('');
        setSystemGenerated(false);
    };

    const handleTriggerExport = async (format) => {
        if (!company) {
            showToast('Please select a company on the page first', 'warning');
            return;
        }
        if (!selectedPayPeriod) {
            showToast('Please select a pay period', 'warning');
            return;
        }

        setExportFormat(format);
        setExporting(true);

        try {
            const params = {
                company: company,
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
            console.error('Failed to export pay period summary:', err);
            showToast(err.message || 'Failed to export pay period summary.', 'danger');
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
            showFooter={false}
        >
            <div className="alert alert-info d-flex align-items-start gap-2 py-2 px-3 fs-13 mb-3 border-0 bg-info bg-opacity-10 text-info">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18 mt-0_5" />
                <div>
                    Generate and download a summary report filtered by a specific pay period.
                </div>
            </div>

            <Row className="g-3">
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold text-dark fs-13">
                            Pay Period <span className="text-danger">*</span>
                        </Form.Label>
                        {payPeriodField && (
                            <UniversalSearchableDropdown
                                label=""
                                options={payPeriodField.options || []}
                                fetchOptions={payPeriodField.fetchOptions}
                                value={selectedPayPeriod}
                                onChange={(e) => setSelectedPayPeriod(e.target.value)}
                                placeholder="Select Pay Period"
                                showIcon={false}
                                disabled={exporting || !company}
                                valueKey={payPeriodField.valueKey || 'id'}
                                labelKey={payPeriodField.labelKey || 'period_name'}
                                hasMore={payPeriodField.hasMore}
                                nextUrl={payPeriodField.nextUrl}
                            />
                        )}
                        {!selectedPayPeriod && (
                            <Form.Text className="text-warning d-flex align-items-center gap-1 mt-1">
                                <IconifyIcon icon="solar:danger-triangle-broken" />
                                Please select a pay period to enable exporting.
                            </Form.Text>
                        )}
                    </Form.Group>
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
                            className="fs-13 fw-medium text-dark cursor-pointer"
                        />
                    </Form.Group>
                </Col>
            </Row>

            <Modal.Footer className="d-flex justify-content-end gap-2 pb-1 flex-wrap border-top pt-3 mt-3 px-0 bg-transparent">
                <div className="d-flex align-items-center justify-content-between w-100">
                    <AppButton
                        variant="secondary"
                        onClick={handleClearFilters}
                        icon="solar:refresh-broken"
                        disabled={exporting || !hasActiveOptionalFilters}
                    >
                        Clear Filters
                    </AppButton>
                    <div className="d-flex align-items-center gap-2">
                        <AppButton
                            variant="outline-secondary"
                            onClick={onHide}
                            disabled={exporting}
                        >
                            Cancel
                        </AppButton>
                        <ExportDropdown
                            onExport={handleTriggerExport}
                            can={can}
                            exportFormat={exportFormat}
                            disabled={exporting || !company || !selectedPayPeriod}
                            label="Export"
                            variant="primary"
                        />
                    </div>
                </div>
            </Modal.Footer>
        </AppModal>
    );
};

export default ExportPayPeriodSummaryModal;
