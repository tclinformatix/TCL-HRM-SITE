import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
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
                <Row className="g-3 mb-4">
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Non-conformance Cost"
                      value={formatAmount(latest.cost_of_nonconformance)}
                      icon="solar:bill-cross-broken"
                      variant="danger"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Defect Density"
                      value={latest.defect_density}
                      sub="per KLOC"
                      icon="solar:bug-minimalistic-broken"
                      variant="warning"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="First Pass Yield"
                      value={`${latest.first_pass_yield}%`}
                      icon="solar:verified-check-broken"
                      variant="success"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Inspection Pass Rate"
                      value={`${latest.inspection_pass_rate}%`}
                      icon="solar:checklist-minimalistic-broken"
                      variant="info"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="NCR / CAPA Closure"
                      value={`${latest.ncr_closure_rate}% / ${latest.capa_closure_rate}%`}
                      icon="solar:clipboard-check-broken"
                      variant="primary"
                    />
                  </Col>
                  <Col xl={2} lg={4} sm={6}>
                    <KpiStat
                      label="Defects / NCRs"
                      value={`${latest.open_defects} / ${latest.ncr_count}`}
                      sub={`${latest.critical_defects} critical, ${latest.rework_pct}% rework`}
                      icon="solar:shield-warning-broken"
                      variant="secondary"
                    />
                  </Col>
                </Row>
              )}

              <SmartTableSection
                title="KPI Snapshots History"
                titleBadge={pagination.totalRecords || 0}
                hideSubHeader={true}
                data={rows}
                columns={columns}
                actions={actions}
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
