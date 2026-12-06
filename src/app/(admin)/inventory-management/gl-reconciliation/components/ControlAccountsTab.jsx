'use client';

import { useCallback, useState } from 'react';
import { Alert, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppBadge,
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import { useChartTheme } from '../../warehouse-management/components/dashboard/dashboardHelpers';

export function ControlAccountsTab() {
  const { cardBg, borderColor } = useChartTheme();
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(GL_RECONCILIATION_CONFIG, ['view', 'create', 'update']);
  const { companyId, handleCompanyChange } = useCompanySolver(glReconciliationApi.getUtils, {
    autoSelectFirst: true,
    syncUrl: true,
    urlKey: 'company_id',
  });

  const [busyId, setBusyId] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const { data: registeredData, isLoading: regLoading } = useQuery({
    queryKey: ['gl-control-accounts', companyId],
    queryFn: () => glReconciliationApi.listControlAccounts(companyId),
    enabled: Boolean(companyId),
  });

  const { data: unregisteredData, isLoading: unregLoading } = useQuery({
    queryKey: ['gl-unregistered-accounts', companyId],
    queryFn: () => glReconciliationApi.listUnregisteredAccounts(companyId),
    enabled: Boolean(companyId),
  });

  const accounts = registeredData?.results || [];
  const unregistered = unregisteredData?.results || [];
  const loading = regLoading || unregLoading || seeding;

  const invalidateAccounts = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['gl-control-accounts', companyId] }),
      queryClient.invalidateQueries({ queryKey: ['gl-unregistered-accounts', companyId] }),
    ]);
  }, [queryClient, companyId]);

  const seed = async () => {
    setSeeding(true);
    try {
      const res = await glReconciliationApi.seedControlAccounts(companyId);
      const created = res?.data?.created?.length || 0;
      showToast(
        created ? `Registered ${created} account(s).` : 'Nothing new to register.',
        'success'
      );
      await invalidateAccounts();
    } catch (e) {
      showToast(e?.message || 'Seeding failed.', 'danger');
    } finally {
      setSeeding(false);
    }
  };

  const registerOne = async (account) => {
    setBusyId(account.id);
    try {
      await glReconciliationApi.createControlAccount({
        company: companyId,
        account: account.id,
        is_active: true,
      });
      showToast(`${account.code} registered.`, 'success');
      await invalidateAccounts();
    } catch (e) {
      showToast(e?.message || 'Failed to register the account.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (row) => {
    setBusyId(row.id);
    try {
      await glReconciliationApi.updateControlAccount(row.id, { is_active: !row.is_active });
      await invalidateAccounts();
    } catch (e) {
      showToast(e?.message || 'Failed to update the account.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="px-3 pb-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} className="d-flex">
            <GlobalDropdown
              className="w-100"
              type="company"
              utilsApi={glReconciliationApi.getUtils}
              value={companyId}
              onChange={(e) => handleCompanyChange(e.target.value)}
              label="Company"
              placeholder="Select company…"
            />
          </Col>

          {can?.create && (
            <Col xs={12} sm={6} md={4}>
              <AppButton
                variant="soft-primary"
                className="rounded-3 w-100"
                onClick={seed}
                disabled={!companyId || loading}
              >
                <IconifyIcon icon="solar:magic-stick-3-broken" className="fs-16 me-1" />
                Discover from configuration &amp; history
              </AppButton>
            </Col>
          )}
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">
          Select a company to manage its control accounts.
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {unregistered.length > 0 && (
            <Alert variant="soft-warning" className="border-0">
              <div className="fw-bold mb-1 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-18" />
                {unregistered.length} account(s) hold inventory value but are not registered
              </div>
              <div className="fs-12 mb-2">
                Their balances sit outside the reconciliation, so any value on them shows up as an
                unexplained gap. Register them to bring them into scope.
              </div>
              <Table size="sm" className="mb-0 fs-12">
                <tbody>
                  {unregistered.map((a) => (
                    <tr key={a.id}>
                      <td className="font-monospace" style={{ width: 110 }}>
                        {a.code}
                      </td>
                      <td>{a.name}</td>
                      <td className="text-end" style={{ width: 120 }}>
                        {can?.create && (
                          <AppButton
                            size="sm"
                            variant="soft-primary"
                            className="rounded-3 py-0 px-2 fs-11"
                            onClick={() => registerOne(a)}
                            disabled={busyId === a.id}
                          >
                            Register
                          </AppButton>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Alert>
          )}

          <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
            <CardBody className="p-3 p-md-4">
              <h5 className="fw-bold text-dark mb-3" style={{ fontFamily: 'Outfit, sans-serif' }}>
                Registered control accounts
              </h5>
              <Table responsive className="align-middle mb-0">
                <thead>
                  <tr className="text-muted fs-11 text-uppercase border-bottom">
                    <th>Code</th>
                    <th>Account</th>
                    <th>Source</th>
                    <th className="text-center">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        No control accounts registered yet — run discovery above.
                      </td>
                    </tr>
                  ) : (
                    accounts.map((row) => (
                      <tr key={row.id}>
                        <td className="font-monospace text-secondary">{row.account_code}</td>
                        <td className="text-dark">{row.account_name}</td>
                        <td>
                          <AppBadge
                            variant={row.auto_registered ? 'soft-info' : 'soft-secondary'}
                            size="sm"
                          >
                            {row.auto_registered ? 'Discovered' : 'Declared'}
                          </AppBadge>
                        </td>
                        <td className="text-center">
                          <Form.Check
                            type="switch"
                            checked={Boolean(row.is_active)}
                            disabled={!can?.update || busyId === row.id}
                            onChange={() => toggleActive(row)}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

export default ControlAccountsTab;
