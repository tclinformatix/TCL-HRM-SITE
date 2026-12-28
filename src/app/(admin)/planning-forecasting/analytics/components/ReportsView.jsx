'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  ReportExplorerFrame,
  downloadBlob,
  formatDate,
  showToast,
  todayDhaka,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import StatusBadge from '@/components/planning/StatusBadge';
import { reportApi, REPORT_CATEGORIES } from '../utils/reportApi';

const TITLE = (s) =>
  String(s || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const ResultTable = ({ result }) => {
  const rows = result?.rows || [];
  const columns = useMemo(() => {
    if (Array.isArray(result?.columns) && result.columns.length) {
      return result.columns.map((c) =>
        typeof c === 'string'
          ? { key: c, label: TITLE(c) }
          : {
              key: c.key || c.field || c.name,
              label: c.label || TITLE(c.key || c.field || c.name),
            }
      );
    }
    if (rows.length) return Object.keys(rows[0]).map((k) => ({ key: k, label: TITLE(k) }));
    return [];
  }, [result, rows]);

  const summary =
    result?.summary && typeof result.summary === 'object' ? result.summary : null;

  return (
    <>
      {summary && (
        <Row className="g-2 mb-3">
          {Object.entries(summary)
            .filter(([, v]) => v == null || typeof v !== 'object')
            .map(([k, v]) => (
              <Col xs={6} md={3} key={k}>
                <div className="border rounded p-2">
                  <div
                    className="text-muted text-uppercase fw-semibold"
                    style={{ fontSize: '0.62rem' }}
                  >
                    {TITLE(k)}
                  </div>
                  <div className="fw-semibold">{v == null ? '—' : String(v)}</div>
                </div>
              </Col>
            ))}
        </Row>
      )}
      {rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          Report produced no rows for these parameters.
        </InfoAlert>
      ) : (
        <div style={{ maxHeight: 420, overflow: 'auto' }}>
          <Table responsive bordered hover size="sm" className="align-middle mb-0">
            <thead className="bg-light-subtle">
              <tr className="text-muted" style={{ fontSize: '0.74rem' }}>
                {columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => {
                    const val = r[c.key];
                    return (
                      <td key={c.key} className="small">
                        {val == null
                          ? '—'
                          : typeof val === 'object'
                          ? JSON.stringify(val)
                          : String(val)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  );
};

const PARAM_ORDER = [
  'scope_ref',
  'project',
  'as_of',
  'report_date',
  'date_from',
  'date_to',
  'period',
];

const ReportsView = ({ companyId }) => {
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [params, setParams] = useState({});
  const [running, setRunning] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => () => clearTimeout(pollRef.current), []);

  const {
    data: catRes,
    isLoading: loadingCat,
    error: catError,
    refetch: refetchCatalogue,
  } = useQuery({
    queryKey: ['pf-reports-catalogue', companyId, category, search],
    queryFn: () => reportApi.catalogue({ company_id: companyId, category, search }),
    enabled: Boolean(companyId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (catError) {
      showToast(catError.message || 'Failed to load catalogue.', 'danger');
    }
  }, [catError]);

  const catalogue = useMemo(() => catRes?.results || [], [catRes]);

  const {
    data: schema = null,
    isLoading: loadingSchema,
    error: schemaError,
  } = useQuery({
    queryKey: ['pf-report-schema', selected?.code],
    queryFn: () => reportApi.schema(selected.code),
    enabled: Boolean(selected?.code),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (schemaError) {
      showToast(schemaError.message || 'Failed to load report schema.', 'danger');
    }
  }, [schemaError]);

  useEffect(() => {
    if (!schema) return;
    const seed = {};
    const ps = schema?.params_schema || {};
    if ('company_id' in ps) seed.company_id = companyId;
    if ('as_of' in ps) seed.as_of = todayDhaka();
    setParams(seed);
  }, [schema, companyId]);

  const selectReport = useCallback((rep) => {
    setSelected(rep);
    setSnapshot(null);
    setParams({});
  }, []);

  const pollSnapshot = useCallback((id) => {
    pollRef.current = setTimeout(async () => {
      try {
        const s = await reportApi.getSnapshot(id);
        const snapData = s?.data || s;
        setSnapshot(snapData);
        const st = snapData?.status;
        if (st === 'queued' || st === 'running') {
          pollSnapshot(id);
        } else {
          setRunning(false);
          if (st === 'done') showToast('Report ready.', 'success');
          else if (st === 'failed') showToast('Report failed.', 'danger');
        }
      } catch {
        setRunning(false);
      }
    }, 2500);
  }, []);

  const run = useCallback(async () => {
    if (!selected) return;
    setRunning(true);
    setSnapshot(null);
    try {
      const snap = await reportApi.run({ code: selected.code, params });
      setSnapshot(snap);
      if (snap?.status === 'queued' || snap?.status === 'running') {
        showToast('Report queued…', 'info');
        pollSnapshot(snap.id);
      } else {
        setRunning(false);
      }
    } catch (err) {
      showToast(err.message || 'Failed to run report.', 'danger');
      setRunning(false);
    }
  }, [selected, params, pollSnapshot]);

  const exportSnapshot = useCallback(async (id, fmt) => {
    try {
      if (fmt === 'pdf') {
        reportApi.openPdf(id);
        return;
      }
      const blob = await reportApi.exportBlob(id, fmt);
      downloadBlob(blob, `${selected?.code || 'report'}_${id}.${fmt}`);
    } catch (err) {
      showToast(err.message || 'Export failed.', 'danger');
    }
  }, [selected?.code]);

  const grouped = useMemo(() => {
    const g = {};
    catalogue.forEach((r) => {
      (g[r.category] = g[r.category] || []).push(r);
    });
    return g;
  }, [catalogue]);

  const setParam = (k, v) => setParams((p) => ({ ...p, [k]: v }));

  const schemaFields = useMemo(() => {
    const rank = (name) => {
      const i = PARAM_ORDER.indexOf(name);
      return i === -1 ? PARAM_ORDER.length : i;
    };
    return Object.entries(schema?.params_schema || {}).sort(
      ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b)
    );
  }, [schema]);

  const done = snapshot?.status === 'done';
  const formats = selected?.output_formats || ['json', 'csv'];

  return (
    <ReportExplorerFrame
      title="Planning Report Catalogue"
      subtitle="Run declarative planning, progress, financial and forecast reports"
      icon="solar:document-text-broken"
      badge={catalogue.length ? `${catalogue.length} reports` : undefined}
      onRefresh={companyId ? refetchCatalogue : undefined}
      refreshing={loadingCat}
      error={catError}
      onRetry={refetchCatalogue}
      empty={!companyId}
      emptyTitle="Select a company"
      emptyMessage="Select a company above to browse planning reports."
      activeFilterCount={(category ? 1 : 0) + (search ? 1 : 0)}
      onResetFilters={() => {
        setCategory('');
        setSearch('');
      }}
      filters={
        <Row className="g-2">
          <Col md={4}>
            <GlobalDropdown
              options={REPORT_CATEGORIES.filter((c) => c.value !== '')}
              value={category || null}
              onChange={(val) => setCategory(val ?? '')}
              placeholder="All Categories"
              showLabel={false}
              isClearable
              searchable={false}
              size="sm"
            />
          </Col>
          <Col md={5}>
            <Form.Control
              size="sm"
              placeholder="Search reports…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Col>
        </Row>
      }
    >
      <Row>
        <Col lg={4}>
          {loadingCat ? (
            <div className="text-center py-4 text-muted">
              <Spinner animation="border" size="sm" />
            </div>
          ) : catalogue.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No reports available. (Reports filter to those you can run — pick a company you have
              report access to.)
            </InfoAlert>
          ) : (
            <div style={{ maxHeight: 520, overflow: 'auto' }} className="d-flex flex-column gap-2">
              {Object.entries(grouped).map(([cat, reps]) => (
                <div key={cat}>
                  <div
                    className="text-muted text-uppercase fw-semibold mb-1"
                    style={{ fontSize: '0.62rem' }}
                  >
                    {TITLE(cat)}
                  </div>
                  <div className="d-flex flex-column gap-1">
                    {reps.map((rep) => (
                      <Card
                        key={rep.code}
                        className={`border ${selected?.code === rep.code ? 'border-primary' : ''}`}
                        role="button"
                        onClick={() => selectReport(rep)}
                      >
                        <CardBody className="p-2 px-3">
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <span className="fs-13 fw-medium">{rep.title}</span>
                            {!rep.is_active && <Badge bg="secondary">soon</Badge>}
                          </div>
                          {rep.description && (
                            <div className="text-muted small text-truncate">{rep.description}</div>
                          )}
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Col>

        <Col lg={8}>
          {!selected ? (
            <InfoAlert variant="info" className="mb-0">
              Select a report to set parameters and run.
            </InfoAlert>
          ) : (
            <>
              <Card className="border mb-3">
                <CardBody>
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                    <h6 className="mb-0 fw-semibold">{selected.title}</h6>
                  </div>
                  {loadingSchema || !schema ? (
                    <div className="text-muted small">
                      <Spinner animation="border" size="sm" className="me-2" />
                      Loading parameters…
                    </div>
                  ) : (
                    <>
                      <Row className="g-2">
                        {schemaFields.length === 0 && (
                          <Col xs={12}>
                            <span className="text-muted small">No parameters required.</span>
                          </Col>
                        )}
                        {schemaFields.map(([name, spec]) => {
                          const type = (spec?.type || 'string').toLowerCase();
                          const label = spec?.label || TITLE(name);
                          const required = !!spec?.required;
                          if (name === 'company_id') return null;
                          return (
                            <Col md={6} key={name}>
                              <Form.Label className="mb-1 small">
                                {label}
                                {required && <span className="text-danger"> *</span>}
                              </Form.Label>
                              {Array.isArray(spec?.choices) ? (
                                <GlobalDropdown
                                  options={spec.choices.map((c) =>
                                    typeof c === 'object' && c !== null
                                      ? { value: c.value ?? '', label: String(c.label ?? c.value ?? '') }
                                      : { value: c, label: String(c) }
                                  )}
                                  value={params[name] ?? null}
                                  onChange={(val) => setParam(name, val ?? '')}
                                  placeholder="Select…"
                                  showLabel={false}
                                  isClearable
                                  size="sm"
                                />
                              ) : (
                                <Form.Control
                                  size="sm"
                                  type={
                                    type === 'date'
                                      ? 'date'
                                      : type === 'number' || type === 'integer'
                                      ? 'number'
                                      : 'text'
                                  }
                                  value={params[name] ?? ''}
                                  onChange={(e) => setParam(name, e.target.value)}
                                />
                              )}
                            </Col>
                          );
                        })}
                      </Row>
                      <div className="d-flex justify-content-end mt-3">
                        <AppButton
                          variant="primary"
                          size="sm"
                          icon="solar:play-broken"
                          loading={running}
                          disabled={!selected.is_active}
                          onClick={run}
                        >
                          Run Report
                        </AppButton>
                      </div>
                    </>
                  )}
                </CardBody>
              </Card>

              {snapshot && (
                <Card className="border">
                  <CardBody>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <h6 className="mb-0 fw-semibold">Result</h6>
                        <StatusBadge value={snapshot.status} />
                        {snapshot.row_count != null && done && (
                          <span className="text-muted small">{snapshot.row_count} rows</span>
                        )}
                        {snapshot.duration_ms != null && (
                          <span className="text-muted small">· {snapshot.duration_ms} ms</span>
                        )}
                      </div>
                      {done && (
                        <div className="d-flex align-items-center gap-1">
                          {formats.map((fmt) => (
                            <AppButton
                              key={fmt}
                              variant="soft-secondary"
                              size="sm"
                              className="text-uppercase"
                              onClick={() => exportSnapshot(snapshot.id, fmt)}
                            >
                              {fmt}
                            </AppButton>
                          ))}
                        </div>
                      )}
                    </div>
                    {snapshot.status === 'queued' || snapshot.status === 'running' ? (
                      <InfoAlert variant="warning" className="mb-0">
                        <Spinner animation="border" size="sm" className="me-2" />
                        Running… results appear here when ready.
                      </InfoAlert>
                    ) : snapshot.status === 'failed' ? (
                      <InfoAlert variant="danger" className="mb-0">
                        {snapshot.error || 'Report failed.'}
                      </InfoAlert>
                    ) : (
                      <ResultTable result={snapshot.result_json} />
                    )}
                    {snapshot.generated_at && (
                      <div className="text-muted small mt-2">
                        Generated {formatDate(snapshot.generated_at)}
                      </div>
                    )}
                  </CardBody>
                </Card>
              )}
            </>
          )}
        </Col>
      </Row>
    </ReportExplorerFrame>
  );
};

export default ReportsView;
