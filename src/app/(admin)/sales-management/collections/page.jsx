'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  CardTabs,
  FEATURE_KEYS,
  GlobalDropdown,
  KpiTile,
  ModuleGuard,
  PERMISSIONS,
  PageTitle,
  StatusBadge,
  UniversalSearchableDropdown,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
  useUrlFilter,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import FilterContainer from '@/components/ui/FilterContainer';
import LoadingComponent from '@/components/ui/LoadingComponent';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { ReasonModal } from '@/components/sales/DocumentParts';
import {
  CERTIFICATE_STATUSES,
  CERTIFICATE_TYPES,
  OPEN_ITEM_KINDS,
  WRITE_OFF_REASONS,
  WRITE_OFF_STATUSES,
  allocatable,
  creditSources,
  labelOf,
  money,
  sumOf,
} from '@/components/sales/salesHelpers';
import {
  ERP_SALES_UTILS_URL,
  collectionsO2cApi,
  withholdingCertificateCrudApi,
  writeOffCrudApi,
} from '../_shared/salesO2cApi';
import { COLLECTIONS_CONFIG } from './config/module.config';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** Set part of a posted receipt or credit note against one open item. */
const AllocateModal = ({
  show,
  onHide,
  customer,
  items,
  credits,
  initialItem,
  onDone,
}) => {
  const [item, setItem] = useState('');
  const [receipt, setReceipt] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    setItem(initialItem || items[0]?.id || '');
    setReceipt(credits[0]?.key || '');
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = items.find((i) => String(i.id) === String(item));
  const credit = credits.find((c) => c.key === receipt);
  const cap = allocatable(target?.open, credit?.free);

  useEffect(() => {
    setAmount(cap ? String(cap) : '');
  }, [item, receipt]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!target || !credit || !(Number(amount) > 0)) return;
    setBusy(true);
    try {
      const source =
        credit.kind === 'credit_note'
          ? { credit_note: credit.id }
          : { receipt: credit.id };
      const res = await collectionsO2cApi.allocate({
        customer,
        kind: target.kind,
        target: target.id,
        ...source,
        amount,
      });
      showToast(res?.message || 'Allocated', 'success');
      onDone(res.data);
    } catch (err) {
      showToast(err?.message || 'Could not allocate', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Allocate Receipt or Credit"
      onSubmit={submit}
      submitLabel="Allocate"
      submitting={busy}
      submitDisabled={
        !target || !credit || !(Number(amount) > 0) || Number(amount) > cap
      }
    >
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Open Item</Form.Label>
        <UniversalSearchableDropdown
          showIcon={false}
          value={item ? String(item) : ''}
          onChange={(e) => setItem(readVal(e))}
          options={items.map((i) => ({
            value: String(i.id),
            label: `${i.number} · open ${money(i.open)} ${i.currency}`,
          }))}
        />
      </Form.Group>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">
          Receipt / Credit Note
        </Form.Label>
        <UniversalSearchableDropdown
          showIcon={false}
          value={receipt}
          onChange={(e) => setReceipt(readVal(e))}
          options={credits.map((c) => ({ value: c.key, label: c.label }))}
        />
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Amount</Form.Label>
        <Form.Control
          type="number"
          min="0"
          step="0.01"
          value={amount}
          isInvalid={Number(amount) > cap}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Form.Text className="fs-11 text-muted">
          At most {money(cap)}. Advance money is moved to receivables with a
          voucher for Finance.
        </Form.Text>
      </Form.Group>
    </AppModal>
  );
};

/** Preview the oldest-first matches, then apply them. */
const AutoMatchModal = ({ show, onHide, customer, onDone }) => {
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    setPlan(null);
    collectionsO2cApi
      .autoMatch(customer, false)
      .then((r) => setPlan(r?.data?.plan || []))
      .catch((err) => showToast(err.message, 'danger'));
  }, [show, customer]);

  const apply = async () => {
    setBusy(true);
    try {
      const res = await collectionsO2cApi.autoMatch(customer, true);
      showToast(res?.message || 'Matched', 'success');
      onDone(res.data);
    } catch (err) {
      showToast(err?.message || 'Could not match', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Auto-match (oldest first)"
      size="lg"
      onSubmit={apply}
      submitLabel="Apply Matches"
      submitting={busy}
      submitDisabled={!plan?.length}
      loading={plan === null}
    >
      {plan &&
        (plan.length === 0 ? (
          <Alert variant="info" className="fs-13 mb-0">
            Nothing to match: no free receipt money or credit note in the
            currency of an open item.
          </Alert>
        ) : (
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>Open Item</th>
                <th>Due</th>
                <th>Receipt / Credit Note</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {plan.map((p, i) => (
                <tr key={i}>
                  <td className="font-monospace">{p.item.number}</td>
                  <td>{p.item.due_date || '—'}</td>
                  <td className="font-monospace">{p.receipt}</td>
                  <td className="text-end font-monospace">{money(p.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="fw-semibold">
                <td colSpan={3} className="text-end">
                  Total
                </td>
                <td className="text-end font-monospace">
                  {money(sumOf(plan, 'amount'))}
                </td>
              </tr>
            </tfoot>
          </Table>
        ))}
    </AppModal>
  );
};

const EMPTY_CERT = {
  certificate_type: 'VDS',
  certificate_no: '',
  certificate_date: '',
  amount: '',
  tax_code: '',
  notes: '',
};

/** A VDS / AIT certificate from the customer and the invoices it settles. */
const CertificateModal = ({
  show,
  onHide,
  company,
  customer,
  items,
  onDone,
  canPost,
}) => {
  const [form, setForm] = useState(EMPTY_CERT);
  const [split, setSplit] = useState({});
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    setForm({
      ...EMPTY_CERT,
      certificate_date: new Date().toISOString().slice(0, 10),
    });
    setSplit({});
    withholdingCertificateCrudApi
      .getLookups(company)
      .then((r) => setCodes(r?.data?.tax_codes || []))
      .catch(() => setCodes([]));
  }, [show, company]);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const allocations = items
    .filter((i) => Number(split[i.id]) > 0)
    .map((i) => ({ kind: i.kind, id: i.id, amount: split[i.id] }));
  const total = sumOf(allocations, 'amount');
  const balanced =
    Number(form.amount) > 0 && Math.abs(total - Number(form.amount)) < 0.005;
  const wantedType =
    form.certificate_type === 'VDS' ? 'VDS_RECEIVABLE' : 'AIT_RECEIVABLE';

  const save = async (post) => {
    setBusy(true);
    try {
      const res = await withholdingCertificateCrudApi.create({
        company,
        customer,
        ...form,
        tax_code: form.tax_code || null,
        allocations,
      });
      if (post) await withholdingCertificateCrudApi.postCertificate(res.data.id);
      showToast(
        post ? 'Certificate posted' : 'Certificate saved as draft',
        'success'
      );
      onDone();
    } catch (err) {
      showToast(err?.message || 'Could not save the certificate', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Withholding Certificate"
      size="lg"
      onSubmit={() => save(canPost)}
      submitLabel={canPost ? 'Save & Post' : 'Save Draft'}
      submitting={busy}
      submitDisabled={
        canPost
          ? !balanced || !form.certificate_no
          : !form.certificate_no || !(Number(form.amount) > 0)
      }
      extraFooterContent={
        canPost && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            disabled={busy || !form.certificate_no || !(Number(form.amount) > 0)}
            onClick={() => save(false)}
          >
            Save Draft
          </AppButton>
        )
      }
    >
      <Row className="g-2 mb-3">
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Type</Form.Label>
          <UniversalSearchableDropdown
            showIcon={false}
            value={form.certificate_type}
            options={CERTIFICATE_TYPES}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                certificate_type: readVal(e) || 'VDS',
                tax_code: '',
              }))
            }
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">
            Certificate No. <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            size="sm"
            value={form.certificate_no}
            onChange={set('certificate_no')}
            placeholder="e.g. Mushak-6.6 serial"
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">Date</Form.Label>
          <Form.Control
            size="sm"
            type="date"
            value={form.certificate_date}
            onChange={set('certificate_date')}
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold">
            Amount <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            size="sm"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={set('amount')}
          />
        </Col>
        <Col md={8}>
          <Form.Label className="fs-12 fw-semibold">Tax Code</Form.Label>
          <UniversalSearchableDropdown
            showIcon={false}
            value={form.tax_code ? String(form.tax_code) : ''}
            onChange={(e) => setForm((f) => ({ ...f, tax_code: readVal(e) }))}
            placeholder="Use the account in Sales Configuration"
            options={codes
              .filter((c) => c.tax_type === wantedType)
              .map((c) => ({
                value: String(c.id),
                label: `${c.code} — ${c.name}`,
              }))}
          />
        </Col>
      </Row>
      <Table bordered size="sm" className="fs-13 align-middle mb-1">
        <thead className="table-light">
          <tr>
            <th>Open Item</th>
            <th className="text-end">Open</th>
            <th style={{ width: 160 }}>Settle</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td className="font-monospace">{i.number}</td>
              <td className="text-end font-monospace">{money(i.open)}</td>
              <td>
                <Form.Control
                  size="sm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={split[i.id] || ''}
                  isInvalid={Number(split[i.id]) > Number(i.open)}
                  onChange={(e) =>
                    setSplit((s) => ({ ...s, [i.id]: e.target.value }))
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className={`fs-12 ${balanced ? 'text-success' : 'text-muted'}`}>
        Allocated {money(total)} of {money(form.amount)}.
      </div>
    </AppModal>
  );
};

/** Raise a write-off of part of an open item; someone else posts it. */
const WriteOffModal = ({ show, onHide, company, customer, item, onDone }) => {
  const [form, setForm] = useState({
    amount: '',
    reason: 'BAD_DEBT',
    notes: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (show && item) {
      setForm({ amount: String(item.open), reason: 'BAD_DEBT', notes: '' });
    }
  }, [show, item]);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await writeOffCrudApi.create({
        company,
        customer,
        target: { kind: item.kind, id: item.id },
        ...form,
      });
      showToast(res?.message || 'Write-off raised', 'success');
      onDone();
    } catch (err) {
      showToast(err?.message || 'Could not raise the write-off', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Write Off ${item?.number || ''}`}
      onSubmit={submit}
      submitLabel="Raise Write-off"
      submitting={busy}
      submitDisabled={
        !(Number(form.amount) > 0) ||
        Number(form.amount) > Number(item?.open || 0)
      }
    >
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Amount</Form.Label>
        <Form.Control
          type="number"
          min="0"
          step="0.01"
          value={form.amount}
          isInvalid={Number(form.amount) > Number(item?.open || 0)}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
        />
        <Form.Text className="fs-11 text-muted">
          At most {money(item?.open)} (what is still open).
        </Form.Text>
      </Form.Group>
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Reason</Form.Label>
        <UniversalSearchableDropdown
          showIcon={false}
          value={form.reason}
          options={WRITE_OFF_REASONS}
          onChange={(e) =>
            setForm((f) => ({ ...f, reason: readVal(e) || 'BAD_DEBT' }))
          }
        />
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Notes</Form.Label>
        <Form.Control
          as="textarea"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
        <Form.Text className="fs-11 text-muted">
          Posting (Dr Bad debt / Cr Receivable) needs a second person with
          write-off approval.
        </Form.Text>
      </Form.Group>
    </AppModal>
  );
};

export default function CollectionsPage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const customer = searchParams.get('customer') || '';

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    COLLECTIONS_CONFIG,
    COLLECTIONS_CONFIG.listPermissions
  );
  const { can: canWriteOff } = useFeaturePermissions(
    FEATURE_KEYS.WRITE_OFFS,
    [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REVERSE,
      PERMISSIONS.CANCEL,
      PERMISSIONS.AUDIT_VIEW,
    ]
  );

  const {
    companies,
    companyId: company,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => collectionsO2cApi.getUtils({ static: 'true' }),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const [recordHistory, setRecordHistory] = useState(null);
  const [modelHistory, setModelHistory] = useState(null);
  const [writeOffs, setWriteOffs] = useState([]);
  const [writeOffFor, setWriteOffFor] = useState(null);
  const [reverseWriteOff, setReverseWriteOff] = useState(null);
  const [me, setMe] = useState(null);
  const [state, setState] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('items');
  const [allocateFor, setAllocateFor] = useState(null);
  const [undo, setUndo] = useState(null);
  const [reverseCert, setReverseCert] = useState(null);

  const autoModal = useModal();
  const certModal = useModal();

  const load = useCallback(async () => {
    if (!customer) {
      setState(null);
      return;
    }
    setLoading(true);
    try {
      const [res, certs, offs] = await Promise.all([
        collectionsO2cApi.getCustomerState(customer),
        withholdingCertificateCrudApi.get({ company, customer, page_size: 50 }),
        writeOffCrudApi
          .get({ company, customer, page_size: 50 })
          .catch(() => null),
      ]);
      setState(res?.data || null);
      setCertificates(certs?.results || []);
      setWriteOffs(offs?.results || []);
    } catch (err) {
      showToast(err?.message || 'Failed to load the customer', 'danger');
    } finally {
      setLoading(false);
    }
  }, [customer, company]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!company) return;
    writeOffCrudApi
      .getLookups(company)
      .then((r) => setMe(r?.data?.employee_id ?? null))
      .catch(() => setMe(null));
  }, [company]);

  const refreshWith = (data) => {
    if (data?.open_items) setState(data);
    else load();
  };

  const writeOffAction = async (w, path, body) => {
    try {
      const res = await writeOffCrudApi.postAction(w.id, path, body);
      showToast(res?.message || 'Done', 'success');
      load();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    }
  };

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Sales Management"
        title="Collections"
        message="Loading..."
      />
    );
  }

  const canPostCert = Boolean(
    can?.postCertificate || can?.['post-certificate']
  );
  const canReverseCert = Boolean(
    can?.reverseCertificate || can?.['reverse-certificate']
  );
  const canCancelCert = Boolean(
    can?.cancelCertificate || can?.['cancel-certificate']
  );

  const items = state?.open_items || [];
  const receipts = state?.credits || [];
  const noteCredits = state?.note_credits || [];
  const credits = creditSources(receipts, noteCredits);
  const overdue = items.filter((i) => i.overdue_days > 0);

  return (
    <ModuleGuard config={COLLECTIONS_CONFIG} can={can}>
      <PageTitle title="Collections" subName="Sales Management" />
      <FilterContainer
        collapsible={false}
        defaultCollapsed={false}
        {...guideAnchor('collections.filters')}
      >
        <Row className="g-2 align-items-end">
          <Col
            xs={12}
            sm={6}
            md={4}
            lg={3}
            className="d-flex"
            {...guideAnchor('collections.filters.company')}
          >
            <GlobalDropdown
              dropdownKey="company"
              staticOptions={companies}
              value={company}
              isHrm={false}
              utilsUrl={ERP_SALES_UTILS_URL}
              onChange={(e) =>
                patchUrl({ company: readVal(e), customer: '' })
              }
            />
          </Col>
          <Col
            xs={12}
            sm={6}
            md={5}
            lg={4}
            {...guideAnchor('collections.filters.customer')}
          >
            {company && (
              <CustomerPicker
                companyId={company}
                value={customer}
                onChange={(value) => patchUrl({ customer: value || '' })}
              />
            )}
          </Col>
          <Col className="d-flex gap-2 justify-content-end">
            {customer && can?.certificate && (
              <AppButton
                variant="soft-info"
                size="sm"
                icon="solar:document-add-broken"
                disabled={!items.length}
                onClick={certModal.show}
              >
                VDS / AIT Certificate
              </AppButton>
            )}
            {customer && can?.allocate && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:magic-stick-3-broken"
                disabled={!items.length || !credits.length}
                onClick={autoModal.show}
              >
                Auto-match
              </AppButton>
            )}
          </Col>
        </Row>
      </FilterContainer>

      {!customer && (
        <Alert variant="info" className="fs-13 mt-3">
          Choose a customer to see what they owe and what they have paid.
        </Alert>
      )}
      {customer && loading && !state && (
        <LoadingComponent
          subName="Sales Management"
          title="Collections"
          message="Loading..."
        />
      )}
      {state && (
        <>
          <Row className="g-3 my-1" {...guideAnchor('collections.stats')}>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Open Items"
                value={money(sumOf(items, 'open'))}
                icon="solar:bill-list-broken"
                variant="primary"
                sub={`${items.length} item(s)`}
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Overdue"
                value={money(sumOf(overdue, 'open'))}
                icon="solar:alarm-broken"
                variant={overdue.length ? 'danger' : 'success'}
                sub={`${overdue.length} item(s)`}
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Unmatched Credits"
                value={money(sumOf(credits, 'free'))}
                icon="solar:wallet-money-broken"
                variant="info"
                sub={`${receipts.length} receipt(s) · ${noteCredits.length} credit note(s)`}
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Certificates"
                value={
                  certificates.filter((c) => c.status === 'POSTED').length
                }
                icon="solar:document-text-broken"
                variant="secondary"
              />
            </Col>
          </Row>
          <Card
            className="border-0 shadow-sm"
            {...guideAnchor('collections.workspace')}
          >
            <CardTabs
              activeKey={tab}
              onSelect={setTab}
              tabs={[
                {
                  eventKey: 'items',
                  label: 'Open Items',
                  icon: 'solar:bill-list-broken',
                  badge: items.length,
                },
                {
                  eventKey: 'credits',
                  label: 'Receipts & Credits',
                  icon: 'solar:wallet-money-broken',
                  badge: credits.length,
                },
                {
                  eventKey: 'settlements',
                  label: 'Recent Settlements',
                  icon: 'solar:history-broken',
                  badge: state.settlements.length,
                },
                {
                  eventKey: 'certificates',
                  label: 'Certificates',
                  icon: 'solar:document-text-broken',
                  badge: certificates.length,
                },
                ...(canWriteOff?.view
                  ? [
                      {
                        eventKey: 'write-offs',
                        label: 'Write-offs',
                        icon: 'solar:bill-cross-broken',
                        badge: writeOffs.length,
                      },
                    ]
                  : []),
              ]}
            />
            <CardBody className="p-3">
              {tab === 'items' &&
                (items.length === 0 ? (
                  <div className="text-muted fs-13">Nothing open.</div>
                ) : (
                  <Table bordered hover size="sm" className="fs-13 align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Item</th>
                        <th>Date</th>
                        <th>Due</th>
                        <th className="text-end">Total</th>
                        <th className="text-end">Open</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((i) => (
                        <tr key={`${i.kind}-${i.id}`}>
                          <td>
                            <span className="font-monospace">{i.number}</span>{' '}
                            <span className="text-muted fs-11">
                              {OPEN_ITEM_KINDS[i.kind] || i.kind}
                            </span>
                          </td>
                          <td>{i.date}</td>
                          <td
                            className={
                              i.overdue_days ? 'text-danger fw-semibold' : ''
                            }
                          >
                            {i.due_date || '—'}
                            {i.overdue_days ? ` (${i.overdue_days}d)` : ''}
                          </td>
                          <td className="text-end font-monospace">
                            {money(i.total)} {i.currency}
                          </td>
                          <td className="text-end font-monospace fw-semibold">
                            {money(i.open)}
                          </td>
                          <td className="text-end text-nowrap">
                            {canWriteOff?.create && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0 me-2"
                                onClick={() => setWriteOffFor(i)}
                              >
                                Write Off
                              </AppButton>
                            )}
                            {can?.allocate && credits.length > 0 && (
                              <AppButton
                                size="sm"
                                variant="soft-primary"
                                onClick={() => setAllocateFor(i.id)}
                              >
                                Allocate
                              </AppButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ))}
              {tab === 'credits' &&
                (credits.length === 0 ? (
                  <div className="text-muted fs-13">
                    No posted receipts or credit notes left to match.
                  </div>
                ) : (
                  <Table bordered size="sm" className="fs-13 mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Document</th>
                        <th>Type</th>
                        <th>Date</th>
                        <th className="text-end">Amount</th>
                        <th className="text-end">Held for Orders</th>
                        <th className="text-end">Free</th>
                      </tr>
                    </thead>
                    <tbody>
                      {noteCredits.map((n) => (
                        <tr key={n.id}>
                          <td className="font-monospace">{n.note_no}</td>
                          <td>Credit note</td>
                          <td>{n.note_date}</td>
                          <td className="text-end font-monospace">
                            {money(n.amount)} {n.currency}
                          </td>
                          <td className="text-end">—</td>
                          <td className="text-end font-monospace fw-semibold">
                            {money(n.free)}
                          </td>
                        </tr>
                      ))}
                      {receipts.map((c) => (
                        <tr key={c.id}>
                          <td className="font-monospace">{c.receipt_no}</td>
                          <td>
                            {c.receipt_type === 'ADVANCE'
                              ? 'Advance receipt'
                              : 'Customer receipt'}
                          </td>
                          <td>{c.receipt_date}</td>
                          <td className="text-end font-monospace">
                            {money(c.amount)} {c.currency}
                          </td>
                          <td className="text-end font-monospace">
                            {money(c.held_for_orders)}
                          </td>
                          <td className="text-end font-monospace fw-semibold">
                            {money(c.free)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ))}
              {['settlements', 'certificates'].includes(tab) &&
                can?.auditViewModel && (
                  <div className="d-flex justify-content-end mb-2">
                    <AppButton
                      size="sm"
                      variant="soft-secondary"
                      icon="solar:history-broken"
                      onClick={() =>
                        setModelHistory(() =>
                          tab === 'settlements'
                            ? collectionsO2cApi.getModelHistory
                            : withholdingCertificateCrudApi.getModelHistory
                        )
                      }
                    >
                      {tab === 'settlements'
                        ? 'All Allocations History'
                        : 'All Certificates History'}
                    </AppButton>
                  </div>
                )}
              {tab === 'settlements' &&
                (state.settlements.length === 0 ? (
                  <div className="text-muted fs-13">No settlements yet.</div>
                ) : (
                  <Table bordered size="sm" className="fs-13 mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>From</th>
                        <th>Reference</th>
                        <th className="text-end">Amount</th>
                        <th className="text-end">FX</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {state.settlements.map((s) => (
                        <tr
                          key={s.id}
                          className={
                            s.status !== 'ACTIVE' ? 'text-muted' : ''
                          }
                        >
                          <td>{s.date}</td>
                          <td className="font-monospace">{s.target}</td>
                          <td>{s.source_display}</td>
                          <td className="font-monospace">{s.reference}</td>
                          <td className="text-end font-monospace">
                            {money(s.amount)}
                          </td>
                          <td className="text-end font-monospace">
                            {Number(s.fx_difference)
                              ? money(s.fx_difference)
                              : '—'}
                          </td>
                          <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
                          <td className="text-end text-nowrap">
                            {can?.auditView && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-secondary p-0 me-2"
                                onClick={() =>
                                  setRecordHistory({
                                    name: `Allocation: ${s.reference} → ${s.target}`,
                                    fetch: () =>
                                      collectionsO2cApi.getHistory(s.id),
                                  })
                                }
                              >
                                History
                              </AppButton>
                            )}
                            {s.can_unallocate && can?.allocate && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0"
                                onClick={() => setUndo(s)}
                              >
                                Unallocate
                              </AppButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ))}
              {tab === 'certificates' &&
                (certificates.length === 0 ? (
                  <div className="text-muted fs-13">
                    No certificates recorded.
                  </div>
                ) : (
                  <Table bordered size="sm" className="fs-13 mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Document</th>
                        <th>Type</th>
                        <th>Certificate No.</th>
                        <th>Date</th>
                        <th className="text-end">Amount</th>
                        <th>Voucher</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {certificates.map((c) => (
                        <tr key={c.id}>
                          <td className="font-monospace">{c.document_no}</td>
                          <td>{c.certificate_type}</td>
                          <td>{c.certificate_no}</td>
                          <td>{c.certificate_date}</td>
                          <td className="text-end font-monospace">
                            {money(c.amount)}
                          </td>
                          <td className="font-monospace">
                            {c.voucher_no || '—'}
                          </td>
                          <td>
                            <StatusBadge
                              value={c.status}
                              status_display={labelOf(
                                CERTIFICATE_STATUSES,
                                c.status
                              )}
                            />
                          </td>
                          <td className="text-end text-nowrap">
                            {can?.auditView && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-secondary p-0 me-2"
                                onClick={() =>
                                  setRecordHistory({
                                    name: `Certificate: ${c.document_no}`,
                                    fetch: () =>
                                      withholdingCertificateCrudApi.getHistory(
                                        c.id
                                      ),
                                  })
                                }
                              >
                                History
                              </AppButton>
                            )}
                            {c.status === 'DRAFT' && canCancelCert && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0 me-2"
                                onClick={async () => {
                                  try {
                                    await withholdingCertificateCrudApi.postAction(
                                      c.id,
                                      'cancel'
                                    );
                                    showToast(
                                      'Certificate cancelled',
                                      'success'
                                    );
                                    load();
                                  } catch (err) {
                                    showToast(err.message, 'danger');
                                  }
                                }}
                              >
                                Cancel
                              </AppButton>
                            )}
                            {c.status === 'DRAFT' && canPostCert && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="p-0"
                                onClick={async () => {
                                  try {
                                    await withholdingCertificateCrudApi.postCertificate(
                                      c.id
                                    );
                                    showToast('Certificate posted', 'success');
                                    load();
                                  } catch (err) {
                                    showToast(err.message, 'danger');
                                  }
                                }}
                              >
                                Post
                              </AppButton>
                            )}
                            {c.status === 'POSTED' && canReverseCert && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0"
                                onClick={() => setReverseCert(c)}
                              >
                                Reverse
                              </AppButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ))}
              {tab === 'write-offs' &&
                (writeOffs.length === 0 ? (
                  <div className="text-muted fs-13">
                    No write-offs for this customer.
                  </div>
                ) : (
                  <Table bordered size="sm" className="fs-13 mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Document</th>
                        <th>Item</th>
                        <th>Date</th>
                        <th>Reason</th>
                        <th className="text-end">Amount</th>
                        <th>Raised By</th>
                        <th>Voucher</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {writeOffs.map((w) => (
                        <tr key={w.id}>
                          <td className="font-monospace">{w.document_no}</td>
                          <td className="font-monospace">
                            {w.target_reference}
                          </td>
                          <td>{w.write_off_date}</td>
                          <td>{labelOf(WRITE_OFF_REASONS, w.reason)}</td>
                          <td className="text-end font-monospace">
                            {money(w.amount)}
                          </td>
                          <td>{w.created_by || '—'}</td>
                          <td className="font-monospace">
                            {w.voucher_no || '—'}
                          </td>
                          <td>
                            <StatusBadge
                              value={w.status}
                              status_display={labelOf(
                                WRITE_OFF_STATUSES,
                                w.status
                              )}
                            />
                          </td>
                          <td className="text-end text-nowrap">
                            {canWriteOff?.auditView && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-secondary p-0 me-2"
                                onClick={() =>
                                  setRecordHistory({
                                    name: `Write-off: ${w.document_no}`,
                                    fetch: () =>
                                      writeOffCrudApi.getHistory(w.id),
                                  })
                                }
                              >
                                History
                              </AppButton>
                            )}
                            {w.status === 'DRAFT' && canWriteOff?.cancel && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0 me-2"
                                onClick={() => writeOffAction(w, 'cancel')}
                              >
                                Cancel
                              </AppButton>
                            )}
                            {w.status === 'DRAFT' &&
                              canWriteOff?.approve &&
                              w.created_by_id !== me && (
                                <AppButton
                                  size="sm"
                                  variant="link"
                                  className="p-0"
                                  onClick={() => writeOffAction(w, 'post')}
                                >
                                  Post
                                </AppButton>
                              )}
                            {w.status === 'POSTED' && canWriteOff?.reverse && (
                              <AppButton
                                size="sm"
                                variant="link"
                                className="text-danger p-0"
                                onClick={() => setReverseWriteOff(w)}
                              >
                                Reverse
                              </AppButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ))}
            </CardBody>
          </Card>
        </>
      )}

      <AllocateModal
        show={Boolean(allocateFor)}
        onHide={() => setAllocateFor(null)}
        customer={customer}
        items={items}
        credits={credits}
        initialItem={allocateFor}
        onDone={(data) => {
          setAllocateFor(null);
          refreshWith(data);
        }}
      />
      <AutoMatchModal
        show={autoModal.open}
        onHide={autoModal.hide}
        customer={customer}
        onDone={(data) => {
          autoModal.hide();
          refreshWith(data);
        }}
      />
      <CertificateModal
        show={certModal.open}
        onHide={certModal.hide}
        company={company}
        customer={customer}
        items={items.filter((i) => i.currency === items[0]?.currency)}
        canPost={canPostCert}
        onDone={() => {
          certModal.hide();
          load();
        }}
      />
      <ReasonModal
        show={Boolean(undo)}
        onHide={() => setUndo(null)}
        title="Unallocate"
        submitLabel="Unallocate"
        reasonRequired={false}
        message={
          undo
            ? `Take ${money(undo.amount)} of ${undo.reference} off ${undo.target}? Any settlement voucher is reversed.`
            : ''
        }
        onSubmit={async ({ reason }) => {
          try {
            const res = await collectionsO2cApi.unallocate(undo.id, reason);
            showToast(res?.message || 'Undone', 'success');
            setUndo(null);
            refreshWith(res.data);
          } catch (err) {
            showToast(err.message, 'danger');
          }
        }}
      />
      <WriteOffModal
        show={Boolean(writeOffFor)}
        onHide={() => setWriteOffFor(null)}
        company={company}
        customer={customer}
        item={writeOffFor}
        onDone={() => {
          setWriteOffFor(null);
          setTab('write-offs');
          load();
        }}
      />
      <ReasonModal
        show={Boolean(reverseWriteOff)}
        onHide={() => setReverseWriteOff(null)}
        title="Reverse Write-off"
        submitLabel="Reverse"
        message="The write-off voucher is undone and the item is open again."
        onSubmit={async ({ reason }) => {
          await writeOffAction(reverseWriteOff, 'reverse', { reason });
          setReverseWriteOff(null);
        }}
      />
      <ReasonModal
        show={Boolean(reverseCert)}
        onHide={() => setReverseCert(null)}
        title="Reverse Certificate"
        submitLabel="Reverse"
        message="The certificate voucher is undone and the invoices it settled are open again."
        onSubmit={async ({ reason }) => {
          try {
            await withholdingCertificateCrudApi.postAction(
              reverseCert.id,
              'reverse',
              { reason }
            );
            showToast('Certificate reversed', 'success');
            setReverseCert(null);
            load();
          } catch (err) {
            showToast(err.message, 'danger');
          }
        }}
      />
      <RecordHistoryModal
        show={Boolean(recordHistory)}
        onHide={() => setRecordHistory(null)}
        fetchData={recordHistory?.fetch}
        modelName={recordHistory?.name}
      />
      <HistoryViewModal
        show={Boolean(modelHistory)}
        onHide={() => setModelHistory(null)}
        fetchData={modelHistory}
      />
    </ModuleGuard>
  );
}
