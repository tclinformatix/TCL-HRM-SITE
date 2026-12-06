'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AppBadge,
  CrudModal,
  FEATURE_KEYS,
  IconifyIcon,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_GRN_SCHEMA } from '../config/form.config';

export function CreateFromGrnModal({ show, onHide, companyId = '', onCreated }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [rows, setRows] = useState([]);

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_GRN_SCHEMA),
    defaultValues: {
      grn_id: '',
      issue_date: new Date().toISOString().split('T')[0],
      project_code: '',
      cost_center_id: '',
      purpose: '',
      remarks: '',
    },
  });

  const { reset, watch } = form;
  const grnId = watch('grn_id');
  const projectCode = watch('project_code');

  const grnLookup = useMemo(() => (params) => materialIssueApi.lookups.grns(params), []);
  const projectLookup = useMemo(() => (params) => materialIssueApi.lookups.projects(params), []);
  const costCenterLookup = useMemo(
    () => (params) => materialIssueApi.lookups.costCenters(params),
    []
  );
  const costCenterDeps = useMemo(
    () => (projectCode ? { project: projectCode } : {}),
    [projectCode]
  );

  useEffect(() => {
    if (show) {
      reset({
        grn_id: '',
        issue_date: new Date().toISOString().split('T')[0],
        project_code: '',
        cost_center_id: '',
        purpose: '',
        remarks: '',
      });
      setRows([]);
    }
  }, [show, reset]);

  const { data: grnLinesRes, isFetching: loadingLines } = useQuery({
    queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'issuable-grn-lines', grnId],
    queryFn: () => materialIssueApi.issuableGrnLines(grnId),
    enabled: Boolean(show && grnId),
  });

  const grnMeta = useMemo(() => grnLinesRes?.data || null, [grnLinesRes]);

  useEffect(() => {
    if (!grnId) {
      setRows([]);
      return;
    }
    if (!grnLinesRes) return;
    setRows(
      (grnLinesRes?.data?.lines || []).map((line) => ({
        ...line,
        quantity: Number(line.remaining_issuable) > 0 ? String(line.remaining_issuable) : '0',
        remarks: '',
      }))
    );
  }, [grnId, grnLinesRes]);

  const updateRow = (grnLineId, patch) => {
    setRows((prev) => prev.map((r) => (r.grn_line_id === grnLineId ? { ...r, ...patch } : r)));
  };

  const issuableRows = useMemo(
    () => rows.filter((r) => Number(r.remaining_issuable) > 0),
    [rows]
  );
  const blockedRows = useMemo(
    () => rows.filter((r) => Number(r.remaining_issuable) <= 0),
    [rows]
  );

  const handleFormSubmit = async (values) => {
    const lines = [];
    for (const row of rows) {
      const qty = Number(row.quantity);
      if (!qty || qty <= 0) continue;
      if (qty > Number(row.remaining_issuable)) {
        showToast(
          `Line ${row.line_no} (${row.item_name}): ${qty} exceeds the issuable quantity of ${row.remaining_issuable}.`,
          'warning'
        );
        return;
      }
      lines.push({
        grn_line_id: row.grn_line_id,
        quantity: qty,
        bin_id: row.bin_id || undefined,
        batch_id: row.batch_id || undefined,
        remarks: row.remarks || undefined,
      });
    }

    if (!lines.length) {
      showToast('Enter an issue quantity on at least one line.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        grn_id: values.grn_id,
        issue_date: values.issue_date,
        project_code: values.project_code || undefined,
        cost_center_id: values.cost_center_id || undefined,
        purpose: values.purpose?.trim() || undefined,
        remarks: values.remarks?.trim() || undefined,
        lines,
      };
      const res = await materialIssueApi.createFromGrn(payload);
      showToast('Material Issue created from GRN successfully.', 'success');
      onHide?.();
      onCreated?.(res);
      const newId = res?.data?.id || res?.id;
      if (newId) {
        const companyQs = companyId ? `?company_id=${companyId}` : '';
        router.push(`/inventory-management/material-issue/${newId}${companyQs}`);
      }
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) {
        showToast(err?.message || 'Failed to create Material Issue from GRN.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Create From GRN"
      size="xl"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Material Issue"
      submitDisabled={submitting || !grnId || issuableRows.length === 0 || loadingLines}
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto' }} className="pe-1">
        <Row className="gy-3">
          <Col xs={12} md={6}>
            <RHFDropdown
              name="grn_id"
              type="erp_inv_mi_grn"
              lookupFn={grnLookup}
              companyId={companyId}
              label="Goods Receipt Note"
              placeholder="Search by GRN, challan or PO number"
              required
              disabled={!companyId}
            />
          </Col>

          <Col xs={12} md={6}>
            <RHFDatePicker
              name="issue_date"
              label="Issue Date"
              required
              max={new Date().toISOString().split('T')[0]}
            />
          </Col>

          <Col xs={12} md={6}>
            <RHFDropdown
              name="project_code"
              type="erp_inv_mi_project"
              lookupFn={projectLookup}
              companyId={companyId}
              label="Project (Optional Override)"
              resetFieldsOnChange={['cost_center_id']}
              disabled={!companyId}
            />
          </Col>

          <Col xs={12} md={6}>
            <RHFDropdown
              name="cost_center_id"
              type="erp_inv_mi_cost_center"
              lookupFn={costCenterLookup}
              companyId={companyId}
              dependencies={costCenterDeps}
              label="Cost Center (Optional)"
              disabled={!companyId}
            />
          </Col>

          <Col xs={12} md={6}>
            <RHFTextInput name="purpose" label="Purpose" placeholder="Optional purpose of issue" />
          </Col>

          <Col xs={12} md={6}>
            <RHFTextInput name="remarks" label="Remarks" placeholder="Optional remarks" />
          </Col>
        </Row>

        {grnMeta && (
          <div className="d-flex flex-wrap gap-3 mt-3 text-muted fs-12">
            <span>
              <IconifyIcon icon="solar:box-broken" className="me-1" />
              Warehouse: <span className="text-dark fw-medium">{grnMeta.warehouse_name || '—'}</span>
            </span>
            <span>
              <IconifyIcon icon="solar:document-text-broken" className="me-1" />
              PO:{' '}
              <span className="text-dark fw-medium font-monospace">{grnMeta.po_no || '—'}</span>
            </span>
          </div>
        )}

        <hr className="my-3" />

        {loadingLines && (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading GRN lines…
          </div>
        )}

        {!loadingLines && !grnId && (
          <InfoAlert>
            Select a GRN to see what of that receipt is still available to issue.
          </InfoAlert>
        )}

        {!loadingLines && grnId && rows.length === 0 && (
          <InfoAlert variant="warning">This GRN has no lines available to issue.</InfoAlert>
        )}

        {!loadingLines && issuableRows.length > 0 && (
          <>
            <div className="text-muted fs-11 mb-1 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-13" />
              Unit cost is indicative (live moving-average of available stock). The final value is set
              when the issue is approved.
            </div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 50 }}>#</th>
                    <th>Item</th>
                    <th>UoM</th>
                    <th>Batch</th>
                    <th className="text-end">Received</th>
                    <th className="text-end">Released</th>
                    <th className="text-end">Already Issued</th>
                    <th className="text-end">Remaining</th>
                    <th style={{ width: 140 }} className="text-end">
                      Issue Qty
                    </th>
                    <th className="text-end">Unit Cost</th>
                    <th className="text-end">Value</th>
                    <th style={{ width: 160 }}>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {issuableRows.map((row) => {
                    const unitCost = row.indicative_unit_cost;
                    const lineValue =
                      unitCost != null ? Number(row.quantity || 0) * Number(unitCost) : null;
                    return (
                      <tr key={row.grn_line_id}>
                        <td className="text-muted">{row.line_no}</td>
                        <td>
                          <div className="d-flex flex-column">
                            <span className="text-dark fw-medium">{row.item_name}</span>
                            <small className="text-muted font-monospace">{row.item_sku}</small>
                          </div>
                        </td>
                        <td>
                          <AppBadge variant="soft-secondary" size="sm">
                            {row.base_uom_symbol || row.order_uom_symbol || '—'}
                          </AppBadge>
                        </td>
                        <td className="text-muted font-monospace fs-12">
                          {row.batch_number || '—'}
                        </td>
                        <td className="text-end font-monospace text-muted">
                          {row.received_quantity}
                        </td>
                        <td className="text-end font-monospace text-muted">
                          {row.released_quantity}
                        </td>
                        <td className="text-end font-monospace text-muted">{row.already_issued}</td>
                        <td className="text-end font-monospace fw-semibold text-dark">
                          {row.remaining_issuable}
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            min="0"
                            max={row.remaining_issuable}
                            step="0.001"
                            value={row.quantity}
                            onChange={(e) =>
                              updateRow(row.grn_line_id, { quantity: e.target.value })
                            }
                            isInvalid={Number(row.quantity) > Number(row.remaining_issuable)}
                          />
                        </td>
                        <td className="text-end font-monospace text-muted">
                          {unitCost != null ? Number(unitCost).toFixed(3) : '—'}
                        </td>
                        <td className="text-end font-monospace fw-semibold text-dark">
                          {lineValue != null ? lineValue.toFixed(3) : '—'}
                        </td>
                        <td>
                          <Form.Control
                            type="text"
                            size="sm"
                            value={row.remarks}
                            onChange={(e) =>
                              updateRow(row.grn_line_id, { remarks: e.target.value })
                            }
                            placeholder="Optional"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          </>
        )}

        {!loadingLines && blockedRows.length > 0 && (
          <div className="mt-3">
            <div className="text-muted fs-12 mb-2 fw-semibold">
              Not available to issue ({blockedRows.length})
            </div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <tbody>
                  {blockedRows.map((row) => (
                    <tr key={row.grn_line_id} className="text-muted">
                      <td style={{ width: 50 }}>{row.line_no}</td>
                      <td>
                        <span className="text-dark">{row.item_name}</span>{' '}
                        <small className="font-monospace">({row.item_sku})</small>
                      </td>
                      <td className="text-end font-monospace fs-12">
                        received {row.received_quantity}
                      </td>
                      <td>
                        <AppBadge variant="soft-secondary" size="sm">
                          {row.unavailable_reason || 'Unavailable'}
                        </AppBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        )}
      </div>
    </CrudModal>
  );
}

export default CreateFromGrnModal;
