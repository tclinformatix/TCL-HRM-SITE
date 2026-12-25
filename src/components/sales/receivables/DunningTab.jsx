'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  HistoryViewModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextarea,
  RecordHistoryModal,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { receivablesO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import {
  DUNNING_LEVELS,
  PDF_SOURCES,
  isoToday,
  labelOf,
  money,
  openDocumentPdf,
} from '@/components/sales/salesHelpers';

export const dunningReminderSchema = z.object({
  level: z.enum(['1', '2', '3'], { required_error: 'Reminder level is required' }),
  reminder_date: z.string().min(1, 'Reminder date is required'),
  note: z.string().optional().default(''),
});

const openLetter = (id) =>
  openDocumentPdf(
    { source: PDF_SOURCES.dunningLetter, id },
    (message) => showToast(message, 'danger')
  );

const LogModal = ({ row, onHide, onLogged, canExport }) => {
  const [busy, setBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(dunningReminderSchema),
    defaultValues: {
      level: '1',
      reminder_date: isoToday(),
      note: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (row) {
      reset({
        level: String(row.suggested_level || '1'),
        reminder_date: isoToday(),
        note: '',
      });
    }
  }, [row, reset]);

  const handleValidatedSubmit = async (values) => {
    setBusy(true);
    try {
      const res = await receivablesO2cApi.logReminder({
        customer: row.customer_id,
        ...values,
        level: Number(values.level),
      });
      showToast(res?.message || 'Reminder logged', 'success');
      onLogged(res?.data);
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Could not log the reminder',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudModal
      show={Boolean(row)}
      onHide={onHide}
      title={`Send Reminder — ${row?.customer_name || ''}`}
      form={form}
      onSubmit={handleValidatedSubmit}
      submitLabel={canExport ? 'Log & Open Letter' : 'Log Reminder'}
      submitting={busy}
    >
      <Alert variant="light" className="fs-12 py-2">
        {money(row?.overdue)} overdue, oldest {row?.oldest_overdue_days} days.
        The letter lists the overdue items as they stand on the reminder date.
      </Alert>
      <Row className="g-2">
        <Col md={6}>
          <RHFSearchableDropdown
            name="level"
            label="Level"
            options={DUNNING_LEVELS}
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="reminder_date" label="Reminder Date" required />
        </Col>
        <Col xs={12}>
          <RHFTextarea name="note" label="Note on the letter" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

/** Customers with overdue items, the reminder last sent and the level the next one should be. */
const DunningTab = ({
  company,
  asOf,
  canLog,
  canHistory,
  canModelHistory,
  canExport = false,
}) => {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [logFor, setLogFor] = useState(null);
  const [historyRow, setHistoryRow] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const fetchHistory = useCallback(
    () => receivablesO2cApi.getHistory(historyRow?.id),
    [historyRow]
  );

  const load = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const [list, logs] = await Promise.all([
        receivablesO2cApi.getDunning({ company, as_of: asOf || undefined }),
        receivablesO2cApi.getDunningHistory({ company, page_size: 20 }),
      ]);
      setData(list?.data || null);
      setHistory(logs?.results || []);
    } catch (err) {
      showToast(err.message || 'Failed to load dunning', 'danger');
    } finally {
      setLoading(false);
    }
  }, [company, asOf]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <LoadingComponent subName="Receivables" title="Dunning" message="Loading..." />
    );
  }
  if (!data) return null;

  return (
    <>
      {data.customers.length === 0 ? (
        <Alert variant="success" className="fs-13">
          Nothing is overdue on {data.as_of}.
        </Alert>
      ) : (
        <Table bordered hover size="sm" className="fs-13 align-middle mb-4">
          <thead className="table-light">
            <tr>
              <th>Customer</th>
              <th className="text-end">Overdue</th>
              <th className="text-end">Oldest (days)</th>
              <th>Last Reminder</th>
              <th>Next Level</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.customers.map((row) => (
              <tr key={row.customer_id}>
                <td>{row.customer_name}</td>
                <td className="text-end font-monospace text-danger fw-semibold">
                  {money(row.overdue)}
                </td>
                <td className="text-end">{row.oldest_overdue_days}</td>
                <td>
                  {row.last_reminder ? (
                    canExport ? (
                      <a
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          openLetter(row.last_reminder.id);
                        }}
                      >
                        {row.last_reminder.level_display} ·{' '}
                        {row.last_reminder.reminder_date}
                      </a>
                    ) : (
                      `${row.last_reminder.level_display} · ${row.last_reminder.reminder_date}`
                    )
                  ) : (
                    '—'
                  )}
                </td>
                <td>{labelOf(DUNNING_LEVELS, String(row.suggested_level))}</td>
                <td className="text-end">
                  {canLog && (
                    <AppButton
                      size="sm"
                      variant="soft-warning"
                      icon="solar:letter-broken"
                      onClick={() => setLogFor(row)}
                    >
                      Remind
                    </AppButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <div className="d-flex align-items-center mb-2">
        <div className="fw-semibold fs-13">Reminders sent</div>
        {canModelHistory && (
          <AppButton
            size="sm"
            variant="soft-secondary"
            icon="solar:history-broken"
            className="ms-auto"
            onClick={() => setShowAll(true)}
          >
            All Reminders History
          </AppButton>
        )}
      </div>
      {history.length === 0 ? (
        <div className="text-muted fs-13">None yet.</div>
      ) : (
        <Table bordered size="sm" className="fs-13 mb-0">
          <thead className="table-light">
            <tr>
              <th>Date</th>
              <th>Customer</th>
              <th>Level</th>
              <th className="text-end">Overdue Then</th>
              <th>Sent By</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td>{h.reminder_date}</td>
                <td>{h.customer_name}</td>
                <td>{h.level_display}</td>
                <td className="text-end font-monospace">
                  {money(h.overdue_amount)}
                </td>
                <td>{h.created_by || '—'}</td>
                <td className="text-end text-nowrap">
                  {canHistory && (
                    <AppButton
                      size="sm"
                      variant="link"
                      className="text-secondary p-0 me-2"
                      onClick={() => setHistoryRow(h)}
                    >
                      History
                    </AppButton>
                  )}
                  {canExport && (
                    <AppButton
                      size="sm"
                      variant="link"
                      className="p-0"
                      onClick={() => openLetter(h.id)}
                    >
                      Letter
                    </AppButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <LogModal
        row={logFor}
        canExport={canExport}
        onHide={() => setLogFor(null)}
        onLogged={(log) => {
          setLogFor(null);
          if (canExport && log?.id) openLetter(log.id);
          load();
        }}
      />
      <RecordHistoryModal
        show={Boolean(historyRow)}
        onHide={() => setHistoryRow(null)}
        fetchData={fetchHistory}
        modelName={`Reminder: ${historyRow?.customer_name || ''} ${historyRow?.reminder_date || ''}`}
      />
      <HistoryViewModal
        show={showAll}
        onHide={() => setShowAll(false)}
        fetchData={receivablesO2cApi.getModelHistory}
      />
    </>
  );
};

export default DunningTab;
