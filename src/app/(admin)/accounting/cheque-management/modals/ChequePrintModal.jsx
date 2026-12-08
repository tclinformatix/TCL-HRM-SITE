'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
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
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);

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

  useEffect(() => {
    if (!cheque) {
      setPreview(null);
      setTemplates([]);
      return;
    }

    const cid = cheque.company_id || cheque.company || companyId;
    if (!cid) return;

    let active = true;
    chequePrintApi.templates
      .list({ company: cid })
      .then((res) => {
        if (!active) return;
        const fetched = toArray(res?.data ?? res?.results ?? res);
        setTemplates(fetched);
        const def = fetched.find((t) => t.is_default) || fetched[0];
        setTemplateId(def?.id ? String(def.id) : '');
      })
      .catch((e) => {
        if (!active) return;
        setTemplates([]);
        showToast(e.message || 'Failed to load templates', 'danger');
      });

    return () => {
      active = false;
    };
  }, [cheque, companyId]);

  useEffect(() => {
    if (!cheque) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await chequePrintApi.cheque.preview(cheque.id, templateId || undefined);
        if (active) setPreview(data);
      } catch (e) {
        if (active) {
          showToast(e.message || 'Failed to load preview', 'danger');
          setPreview(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [cheque, templateId]);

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
