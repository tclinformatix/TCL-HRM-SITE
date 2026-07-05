'use client'

import React, { useState } from 'react'
import { Row, Col, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { forecastApi } from '../../utils/budgetApi'

export default function ForecastTab({
  budget,
  versionId,
  forecasts,
  latestForecast,
  reloadForecasts,
  can,
  openHistory,
}) {
  const [recomputing, setRecomputing] = useState(false)

  const handleRecompute = async () => {
    setRecomputing(true)
    try {
      await forecastApi.recompute({
        budget: budget.id,
        version: versionId,
      })
      showToast('Forecast recomputed.', 'success')
      reloadForecasts?.()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setRecomputing(false)
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
        {can.update && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:refresh-broken"
            loading={recomputing}
            onClick={handleRecompute}
          >
            Recompute (EAC)
          </AppButton>
        )}
        <ModelHistoryButton
          show={can.auditViewModel}
          size="sm"
          onClick={() => openHistory(() => forecastApi.modelHistory(), 'Rolling Forecast Model History')}
          title="View Forecast Model Audit History"
        />
      </div>
      {!latestForecast ? (
        <InfoAlert variant="info" className="mb-0">
          No rolling forecast yet. Recompute to estimate EAC from CPI.
        </InfoAlert>
      ) : (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} md={3}>
              <KpiStat
                label="BAC"
                value={formatAmount(latestForecast.bac_base || 0)}
                icon="solar:wallet-broken"
                variant="primary"
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label="Actual"
                value={formatAmount(latestForecast.actual_base || 0)}
                icon="solar:bill-list-broken"
                variant="info"
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label="CPI"
                value={latestForecast.cpi ?? '—'}
                icon="solar:speedometer-middle-broken"
                variant={Number(latestForecast.cpi) >= 1 ? 'success' : 'danger'}
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label="EAC"
                value={formatAmount(latestForecast.eac_base || 0)}
                icon="solar:compass-broken"
                variant="warning"
              />
            </Col>
          </Row>
          <Table responsive bordered hover className="align-middle mb-0">
            <thead className="bg-light-subtle">
              <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                <th>As of</th>
                <th>Method</th>
                <th className="text-end">BAC</th>
                <th className="text-end">EAC</th>
                <th className="text-end">ETC</th>
                <th className="text-end">CPI</th>
                {can.auditView && <th className="text-end" style={{ width: 100 }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {forecasts.map((f) => (
                <tr key={f.id}>
                  <td>{f.as_of_date}</td>
                  <td className="text-uppercase small">{f.method}</td>
                  <td className="text-end">{formatAmount(f.bac_base || 0)}</td>
                  <td className="text-end">{formatAmount(f.eac_base || 0)}</td>
                  <td className="text-end">{formatAmount(f.etc_base || 0)}</td>
                  <td className="text-end">{f.cpi ?? '—'}</td>
                  {can.auditView && (
                    <td className="text-end">
                      <AppButton
                        variant="soft-secondary"
                        size="xs"
                        icon="solar:history-broken"
                        onClick={() => openHistory(() => forecastApi.history(f.id), `Forecast History: ${f.as_of_date}`)}
                        title="View Forecast Audit History"
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </>
  )
}
