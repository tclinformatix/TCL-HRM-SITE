'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col, Button, Card, CardBody, Table, Badge, Alert, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from '../utils/glReconciliationApi'
import { useChartTheme } from '../../warehouse-management/components/dashboard/dashboardHelpers'

/**
 * ControlAccountsTab — declares which GL accounts hold inventory value.
 *
 * This registry is what stops a re-pointed `ItemCategory.inventory_account` from
 * quietly taking its historical postings out of the reconciliation's field of view.
 * Accounts are deactivated, never deleted, so history stays reconcilable.
 */
const ControlAccountsTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions = {} }) => {
  const { cardBg, borderColor } = useChartTheme()
  const [accounts, setAccounts] = useState([])
  const [unregistered, setUnregistered] = useState([])
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    if (!companyId) {
      setAccounts([])
      setUnregistered([])
      return
    }
    setLoading(true)
    try {
      const [registered, missing] = await Promise.all([
        glReconciliationApi.listControlAccounts(companyId),
        glReconciliationApi.listUnregisteredAccounts(companyId),
      ])
      setAccounts(registered?.results || [])
      setUnregistered(missing?.results || [])
    } catch (e) {
      showToast(e.message || 'Failed to load control accounts.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => {
    load()
  }, [load])

  const seed = async () => {
    setLoading(true)
    try {
      const res = await glReconciliationApi.seedControlAccounts(companyId)
      const created = res?.data?.created?.length || 0
      showToast(created ? `Registered ${created} account(s).` : 'Nothing new to register.', 'success')
      await load()
    } catch (e) {
      showToast(e.message || 'Seeding failed.', 'danger')
    } finally {
      setLoading(false)
    }
  }

  const registerOne = async (account) => {
    setBusyId(account.id)
    try {
      await glReconciliationApi.createControlAccount({
        company: companyId,
        account: account.id,
        is_active: true,
      })
      showToast(`${account.code} registered.`, 'success')
      await load()
    } catch (e) {
      showToast(e.message || 'Failed to register the account.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  const toggleActive = async (row) => {
    setBusyId(row.id)
    try {
      await glReconciliationApi.updateControlAccount(row.id, { is_active: !row.is_active })
      await load()
    } catch (e) {
      showToast(e.message || 'Failed to update the account.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown
              className="w-100"
              options={companyOptions}
              value={companyId}
              label="Company"
              required
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company…"
              showIcon={false}
            />
          </Col>
          {uiPermissions?.create && (
            <Col xs={12} sm={6} md={4}>
              <Button variant="soft-primary" className="rounded-3 w-100" onClick={seed} disabled={!companyId || loading}>
                <IconifyIcon icon="solar:magic-stick-3-broken" className="fs-16 me-1" />
                Discover from configuration &amp; history
              </Button>
            </Col>
          )}
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to manage its control accounts.</div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {unregistered.length > 0 && (
            <Alert variant="soft-warning" className="border-0">
              <div className="fw-bold mb-1 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-18" />
                {unregistered.length} account(s) hold inventory value but are not registered
              </div>
              <div className="fs-12 mb-2">
                Their balances sit outside the reconciliation, so any value on them shows up as an unexplained gap. Register them to bring them into
                scope.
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
                        {uiPermissions?.create && (
                          <Button
                            size="sm"
                            variant="soft-primary"
                            className="rounded-3 py-0 px-2 fs-11"
                            onClick={() => registerOne(a)}
                            disabled={busyId === a.id}>
                            Register
                          </Button>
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
                          <Badge
                            bg={row.auto_registered ? 'soft-info' : 'soft-secondary'}
                            text={row.auto_registered ? 'info' : 'secondary'}
                            className="fw-semibold">
                            {row.auto_registered ? 'Discovered' : 'Declared'}
                          </Badge>
                        </td>
                        <td className="text-center">
                          <Form.Check
                            type="switch"
                            checked={row.is_active}
                            disabled={!uiPermissions?.update || busyId === row.id}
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
  )
}

export default ControlAccountsTab
