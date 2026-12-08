'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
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

const Field = ({ label, required, md = 4, children, hint }) => (
  <Col md={md}>
    <Form.Group>
      <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      {children}
      {hint && <Form.Text className="text-muted fs-11">{hint}</Form.Text>}
    </Form.Group>
  </Col>
);

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

const openLetter = (id) =>
  openDocumentPdf(
    { source: PDF_SOURCES.dunningLetter, id },
    (message) => showToast(message, 'danger')
  );

const LogModal = ({ row, onHide, onLogged, canExport }) => {
  const [form, setForm] = useState({
    level: '1',
    reminder_date: isoToday(),
    note: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (row) {
      setForm({
        level: String(row.suggested_level),
        reminder_date: isoToday(),
        note: '',
      });
    }
  }, [row]);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await receivablesO2cApi.logReminder({
        customer: row.customer_id,
        ...form,
        level: Number(form.level),
      });
      showToast(res?.message || 'Reminder logged', 'success');
      onLogged(res?.data);
    } catch (err) {
      showToast(err.message || 'Could not log the reminder', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={Boolean(row)}
      onHide={onHide}
      title={`Send Reminder — ${row?.customer_name || ''}`}
      onSubmit={submit}
      submitLabel={canExport ? 'Log & Open Letter' : 'Log Reminder'}
      submitting={busy}
    >
      <Alert variant="light" className="fs-12 py-2">
        {money(row?.overdue)} overdue, oldest {row?.oldest_overdue_days} days.
        The letter lists the overdue items as they stand on the reminder date.
      </Alert>
      <Row className="g-2">
        <Field label="Level" required>
          <UniversalSearchableDropdown
            showIcon={false}
            value={form.level}
            options={DUNNING_LEVELS}
            onChange={(e) => setForm((f) => ({ ...f, level: readVal(e) }))}
          />
        </Field>
        <Field label="Reminder Date" required>
          <Form.Control
            size="sm"
            type="date"
            value={form.reminder_date}
            onChange={(e) =>
              setForm((f) => ({ ...f, reminder_date: e.target.value }))
            }
          />
        </Field>
        <Col xs={12}>
          <Form.Label className="fs-12 mb-1">Note on the letter</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            size="sm"
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          />
        </Col>
      </Row>
    </AppModal>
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
