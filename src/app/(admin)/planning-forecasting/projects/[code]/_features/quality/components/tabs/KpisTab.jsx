import { useCallback, useEffect, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStrip from '@/components/planning/KpiStrip'
import { fmtMoney } from '@/components/planning/planningFormat'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { showToast } from '@/utils/toast'
import { qualityKpiApi } from '../../qualityApi'
import useKpisTableConfig from '../../hooks/useKpisTableConfig'

const KpisTab = ({ projectCode, can }) => {
  const [computing, setComputing] = useState(false)

  const {
    pageNo: page,
    pageSize,
    patchUrl,
    activeFilters,
  } = useModuleFilters({
    filterKeys: [],
    defaultPageSize: 20,
  })

  const fetchKpisList = useCallback(
    (projCode, size, pageNum, filters = {}) => {
      return qualityKpiApi.fetch(projCode, {
        page: pageNum,
        page_size: size,
        ...filters,
      })
    },
    []
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(fetchKpisList)

  const load = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize, activeFilters)
    }
  }, [fetchList, projectCode, page, pageSize, activeFilters])

  useEffect(() => {
    load()
  }, [load])

  const compute = async () => {
    setComputing(true)
    try {
      await qualityKpiApi.compute({ project: projectCode })
      showToast('KPIs computed successfully.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Compute failed.', 'danger')
    } finally {
      setComputing(false)
    }
  }

  const latest = rows[0] || null
  const { columns, actions } = useKpisTableConfig()

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Quality KPIs (defect density, first-pass yield, cost of non-conformance).</span>
        {can.update && (
          <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={computing} onClick={compute}>
            Compute
          </AppButton>
        )}
      </div>
      {loading && rows.length === 0 ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : (
        <>
          {rows.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">
              No KPIs yet. Click Compute to generate the current snapshot.
            </InfoAlert>
          ) : (
            <>
              {latest && (
                <KpiStrip
                  className="mb-4"
                  items={[
                    {
                      key: 'noncost',
                      label: 'Cost of NC',
                      value: fmtMoney(latest.cost_of_nonconformance),
                      sub: 'Cost of non-conformance',
                      icon: 'solar:bill-cross-broken',
                      variant: 'danger',
                    },
                    {
                      key: 'density',
                      label: 'Defect density',
                      value: latest.defect_density ?? '—',
                      sub: 'Per unit of work',
                      icon: 'solar:bug-minimalistic-broken',
                      variant: 'warning',
                    },
                    {
                      key: 'fpy',
                      label: 'First pass yield',
                      value: `${latest.first_pass_yield}%`,
                      sub: 'Right the first time',
                      icon: 'solar:verified-check-broken',
                      variant: 'success',
                    },
                    {
                      key: 'inspection',
                      label: 'Inspection pass',
                      value: `${latest.inspection_pass_rate}%`,
                      sub: 'Checks that passed',
                      icon: 'solar:checklist-minimalistic-broken',
                      variant: 'info',
                    },
                    {
                      key: 'closure',
                      label: 'NCR / CAPA closed',
                      value: `${latest.ncr_closure_rate}% / ${latest.capa_closure_rate}%`,
                      sub: 'Raised issues closed out',
                      icon: 'solar:clipboard-check-broken',
                      variant: 'primary',
                    },
                    {
                      key: 'open',
                      label: 'Open def / NCR',
                      value: `${latest.open_defects} / ${latest.ncr_count}`,
                      sub: `${latest.critical_defects} critical · ${latest.rework_pct}% rework`,
                      icon: 'solar:shield-warning-broken',
                      variant: latest.critical_defects ? 'danger' : 'secondary',
                    },
                  ]}
                />
              )}

              <SmartTableSection
                title="KPIs List"
                hideSubHeader={true}
                data={rows}
                columns={columns}
                actions={actions}
                can={can}
                pagination={pagination}
                tableLoading={loading}
                pageSize={pageSize}
                onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                onPageChange={(p) => patchUrl({ page: String(p) })}
                company={projectCode}
                emptyText="No KPI snapshots found."
              />
            </>
          )}
        </>
      )}
    </>
  )
}

export default KpisTab
