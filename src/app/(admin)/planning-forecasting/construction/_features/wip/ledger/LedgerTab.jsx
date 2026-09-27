'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Col, Row, Spinner, Table } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStrip from '@/components/planning/KpiStrip'
import { fmtMoney } from '@/components/planning/planningFormat'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import SmartTableSection from '@/components/table/SmartTableSection'
import useLedgerTableConfig from './hooks/useLedgerTableConfig'
import { showToast } from '@/utils/toast'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import { wipApi } from '../../../utils/wipApi'
import LedgerFilters from './components/LedgerFilters'

const LedgerTab = ({ project, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('wip')
  const { columns, actions } = useLedgerTableConfig()

  const dropdownConfig = useMemo(() => ({
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
    direction: {
      apiKey: 'static',
      responseKey: 'direction',
      queryParamKey: 'direction',
      label: 'Direction',
      valueKey: 'id',
      labelKey: 'name',
    },
    date_from: {
      queryParamKey: 'date_from',
      label: 'Date From',
    },
    date_to: {
      queryParamKey: 'date_to',
      label: 'Date To',
    },
  }), [companyId])

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(wipApi.wipReportUtils, dropdownConfig)

  // Synchronize parent tab project filter selection
  useEffect(() => {
    if (project !== undefined) {
      handleFilterChange('project_code', project)
    }
  }, [project, handleFilterChange])

  // Fetch Balances and Analytics
  const [balances, setBalances] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [balancesLoading, setBalancesLoading] = useState(false)

  const activeProjectCode = activeFilters.project_code

  const loadBalancesAndAnalytics = useCallback(async () => {
    if (!companyId) {
      setBalances([])
      setAnalytics(null)
      return
    }
    setBalancesLoading(true)
    try {
      const projCode = activeProjectCode || undefined
      const [b, a] = await Promise.all([
        wipApi.balances({
          company_id: companyId,
          project_code: projCode,
        }).catch(() => null),
        wipApi.analytics({
          company_id: companyId,
          project_code: projCode,
        }).catch(() => null),
      ])
      setBalances(b?.results || b || [])
      setAnalytics((a?.data || a)?.summary ? (a?.data || a) : a)
    } catch (err) {
      showToast(err.message || 'Failed to load WIP balances.', 'danger')
    } finally {
      setBalancesLoading(false)
    }
  }, [companyId, activeProjectCode])

  useEffect(() => {
    loadBalancesAndAnalytics()
  }, [loadBalancesAndAnalytics])

  // Fetch Ledger entries
  const {
    dataList: ledger,
    pagination,
    loading: ledgerLoading,
    apiError,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return wipApi.ledger({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
        direction: activeFlts.direction || undefined,
        date_from: activeFlts.date_from || undefined,
        date_to: activeFlts.date_to || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
        direction: activeFilters.direction || undefined,
        date_from: activeFilters.date_from || undefined,
        date_to: activeFilters.date_to || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load WIP ledger entries.',
    }
  )

  const summary = analytics?.summary || {}

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        <span>Verifying permissions...</span>
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="WIP Ledger" />
  }

  if (!companyId) {
    return (
      <InfoAlert variant="info" className="mb-0">
        Select a company first to view WIP ledger and balances.
      </InfoAlert>
    )
  }

  const showLoading = ledgerLoading || balancesLoading

  return (
    <>
      <LedgerFilters
        fields={fields}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
      />

      {apiError && (
        <InfoAlert variant="danger" className="my-3">
          {apiError.message || 'Failed to load WIP ledger entries.'}
        </InfoAlert>
      )}

      <KpiStrip
        className="mb-4"
        items={[
          {
            key: 'cap',
            label: 'Capitalised',
            value: fmtMoney(summary.total_capitalized_base || summary.total_capitalized || 0),
            sub: 'Cost held in WIP',
            icon: 'solar:import-broken',
            variant: 'primary',
          },
          {
            key: 'rel',
            label: 'Relieved',
            value: fmtMoney(summary.total_relieved_base || summary.total_relieved || 0),
            sub: 'Released to cost of sales',
            icon: 'solar:export-broken',
            variant: 'success',
          },
          {
            key: 'out',
            label: 'Outstanding',
            value: fmtMoney(summary.total_outstanding_base || summary.total_outstanding || 0),
            sub: 'Still sitting on the balance sheet',
            icon: 'solar:wallet-money-broken',
            variant: 'warning',
          },
          {
            key: 'pct',
            label: 'Relief',
            value: summary.relief_pct != null ? `${summary.relief_pct}%` : '—',
            sub: 'Share of WIP already relieved',
            icon: 'solar:pie-chart-2-broken',
            variant: 'info',
          },
        ]}
      />

      {showLoading && balances.length === 0 && ledger.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          <span>Loading WIP ledger and balances...</span>
        </div>
      ) : (
        <>
          <Card className="border mb-4">
            <Card.Header className="bg-light-subtle py-2 d-flex justify-content-between align-items-center">
              <span className="fw-semibold text-dark">Balances</span>
              {balancesLoading && <Spinner animation="border" size="sm" className="text-primary" />}
            </Card.Header>
            <Card.Body className="p-0">
              {balances.length === 0 ? (
                <div className="p-3 text-center text-muted">No WIP balances yet.</div>
              ) : (
                <Table responsive hover className="align-middle mb-0">
                  <thead className="bg-light-subtle">
                    <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                      <th className="ps-3">Project</th>
                      <th>Cost Center</th>
                      <th>Category</th>
                      <th className="text-end">Capitalised</th>
                      <th className="text-end">Relieved</th>
                      <th className="text-end pe-3">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((b, idx) => (
                      <tr key={b.id || idx}>
                        <td className="small ps-3 fw-medium text-dark">
                          {b.project_code || b.project__project_code || b.project_name || b.project__project_name || '—'}
                        </td>
                        <td className="small">{b.cost_center_name || '—'}</td>
                        <td className="small">{b.item_category_name || b.item_category__name || '—'}</td>
                        <td className="text-end font-monospace">{formatAmount(b.capitalized_base || b.capitalized || 0)}</td>
                        <td className="text-end font-monospace">{formatMoney(b.relieved_base || b.relieved || 0)}</td>
                        <td className="text-end font-monospace fw-semibold text-dark pe-3">
                          {formatMoney(b.outstanding_base || b.outstanding || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>

          <SmartTableSection
            label="Ledger"
            data={ledger}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={ledgerLoading}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
            onPageChange={handlePageChange}
            company={companyId}
            emptyText="No WIP entries yet."
            selectCompanyText="Select a company first to view WIP ledger."
          />
        </>
      )}
    </>
  )
}

export default LedgerTab
