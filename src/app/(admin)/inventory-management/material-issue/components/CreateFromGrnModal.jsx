'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row, Spinner, Table } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AppBadge,
  CrudModal,
  FEATURE_KEYS,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFLineItemsGrid,
  RHFTextInput,
  formatNumber,
  handleFormError,
  mulMoney,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_GRN_SCHEMA } from '../config/form.config';

export function CreateFromGrnModal({ show, onHide, onCreated }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_GRN_SCHEMA),
    defaultValues: {
      company: '',
      grn_id: '',
      issue_date: todayDhaka(),
      project_code: '',
      cost_center_id: '',
      purpose: '',
      remarks: '',
      lines: [],
    },
  });

  const { reset, watch, setValue } = form;
  const companyId = watch('company');
  const grnId = watch('grn_id');
  const projectCode = watch('project_code');
  const watchedLines = watch('lines');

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
        company: form.getValues('company') || '',
        grn_id: '',
        issue_date: todayDhaka(),
        project_code: '',
        cost_center_id: '',
        purpose: '',
        remarks: '',
        lines: [],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const { data: grnLinesRes, isFetching: loadingLines } = useQuery({
    queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'issuable-grn-lines', grnId],
    queryFn: () => materialIssueApi.issuableGrnLines(grnId),
    enabled: Boolean(show && grnId),
  });

  const grnMeta = useMemo(() => grnLinesRes?.data || null, [grnLinesRes]);
  const allGrnLines = useMemo(() => grnLinesRes?.data?.lines || [], [grnLinesRes]);

  const blockedRows = useMemo(
    () => allGrnLines.filter((r) => Number(r.remaining_issuable) <= 0),
    [allGrnLines]
  );

  useEffect(() => {
    if (!grnId) {
      setValue('lines', []);
      return;
    }
    if (!grnLinesRes) return;
    const issuable = (grnLinesRes?.data?.lines || [])
      .filter((line) => Number(line.remaining_issuable) > 0)
      .map((line) => ({
        ...line,
        selected: true,
        quantity: String(line.remaining_issuable),
        remarks: '',
      }));
    setValue('lines', issuable);
  }, [grnId, grnLinesRes, setValue]);

  const lineColumns = useMemo(
    () => [
      {
        key: 'line_no',
        label: '#',
        width: 45,
        render: ({ row }) => <span className="text-muted fs-12">{row.line_no}</span>,
      },
      {
        key: 'item',
        label: 'Item',
        minWidth: 180,
        render: ({ row }) => (
          <div className="d-flex flex-column fs-12">
            <span className="text-dark fw-medium">{row.item_name}</span>
            <small className="text-muted font-monospace">{row.item_sku}</small>
          </div>
        ),
      },
      {
        key: 'uom',
        label: 'UoM',
        width: 75,
        render: ({ row }) => (
          <AppBadge variant="soft-secondary" size="sm">
            {row.base_uom_symbol || row.order_uom_symbol || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'batch',
        label: 'Batch',
        width: 100,
        render: ({ row }) => (
          <span className="text-muted font-monospace fs-12">{row.batch_number || '—'}</span>
        ),
      },
      {
        key: 'received',
        label: 'Received',
        align: 'end',
        width: 85,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">{row.received_quantity}</span>
        ),
      },
      {
        key: 'released',
        label: 'Released',
        align: 'end',
        width: 85,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">{row.released_quantity}</span>
        ),
      },
      {
        key: 'already_issued',
        label: 'Already Issued',
        align: 'end',
        width: 100,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">{row.already_issued}</span>
        ),
      },
      {
        key: 'remaining',
        label: 'Remaining',
        align: 'end',
        width: 90,
        render: ({ row }) => (
          <span className="font-monospace fw-semibold text-dark fs-12">
            {row.remaining_issuable}
          </span>
        ),
      },
      {
        name: 'quantity',
        label: 'Issue Qty',
        type: 'quantity',
        minWidth: 120,
        maxField: 'remaining_issuable',
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 95,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">
            {row.indicative_unit_cost != null
              ? formatNumber(row.indicative_unit_cost, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })
              : '—'}
          </span>
        ),
      },
      {
        key: 'value',
        label: 'Value',
        align: 'end',
        width: 105,
        render: ({ row }) => {
          const unitCost = row.indicative_unit_cost;
          if (unitCost == null) return <span className="text-muted">—</span>;
          const lineValue = mulMoney(row.quantity || 0, unitCost, 3);
          return (
            <span className="font-monospace fw-semibold text-dark fs-12">
              {formatNumber(lineValue, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
            </span>
          );
        },
      },
      {
        name: 'remarks',
        label: 'Remarks',
        type: 'text',
        minWidth: 140,
        placeholder: 'Optional',
      },
    ],
    []
  );

  const issuableCount = Array.isArray(watchedLines) ? watchedLines.length : 0;

  const handleFormSubmit = async (values) => {
    const lines = [];
    for (const row of values.lines || []) {
      if (row.selected === false) continue;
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
      showToast('Enter an issue quantity on at least one selected line.', 'warning');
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
      handleFormError(err, form, 'Failed to create Material Issue from GRN.');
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
      submitDisabled={submitting || !grnId || issuableCount === 0 || loadingLines}
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto' }} className="pe-1">
        <Row className="gy-3">
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={materialIssueApi.getUtils}
            resetFieldsOnChange={['grn_id', 'project_code', 'cost_center_id']}
            disabled={submitting}
          />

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
              max={todayDhaka()}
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

        {!loadingLines && grnId && allGrnLines.length === 0 && (
          <InfoAlert variant="warning">This GRN has no lines available to issue.</InfoAlert>
        )}

        {!loadingLines && issuableCount > 0 && (
          <>
            <div className="text-muted fs-11 mb-2 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-13" />
              Unit cost is indicative (live moving-average of available stock). The final value is set
              when the issue is approved.
            </div>
            <RHFLineItemsGrid
              control={form.control}
              setValue={form.setValue}
              name="lines"
              mode="pick"
              title="Issuable GRN Line Items"
              columns={lineColumns}
              showIndex={false}
              emptyText="No issuable line items found on this GRN."
              disabled={submitting}
            />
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
