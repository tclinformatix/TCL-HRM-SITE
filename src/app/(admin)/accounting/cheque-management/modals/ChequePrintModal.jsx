'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppModal,
  IconifyIcon,
  UniversalSearchableDropdown,
  readEventValue,
  showToast,
} from '@/core';
import ChequePreview from '../components/ChequePreview';
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi';
import { toArray } from '../utils/helper';

/**
 * Preview + first print of a cheque. Shows the overlay fields positioned on a
 * scaled cheque outline, then prints the real overlay PDF.
 */
const ChequePrintModal = ({ cheque, companyId, onHide, onPrinted, showAlert }) => {
  const [templateId, setTemplateId] = useState('');
  const [printing, setPrinting] = useState(false);

  const cid = cheque?.company_id || cheque?.company || companyId || '';

  const { data: templates = [], error: templatesError } = useQuery({
    queryKey: ['cheque-print-templates', cid],
    queryFn: async () => {
      const res = await chequePrintApi.templates.list({ company: cid });
      return toArray(res?.data ?? res?.results ?? res);
    },
    enabled: Boolean(cheque && cid),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (templatesError) {
      showToast(templatesError.message || 'Failed to load templates', 'danger');
    }
  }, [templatesError]);

  useEffect(() => {
    if (!cheque) {
      setTemplateId('');
      return;
    }
    if (templates.length > 0) {
      const def = templates.find((t) => t.is_default) || templates[0];
      setTemplateId((prev) => prev || (def?.id ? String(def.id) : ''));
    }
  }, [cheque, templates]);

  const baseOptions = useMemo(
    () =>
      (templates || []).map((t) => ({
        value: String(t.id),
        label: `${t.name}${t.is_default ? ' (default)' : ''}${t.bank_name ? ` — ${t.bank_name}` : ''}`,
      })),
    [templates]
  );

  const templateOptions = useMemo(
    () => [{ value: '', label: 'Auto (bank / company default)' }, ...baseOptions],
    [baseOptions]
  );

  const { data: preview = null, isFetching: loading, error: previewError } = useQuery({
    queryKey: ['cheque-print-preview', cheque?.id, templateId || ''],
    queryFn: () => chequePrintApi.cheque.preview(cheque.id, templateId || undefined),
    enabled: Boolean(cheque?.id),
    retry: false,
  });

  useEffect(() => {
    if (previewError) {
      showToast(previewError.message || 'Failed to load preview', 'danger');
    }
  }, [previewError]);

  const doPrint = async () => {
    try {
      setPrinting(true);
      const blob = await chequePrintApi.cheque.print(cheque.id, templateId || undefined);
      openPdfBlob(blob);
      if (showAlert) showAlert('Cheque sent to printer', 'success');
      else showToast('Cheque sent to printer', 'success');
      onPrinted?.();
    } catch (e) {
      showToast(e.message || 'Failed to print cheque', 'danger');
    } finally {
      setPrinting(false);
    }
  };

  const alreadyPrinted = (cheque?.print_count || 0) > 0;

  return (
    <AppModal
      show={Boolean(cheque)}
      onHide={onHide}
      size="lg"
      onSubmit={doPrint}
      submitLabel={printing ? 'Printing…' : 'Print'}
      submitIcon={<IconifyIcon icon="solar:printer-broken" className="me-1" />}
      submitting={printing}
      submitDisabled={printing || alreadyPrinted || !preview}
      cancelLabel="Close"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:printer-broken" />
          Print Cheque {cheque ? `#${cheque.cheque_number}` : ''}
        </span>
      }
    >
      {alreadyPrinted && (
        <Alert variant="warning" className="py-2">
          This cheque was already printed ({cheque.print_count}×). Use <strong>Reprint</strong> from
          the row actions (a reason is required).
        </Alert>
      )}
      <Row className="g-2 align-items-end mb-3">
        <Col md={8}>
          <UniversalSearchableDropdown
            label="Template"
            options={templateOptions}
            value={templateId}
            onChange={(e) => setTemplateId(readEventValue(e))}
            placeholder="Select Template..."
            showIcon={false}
          />
        </Col>
      </Row>

      <div
        className="d-flex justify-content-start bg-light-subtle p-2 rounded"
        style={{ overflow: 'auto' }}
      >
        {loading ? (
          <div className="py-5 mx-auto">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : preview ? (
          <ChequePreview page={preview} fields={preview.fields} />
        ) : (
          <p className="text-muted py-4 mb-0">
            No preview available. Configure a print template first.
          </p>
        )}
      </div>
      <p className="text-muted small mt-2 mb-0">
        The preview shows where the variable fields land on your pre-printed cheque. Use a
        template&rsquo;s calibration / test-print to align with your printer.
      </p>
    </AppModal>
  );
};

export default ChequePrintModal;
