'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  CrudModal,
  HistoryViewModal,
  RHFSearchableDropdown,
  RHFTextInput,
  RecordHistoryModal,
  SmartTableSection,
  StatusBadge,
  WorkflowActionModal,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { revenueO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { useErpTableQuery } from '@/app/(admin)/sales-management/_shared/useErpTableQuery';
import {
  RUN_STATUSES,
  RUN_TYPES,
  isoToday,
  labelOf,
  monthEnd,
  money,
} from '@/components/sales/salesHelpers';

export const revenueRunSchema = z.object({
  run_type: z.enum(['DEFERRED_RELEASE', 'ACCRUAL'], {
    required_error: 'Run type is required',
  }),
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Select a valid month (YYYY-MM)'),
  notes: z.string().optional().default(''),
});

const RunLines = ({ runType, lines }) =>
  runType === 'DEFERRED_RELEASE' ? (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Invoice</th>
          <th>Customer</th>
          <th>Item</th>
          <th>Month</th>
          <th className="text-end">Amount</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l, n) => (
          <tr key={l.id || n}>
            <td className="font-monospace">{l.invoice_no}</td>
            <td>{l.customer_name}</td>
            <td>{l.item_name}</td>
            <td>
              {l.period_start} – {l.period_end}
            </td>
            <td className="text-end font-monospace">{money(l.amount)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  ) : (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th>Item</th>
          <th className="text-end">Not Invoiced</th>
          <th className="text-end">Net Price</th>
          <th className="text-end">Amount</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l, n) => (
          <tr key={l.sales_order_line_id || n}>
            <td className="font-monospace">{l.order_no}</td>
            <td>{l.customer_name}</td>
            <td>{l.item_name}</td>
            <td className="text-end font-monospace">
              {Number(l.quantity)} {l.uom_symbol || ''}
            </td>
            <td className="text-end font-monospace">{money(l.unit_price)}</td>
            <td className="text-end font-monospace">{money(l.amount)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );

/** Pick a run type and month, see exactly what will post, then post it. */
const NewRunModal = ({ show, onHide, company, ready, onPosted }) => {
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(revenueRunSchema),
    defaultValues: {
      run_type: 'DEFERRED_RELEASE',
      month: isoToday().slice(0, 7),
      notes: '',
    },
  });

  const { reset, watch } = form;
  const runType = watch('run_type') || 'DEFERRED_RELEASE';
  const month = watch('month') || '';
  const periodEnd = monthEnd(month);
  const blocked =
    runType === 'DEFERRED_RELEASE'
      ? !ready.deferred_ready
      : !ready.accrual_ready;

  useEffect(() => {
    if (!show) return;
    reset({
      run_type: 'DEFERRED_RELEASE',
      month: isoToday().slice(0, 7),
      notes: '',
    });
  }, [show, reset]);

  useEffect(() => {
    if (!show || !periodEnd || !company) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreview(null);
    revenueO2cApi
      .previewRun({ company, run_type: runType, period_end: periodEnd })
      .then((r) => {
        if (!cancelled) setPreview(r?.data || null);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err.message || 'Could not preview the run', 'danger');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [show, company, runType, periodEnd]);

  const handleValidatedSubmit = async (values) => {
    setBusy(true);
    try {
      const res = await revenueO2cApi.postRun({
        company,
        run_type: values.run_type,
        period_end: monthEnd(values.month),
        notes: values.notes || '',
      });
      showToast(res?.message || 'Run posted', 'success');
      onPosted();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Could not post the run',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Revenue Run"
      size="xl"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitLabel="Post Run"
      submitting={busy}
      submitDisabled={blocked || !preview?.lines?.length}
    >
      <Row className="g-2 mb-3">
        <Col md={5}>
          <RHFSearchableDropdown
            name="run_type"
            label="Run"
            options={RUN_TYPES}
            showIcon={false}
            required
          />
        </Col>
        <Col md={3}>
          <RHFTextInput name="month" label="Month" type="month" required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="notes" label="Notes" placeholder="Optional notes…" />
        </Col>
      </Row>
      {blocked && (
        <Alert variant="warning" className="fs-13">
          Set the {runType === 'DEFERRED_RELEASE' ? 'deferred' : 'accrued'}{' '}
          revenue account in Sales Configuration first.
        </Alert>
      )}
      <Alert variant="light" className="fs-12 py-2">
        {runType === 'DEFERRED_RELEASE'
          ? `Dr Deferred revenue / Cr Revenue, dated ${periodEnd}, for every month due by then and not yet released.`
          : `Dr Accrued revenue / Cr Revenue, dated ${periodEnd}, reversed automatically the next day so the real invoice books the revenue.`}
      </Alert>
      {!preview ? (
        <div className="text-muted fs-13">Loading…</div>
      ) : preview.lines.length === 0 ? (
        <div className="text-muted fs-13">Nothing to post for {periodEnd}.</div>
      ) : (
        <>
          <RunLines runType={runType} lines={preview.lines} />
          <div className="text-end fw-semibold fs-13 mt-2">
            Total {money(preview.total)}
          </div>
        </>
      )}
    </CrudModal>
  );
};

const RunDetailModal = ({ runId, onHide }) => {
  const [run, setRun] = useState(null);
  useEffect(() => {
    if (!runId) {
      setRun(null);
      return;
    }
    let cancelled = false;
    revenueO2cApi
      .getRun(runId)
      .then((r) => {
        if (!cancelled) setRun(r?.data || null);
      })
      .catch((err) => {
        if (!cancelled) showToast(err.message, 'danger');
      });
    return () => {
      cancelled = true;
    };
  }, [runId]);

  return (
    <AppModal
      show={Boolean(runId)}
      onHide={onHide}
      title={run ? `${run.run_type_display} — ${run.run_no}` : 'Revenue Run'}
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
      loading={!run}
    >
      {run && (
        <>
          <div className="fs-13 mb-2">
            Posted {run.posting_date} · voucher{' '}
            <span className="font-monospace">{run.voucher_no || '—'}</span>
            {run.auto_reversal_no && (
              <>
                {' '}
                · reversed next day by{' '}
                <span className="font-monospace">{run.auto_reversal_no}</span>
              </>
            )}
            {run.reverses_no && (
              <>
                {' '}
                · reverses{' '}
                <span className="font-monospace">{run.reverses_no}</span>
              </>
            )}
          </div>
          <RunLines
            runType={
              run.run_type === 'DEFERRED_RELEASE'
                ? 'DEFERRED_RELEASE'
                : 'ACCRUAL'
            }
            lines={run.lines || []}
          />
        </>
      )}
    </AppModal>
  );
};

/** Month-end deferred releases and accruals; reversing an accrual also undoes its next-day reversal. */
const RunsTab = ({ company, can, ready }) => {
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [reversing, setReversing] = useState(null);
  const [reversingBusy, setReversingBusy] = useState(false);
  const [historyRow, setHistoryRow] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const fetchHistory = useCallback(
    () => revenueO2cApi.getHistory(historyRow?.id),
    [historyRow]
  );

  const list = useErpTableQuery('revenue-runs', revenueO2cApi.getRuns, {
    params: { company },
    enabled: Boolean(company),
    onError: (err) =>
      showToast(err.message || 'Failed to load revenue runs', 'danger'),
  });

  const columns = useMemo(
    () => [
      {
        key: 'run_no',
        label: 'Run',
        width: 170,
        render: (v) => <span className="font-monospace">{v}</span>,
      },
      { key: 'run_type_display', label: 'Type', width: 240 },
      { key: 'period_end', label: 'Period End', width: 110 },
      { key: 'posting_date', label: 'Posted On', width: 110 },
      {
        key: 'total_amount',
        label: 'Amount',
        width: 130,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      },
      {
        key: 'voucher_no',
        label: 'Voucher',
        width: 150,
        render: (v, r) =>
          v ? (
            <>
              <span className="font-monospace">{v}</span>
              <div className="text-muted fs-11">
                {(r.voucher_status || '').toLowerCase()}
              </div>
            </>
          ) : (
            '—'
          ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 110,
        align: 'center',
        render: (v) => (
          <StatusBadge value={v} status_display={labelOf(RUN_STATUSES, v)} />
        ),
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        visible: () => true,
        onClick: (row) => setViewing(row.id),
      },
      {
        key: 'history',
        label: 'History',
        visible: () => can.auditView,
        onClick: (row) => setHistoryRow(row),
      },
      {
        key: 'reverse',
        label: 'Reverse',
        visible: (row) =>
          row.status === 'POSTED' &&
          row.run_type !== 'ACCRUAL_REVERSAL' &&
          can.reverse,
        onClick: (row) => setReversing(row),
      },
    ],
    [can.reverse, can.auditView]
  );

  return (
    <>
      {(can.approve || can.auditViewModel) && (
        <div className="d-flex justify-content-end gap-2 mb-2">
          {can.auditViewModel && (
            <AppButton
              size="sm"
              variant="soft-secondary"
              icon="solar:history-broken"
              onClick={() => setShowAll(true)}
            >
              All Runs History
            </AppButton>
          )}
          {can.approve && (
            <AppButton
              size="sm"
              variant="soft-success"
              icon="solar:add-circle-broken"
              onClick={() => setCreating(true)}
              disabled={!company}
            >
              New Run
            </AppButton>
          )}
        </div>
      )}
      <SmartTableSection
        title="Revenue Runs"
        titleIcon="solar:calendar-mark-broken"
        data={list.rows}
        columns={columns}
        actions={actions}
        company={company}
        pagination={list.pagination}
        {...list.tableProps}
        emptyText="No Revenue Runs Yet."
        selectCompanyText="Select A Company To Load Records."
      />
      <NewRunModal
        show={creating}
        onHide={() => setCreating(false)}
        company={company}
        ready={ready}
        onPosted={() => {
          setCreating(false);
          list.reload();
        }}
      />
      <RunDetailModal runId={viewing} onHide={() => setViewing(null)} />
      <RecordHistoryModal
        show={Boolean(historyRow)}
        onHide={() => setHistoryRow(null)}
        fetchData={fetchHistory}
        modelName={`Revenue Run: ${historyRow?.run_no || ''}`}
      />
      <HistoryViewModal
        show={showAll}
        onHide={() => setShowAll(false)}
        fetchData={revenueO2cApi.getModelHistory}
      />
      <WorkflowActionModal
        show={Boolean(reversing)}
        onHide={() => setReversing(null)}
        title="Reverse Revenue Run"
        submitLabel="Reverse"
        variant="danger"
        requiresReason
        reasonRequired
        submitting={reversingBusy}
        message={
          reversing?.run_type === 'ACCRUAL'
            ? 'The accrual voucher and its next-day reversal are both undone.'
            : 'The release voucher is undone and its months can be released again.'
        }
        onSubmit={async ({ reason }) => {
          setReversingBusy(true);
          try {
            const res = await revenueO2cApi.reverseRun(reversing.id, reason);
            showToast(res?.message || 'Reversed', 'success');
            setReversing(null);
            list.reload();
          } catch (err) {
            showToast(err.message || 'Could not reverse the run', 'danger');
          } finally {
            setReversingBusy(false);
          }
        }}
      />
    </>
  );
};

export default RunsTab;
