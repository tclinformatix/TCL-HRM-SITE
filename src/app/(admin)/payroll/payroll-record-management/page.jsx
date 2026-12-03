'use client';

import React, { useMemo, useState } from 'react';
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Col,
  Form,
  InputGroup,
  Row,
  Spinner,
} from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  PaginationBar,
  StatusBadge,
  UniversalSearchableDropdown,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import useServerList from '@/hooks/useServerList';
import { formatCurrency } from '@/utils/numberFormatter';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from './config/module.config';
import { payrollRecordApi } from './utils/payrollRecordApi';
import ExportPayrollRecordModal from './modals/ExportPayrollRecordModal';
import RunRecordsModal from './modals/RunRecordsModal';
import PayrollRecordDetailModal from './modals/PayrollRecordDetailModal';

const formatBdt = (amount) => `৳${formatCurrency(amount || 0)}`;

export default function PayrollRecordManagementPage() {
  const router = useRouter();
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYROLL_RECORD_MANAGEMENT_CONFIG
  );
  const { can: disbursementCan } = usePayrollDisbursementPermissions();

  const [companyId, setCompanyId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
  const [detailRecordId, setDetailRecordId] = useState(null);

  const recordsModal = useModal();
  const exportModal = useModal();
  const detailModal = useModal();

  const { data: companies = [], isLoading: loadingCompanies } = useQuery({
    queryKey: ['payroll-record-management', 'companies'],
    queryFn: async () => {
      const data = await payrollRecordApi.getCompanies();
      return Array.isArray(data) ? data : data?.results || [];
    },
    enabled: Boolean(can.view && !permissionsLoading),
    staleTime: 5 * 60 * 1000,
  });

  const { data: locations = [], isLoading: loadingLocations } = useQuery({
    queryKey: ['payroll-record-management', 'locations'],
    queryFn: async () => {
      const data = await payrollRecordApi.getLocations();
      return Array.isArray(data) ? data : data?.results || [];
    },
    enabled: Boolean(can.view && !permissionsLoading),
    staleTime: 5 * 60 * 1000,
  });

  const runList = useServerList(payrollRecordApi.runs, {
    params: { company_id: companyId, location_id: locationId },
    pageSize: 15,
    enabled: Boolean(can.view && !permissionsLoading),
    onError: (err) => showToast(err?.message || 'Failed to fetch payroll runs.', 'danger'),
  });

  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        value: String(c.id),
        label: c.name || c.company_name || `Company #${c.id}`,
      })),
    [companies]
  );

  const filteredLocationOptions = useMemo(
    () =>
      locations
        .filter((loc) => !companyId || String(loc.company) === String(companyId))
        .map((loc) => ({
          value: String(loc.id),
          label: loc.name || loc.location_name || `Location #${loc.id}`,
        })),
    [locations, companyId]
  );

  const handleCompanyChange = (e) => {
    const next = e?.target?.value ?? '';
    setCompanyId(next);
    setLocationId('');
  };

  const runs = runList.rows;

  return (
    <ModuleGuard
      config={PAYROLL_RECORD_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || loadingCompanies || loadingLocations}
    >
      <PageTitle title={PAYROLL_RECORD_MANAGEMENT_CONFIG.title} />

      <Row>
        <Col xl={12}>
          <Card>
            <CardHeader>
              <div className="d-flex justify-content-between align-items-center">
                <CardTitle as="h4" className="mb-0">
                  Payroll Runs
                </CardTitle>
              </div>

              <Row className="g-3 mt-2">
                {companyOptions.length > 1 && (
                  <Col md={3}>
                    <UniversalSearchableDropdown
                      label="Company"
                      name="companyId"
                      value={companyId}
                      options={companyOptions}
                      onChange={handleCompanyChange}
                      placeholder="All Companies"
                      showIcon={false}
                      isClearable
                    />
                  </Col>
                )}

                <Col md={companyOptions.length > 1 ? 3 : 4}>
                  <UniversalSearchableDropdown
                    label="Location"
                    name="locationId"
                    value={locationId}
                    options={filteredLocationOptions}
                    onChange={(e) => setLocationId(e?.target?.value ?? '')}
                    placeholder="All Locations"
                    showIcon={false}
                    isClearable
                    disabled={companyOptions.length > 1 && !companyId}
                  />
                </Col>

                <Col md={companyOptions.length > 1 ? 6 : 8}>
                  <Form.Group>
                    <Form.Label className="fs-12 text-muted fw-semibold">Search</Form.Label>
                    <InputGroup>
                      <InputGroup.Text>
                        <IconifyIcon icon="solar:magnifer-broken" />
                      </InputGroup.Text>
                      <Form.Control
                        type="text"
                        placeholder="Search payroll runs..."
                        value={runList.search}
                        onChange={(e) => runList.setSearch(e.target.value)}
                      />
                    </InputGroup>
                  </Form.Group>
                </Col>
              </Row>
            </CardHeader>

            <CardBody>
              {runList.loading && runs.length === 0 ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                </div>
              ) : runs.length === 0 ? (
                <div className="text-center py-5">
                  <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                  <h5 className="text-muted">No Payroll Runs Found</h5>
                  <p className="text-muted">
                    {runList.search
                      ? 'Try adjusting your search criteria.'
                      : 'No payroll runs match your current filters.'}
                  </p>
                </div>
              ) : (
                <>
                  <Row className="g-3">
                    {runs.map((run) => (
                      <Col md={6} lg={4} key={run.id}>
                        <Card className="border h-100">
                          <CardBody>
                            <div className="d-flex justify-content-between align-items-start mb-3">
                              <div className="flex-grow-1">
                                <h5 className="mb-1">{run.run_name}</h5>
                                <p className="text-muted mb-2 small">{run.company_name}</p>
                                <StatusBadge
                                  value={run.status?.toLowerCase()}
                                  status_display={run.status_display}
                                />
                              </div>
                            </div>

                            <div className="mb-3">
                              <div className="d-flex justify-content-between mb-2">
                                <small className="text-muted">Fiscal Period:</small>
                                <small className="fw-medium">{run.pay_period_name}</small>
                              </div>
                              <div className="d-flex justify-content-between mb-2">
                                <small className="text-muted">Locations:</small>
                                <small className="fw-medium text-end">
                                  {run.location_names ||
                                    run.locations
                                      ?.map((l) => l.name || l.location_name)
                                      .filter(Boolean)
                                      .join(', ') ||
                                    '—'}
                                </small>
                              </div>
                              <div className="d-flex justify-content-between mb-2">
                                <small className="text-muted">Employees:</small>
                                <small className="fw-medium">{run.total_employees || 0}</small>
                              </div>
                              <div className="d-flex justify-content-between">
                                <small className="text-muted">Total Net Pay:</small>
                                <small className="fw-medium text-primary font-monospace">
                                  {formatBdt(run.total_net_pay || 0)}
                                </small>
                              </div>
                            </div>

                            {run.status !== 'DRAFT' && (
                              <div className="d-flex gap-2">
                                <AppButton
                                  variant="primary"
                                  size="sm"
                                  className="flex-grow-1"
                                  icon="solar:eye-broken"
                                  onClick={() => {
                                    setSelectedPayrollRun(run);
                                    recordsModal.show();
                                  }}
                                >
                                  View
                                </AppButton>
                                {can.export && (
                                  <AppButton
                                    variant="success"
                                    size="sm"
                                    className="flex-grow-1"
                                    icon="solar:download-broken"
                                    onClick={() => {
                                      setSelectedPayrollRun(run);
                                      exportModal.show();
                                    }}
                                  >
                                    Export
                                  </AppButton>
                                )}
                                {run.status === 'APPROVED' && disbursementCan.markAsPay && (
                                  <AppButton
                                    variant="outline-primary"
                                    size="sm"
                                    className="flex-grow-1"
                                    icon="solar:card-send-broken"
                                    onClick={() =>
                                      router.push(
                                        `/payroll/payroll-disbursement/${run.id}?company_id=${run.company}`
                                      )
                                    }
                                  >
                                    Disburse
                                  </AppButton>
                                )}
                              </div>
                            )}
                          </CardBody>
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  {runList.pagination.totalPage > 1 && (
                    <div className="mt-4">
                      <PaginationBar
                        info={runList.pagination}
                        onPage={runList.setPage}
                        pageSize={runList.pageSize}
                        onPageSizeChange={runList.setPageSize}
                        pageSizeOptions={[15, 30, 60]}
                      />
                    </div>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RunRecordsModal
        show={recordsModal.open}
        onHide={recordsModal.hide}
        payrollRun={selectedPayrollRun}
        canExport={can.export}
        onOpenExport={(run) => {
          setSelectedPayrollRun(run);
          exportModal.show();
        }}
        onViewRecord={(recordId) => {
          setDetailRecordId(recordId);
          detailModal.show();
        }}
      />

      <ExportPayrollRecordModal
        show={exportModal.open}
        onHide={exportModal.hide}
        payrollRun={selectedPayrollRun}
        canExport={can.export}
      />

      <PayrollRecordDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide();
          setDetailRecordId(null);
        }}
        recordId={detailRecordId}
      />
    </ModuleGuard>
  );
}
