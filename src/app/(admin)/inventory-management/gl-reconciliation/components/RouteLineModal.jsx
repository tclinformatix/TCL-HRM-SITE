'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  AppBadge,
  CrudModal,
  IconifyIcon,
  RHFDropdown,
  RHFTextarea,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECON_ROUTE_LINE_SCHEMA } from '../config/form.config';
import { bucketMeta, fmtMoney } from './reconHelpers';

const ROUTE_COPY = {
  STOCK_ADJUSTMENT: {
    icon: 'solar:tuning-2-broken',
    variant: 'warning',
    title: 'Raise a Stock Adjustment',
    body:
      'A draft adjustment is created against this warehouse. Add the correcting lines, ' +
      'then submit it for approval — the quantities are a stock decision someone signs for, ' +
      'so they are never inferred here.',
  },
  EXISTING_VOUCHER: {
    icon: 'solar:clock-circle-broken',
    variant: 'info',
    title: 'Post the existing voucher',
    body:
      'This movement already has a voucher; it simply has not been posted. Raising a ' +
      'correcting entry would double it. Open the voucher and post it instead.',
  },
  JOURNAL_ENTRY: {
    icon: 'solar:document-add-broken',
    variant: 'primary',
    title: 'Raise a correcting voucher',
    body:
      'A prefill is prepared for a manual voucher. Choosing its contra account is the ' +
      "accountant's judgement, so the entry is not created automatically.",
  },
};

const DEFAULT_ROUTE = {
  LEDGER_VS_BALANCE: 'STOCK_ADJUSTMENT',
  ZERO_QTY_RESIDUAL: 'STOCK_ADJUSTMENT',
  STOCK_WITHOUT_VOUCHER: 'STOCK_ADJUSTMENT',
  UNPOSTED_VOUCHER: 'EXISTING_VOUCHER',
  PERIOD_CUTOFF: 'EXISTING_VOUCHER',
};

export function RouteLineModal({
  show,
  onHide,
  reconciliation,
  bucket,
  lines = [],
  onRouted,
}) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  const defaultDocType = DEFAULT_ROUTE[bucket?.bucket] || 'JOURNAL_ENTRY';
  const companyId = reconciliation?.company ? String(reconciliation.company) : '';

  const form = useForm({
    resolver: zodResolver(GL_RECON_ROUTE_LINE_SCHEMA),
    defaultValues: {
      line_id: '',
      document_type: defaultDocType,
      warehouse_id: '',
      cost_center_id: '',
      notes: '',
    },
  });

  const { reset, setValue, watch } = form;
  const watchedLineId = watch('line_id');
  const watchedDocType = watch('document_type') || defaultDocType;

  const lineOptions = useMemo(
    () =>
      lines.map((l) => ({
        value: String(l.id),
        label: `${l.description} — ${fmtMoney(l.amount)}`,
      })),
    [lines]
  );

  const typeOptions = useMemo(
    () => Object.entries(ROUTE_COPY).map(([value, v]) => ({ value, label: v.title })),
    []
  );

  useEffect(() => {
    if (!show) {
      setResult(null);
      return;
    }
    const biggest = [...lines].sort(
      (a, b) => Math.abs(Number(b.amount || 0)) - Math.abs(Number(a.amount || 0))
    )[0];
    reset({
      line_id: biggest ? String(biggest.id) : '',
      document_type: DEFAULT_ROUTE[bucket?.bucket] || 'JOURNAL_ENTRY',
      warehouse_id: biggest?.warehouse ? String(biggest.warehouse) : '',
      cost_center_id: '',
      notes: '',
    });
    setResult(null);
  }, [show, lines, bucket, reset]);

  useEffect(() => {
    if (!show || !watchedLineId) return;
    const picked = lines.find((l) => String(l.id) === String(watchedLineId));
    if (picked?.warehouse) {
      setValue('warehouse_id', String(picked.warehouse), { shouldValidate: false });
    }
  }, [show, watchedLineId, lines, setValue]);

  const copy = ROUTE_COPY[watchedDocType] || ROUTE_COPY.JOURNAL_ENTRY;
  const meta = bucketMeta(bucket?.bucket);

  const handleFormSubmit = async (values) => {
    setSaving(true);
    try {
      const res = await glReconciliationApi.routeLine(reconciliation.id, {
        line_id: values.line_id,
        document_type: values.document_type,
        warehouse_id: values.warehouse_id || null,
        cost_center_id: values.cost_center_id || null,
        notes: values.notes?.trim() || null,
      });
      setResult(res?.data || null);
      showToast('Correcting document routed.', 'success');
      onRouted?.(res?.data);
    } catch (err) {
      if (!applyServerErrors(err, form.setError)) {
        showToast(err?.message || 'Failed to route this line.', 'danger');
      }
    } finally {
      setSaving(false);
    }
  };

  const documentHref = useMemo(() => {
    if (!result?.document_id) return null;
    if (result.document_type === 'STOCK_ADJUSTMENT') {
      return `/inventory-management/stock-adjustment/${result.document_id}?company=${companyId}`;
    }
    if (result.document_type === 'EXISTING_VOUCHER') {
      return `/accounting/voucher-details/${result.document_id}/?comp=${companyId}`;
    }
    return null;
  }, [result, companyId]);

  return (
    <CrudModal
      show={show}
      onHide={() => !saving && onHide?.()}
      title={`Route: ${bucket?.label || 'Finding'}`}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={saving}
      showSubmit={!result}
      submitLabel="Route"
      submittingLabel="Routing…"
      cancelLabel={result ? 'Close' : 'Cancel'}
    >
      {result ? (
        <>
          <Alert variant="soft-success" className="border-0">
            <div className="fw-bold mb-1 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:check-circle-bold" className="fs-18" />
              Routed
            </div>
            <div className="fs-13">{result.next_step}</div>
            {result.document_reference && (
              <div className="mt-2 font-monospace fs-13">
                {result.document_reference}
                {result.voucher_status && (
                  <AppBadge variant="soft-warning" size="sm" className="ms-2">
                    {result.voucher_status}
                  </AppBadge>
                )}
              </div>
            )}
          </Alert>
          {result.prefill && (
            <>
              <div className="fw-semibold fs-13 mb-2">Voucher prefill</div>
              <Table size="sm" className="fs-12 mb-0">
                <tbody>
                  {Object.entries(result.prefill).map(([k, v]) => (
                    <tr key={k}>
                      <td className="text-muted text-capitalize" style={{ width: 140 }}>
                        {k.replace(/_/g, ' ')}
                      </td>
                      <td className="font-monospace">{v == null ? '—' : String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
          {documentHref && (
            <Link href={documentHref} className="btn btn-primary btn-sm rounded-3 mt-3">
              Open {result.document_reference || 'document'}
            </Link>
          )}
        </>
      ) : (
        <>
          <Alert variant={`soft-${copy.variant}`} className="border-0 d-flex gap-2">
            <IconifyIcon icon={copy.icon || meta.icon} className="fs-18 flex-shrink-0 mt-1" />
            <div>
              <div className="fw-bold fs-13">{copy.title}</div>
              <div className="fs-12">{copy.body}</div>
            </div>
          </Alert>

          <Row className="g-3">
            <Col md={12}>
              <RHFDropdown
                name="line_id"
                options={lineOptions}
                label="Reconciling line"
                required
                placeholder="Pick the line to correct…"
              />
            </Col>

            <Col md={6}>
              <RHFDropdown
                name="document_type"
                options={typeOptions}
                label="Correcting document"
                isClearable={false}
              />
            </Col>

            {watchedDocType === 'STOCK_ADJUSTMENT' && (
              <>
                <Col md={6}>
                  <RHFDropdown
                    name="warehouse_id"
                    type="erp_inv_adj_warehouse"
                    utilsApi={glReconciliationApi.getUtils}
                    companyId={companyId}
                    label="Warehouse"
                    required
                    disabled={!companyId}
                    placeholder="Where the correction applies…"
                  />
                </Col>
                <Col md={6}>
                  <RHFDropdown
                    name="cost_center_id"
                    type="erp_inv_gl_cost_center"
                    utilsApi={glReconciliationApi.getUtils}
                    companyId={companyId}
                    label="Cost Center"
                    disabled={!companyId}
                    placeholder="For the gain/loss posting…"
                  />
                </Col>
              </>
            )}

            <Col md={12}>
              <RHFTextarea
                name="notes"
                label="Notes"
                rows={2}
                placeholder="Why this correction is being raised…"
              />
            </Col>
          </Row>
        </>
      )}
    </CrudModal>
  );
}

export default RouteLineModal;
