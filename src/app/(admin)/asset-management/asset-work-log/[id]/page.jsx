'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Form, Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetWorkLogApi } from '../utils/assetWorkLogApi'
import { assetMeterReadingApi } from '@/app/(admin)/asset-management/asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '@/app/(admin)/asset-management/asset-fuel-log/utils/assetFuelLogApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'

const AssetWorkLogDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const logId = params?.id
  const companyQueryId = searchParams.get('company') || ''
  // Paginated, server-searchable pickers (asset-work-log/utils keys)
  const pickerParams = { company_id: companyQueryId }
  const projectField = useUtilsOptions(assetWorkLogApi.getUtils, 'projects', {
    params: pickerParams,
enabled: !!companyQueryId,
    valueKey: 'project_code',
labelKey: 'project_name',
searchParam: 'project_search',
  })
  const costCenterField = useUtilsOptions(assetWorkLogApi.getUtils, 'cost_centers', {
    params: pickerParams,
enabled: !!companyQueryId,
    labelKey: 'cost_center_name',
searchParam: 'cost_center_search',
  })
  const operatorField = useUtilsOptions(assetWorkLogApi.getUtils, 'operators', {
    params: pickerParams,
enabled: !!companyQueryId,
    labelKey: (item) => item.operator_name || item.employee_full_name || `Operator ID: ${item.id}`,
    searchParam: 'employee_search',
  })

  const { loading: permissionsLoading, can } = useModulePermissions('asset-work-log')

  const [log, setLog] = useState(null)
  const [meterDetails, setMeterDetails] = useState(null)
  const [fuelDetails, setFuelDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Dropdown options loaded dynamically from utils for edit mode

  // Form State
  const [formData, setFormData] = useState({
    work_date: '',
    start_time: '',
    end_time: '',
    start_meter: '',
    end_meter: '',
    project: '',
    cost_center: '',
    operator: '',
    work_description: '',
    remarks: '',
  })

  const loadData = useCallback(async () => {
    if (!logId) return

    setPageLoading(true)
    try {
      const details = await assetWorkLogApi.getById(logId)
      setLog(details)
      setFormData({
        work_date: details?.work_date || '',
        start_time: details?.start_time || '',
        end_time: details?.end_time || '',
        start_meter: String(details?.start_meter || ''),
        end_meter: String(details?.end_meter || ''),
        project: details?.project ? String(details.project) : '',
        cost_center: details?.cost_center ? String(details.cost_center) : '',
        operator: details?.operator ? String(details.operator) : '',
        work_description: details?.work_description || '',
        remarks: details?.remarks || '',
      })

      // Fetch referenced records details
      if (details?.asset_meter_reading) {
        try {
          const mData = await assetMeterReadingApi.getById(details.asset_meter_reading)
          setMeterDetails(mData)
        } catch (err) {
          console.error('Failed to load referenced meter details', err)
        }
      } else {
        setMeterDetails(null)
      }

      if (details?.asset_fuel_reading) {
        try {
          const fData = await assetFuelLogApi.getById(details.asset_fuel_reading)
          setFuelDetails(fData)
        } catch (err) {
          console.error('Failed to load referenced fuel details', err)
        }
      } else {
        setFuelDetails(null)
      }

      // Fetch dynamic lookup drop-downs from utils
    } catch (err) {
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [logId, companyQueryId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (log) {
      setFormData({
        work_date: log.work_date || '',
        start_time: log.start_time || '',
        end_time: log.end_time || '',
        start_meter: String(log.start_meter || ''),
        end_meter: String(log.end_meter || ''),
        project: log.project ? String(log.project) : '',
        cost_center: log.cost_center ? String(log.cost_center) : '',
        operator: log.operator ? String(log.operator) : '',
        work_description: log.work_description || '',
        remarks: log.remarks || '',
      })
    }
  }, [log])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = useCallback(async () => {
    if (!logId) return

    if (!formData.work_date) {
      showToast('Work Date is required.', 'danger')
      return
    }

    if (!formData.start_time) {
      showToast('Start Time is required.', 'danger')
      return
    }

    if (!formData.end_time) {
      showToast('End Time is required.', 'danger')
      return
    }

    const startNum = ceilTo3Decimals(formData.start_meter)
    if (isNaN(startNum) || formData.start_meter === '') {
      showToast('A valid numeric Start Meter is required.', 'danger')
      return
    }

    const endNum = ceilTo3Decimals(formData.end_meter)
    if (isNaN(endNum) || formData.end_meter === '') {
      showToast('A valid numeric End Meter is required.', 'danger')
      return
    }

    if (endNum < startNum) {
      showToast('End Meter cannot be less than Start Meter.', 'danger')
      return
    }

    if (!formData.work_description.trim()) {
      showToast('Work Description is required.', 'danger')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        work_date: formData.work_date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        start_meter: startNum,
        end_meter: endNum,
        project: formData.project ? String(formData.project) : null,
        cost_center: formData.cost_center ? String(formData.cost_center) : null,
        operator: formData.operator ? String(formData.operator) : null,
        work_description: formData.work_description.trim(),
        remarks: formData.remarks.trim(),
      }

      const result = await assetWorkLogApi.update(logId, payload)
      setLog(result)
      showToast('Work log updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update work log.', 'danger')
    } finally {
      setUpdating(false)
    }
  }, [logId, formData])

  const handleDeleteSuccess = useCallback(() => {
    router.push(`/asset-management/asset-work-log?company=${companyQueryId}`)
  }, [companyQueryId, router])

  const projectDropdownOptions = projectField.options
  const costCenterDropdownOptions = costCenterField.options
  const operatorDropdownOptions = operatorField.options

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Work Log Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-work-log" requiredAction="view">
      <>
        <PageTitle title="Work Log Details" />

        <DetailsPageHeader
          record={log}
          can={can}
          api={assetWorkLogApi}
          modelName="Work Log"
          title={log?.asset_name ? `${log.asset_name} (${log.asset_code})` : (log?.asset_code || 'Work Log')}
          onBack={() => router.push(`/asset-management/asset-work-log?company=${companyQueryId}`)}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={can.update}
          canDelete={can.delete && log?.can_delete !== false}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitEdit={handleSave}
          onCancelEdit={handleCancelEdit}
          submitting={updating}
          showHistory={true}
          historyFetchData={() => assetWorkLogApi.getHistory(logId)}
        />

        <DetailsCard title="Work Log Details" isEditing={editMode} editContent={
          <Form onSubmit={handleSave}>
            <Row className="g-3">
              <DetailsFormField
                label="Asset Code"
                type="text"
                value={log?.asset_code || ''}
                disabled
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Asset Name"
                type="text"
                value={log?.asset_name || ''}
                disabled
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Work Date"
                required
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={formData.work_date}
                onChange={(e) => handleChange('work_date', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Start Time"
                required
                type="time"
                step="1"
                value={formData.start_time}
                onChange={(e) => handleChange('start_time', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="End Time"
                required
                type="time"
                step="1"
                value={formData.end_time}
                onChange={(e) => handleChange('end_time', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Start Meter"
                required
                type="number"
                step="0.001"
                min="0"
                value={formData.start_meter}
                onChange={(e) => handleChange('start_meter', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="End Meter"
                required
                type="number"
                step="0.001"
                min="0"
                value={formData.end_meter}
                onChange={(e) => handleChange('end_meter', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField label="Project" xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  {...projectField.dropdownProps}
                  options={projectDropdownOptions}
                  initialLabel={(log?.project_name) || null}
                  value={formData.project}
                  onChange={(e) => handleChange('project', e.target.value)}
                  placeholder="Select project..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField label="Cost Center" xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  {...costCenterField.dropdownProps}
                  options={costCenterDropdownOptions}
                  initialLabel={(log?.cost_center_name) || null}
                  value={formData.cost_center}
                  onChange={(e) => handleChange('cost_center', e.target.value)}
                  placeholder="Select cost center..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField label="Operator" xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  {...operatorField.dropdownProps}
                  options={operatorDropdownOptions}
                  value={formData.operator}
                  onChange={(e) => handleChange('operator', e.target.value)}
                  placeholder="Select operator..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField
                label="Work Description"
                required
                as="textarea"
                rows={2}
                value={formData.work_description}
                onChange={(e) => handleChange('work_description', e.target.value)}
                disabled={updating}
                xl={12} lg={12} md={12} sm={12}
              />
              <DetailsFormField
                label="Remarks"
                as="textarea"
                rows={2}
                value={formData.remarks}
                onChange={(e) => handleChange('remarks', e.target.value)}
                disabled={updating}
                xl={12} lg={12} md={12} sm={12}
              />
            </Row>
          </Form>
        }>
          <DetailsField label="Asset Code" xl={3} lg={4} md={6} sm={12}>
            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
              {log?.asset_code || '—'}
            </Badge>
          </DetailsField>
          <DetailsField label="Asset Name" value={log?.asset_name} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Work Date" value={log?.work_date ? new Date(log.work_date).toLocaleDateString('en-GB') : '—'} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Start Time" value={log?.start_time} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="End Time" value={log?.end_time} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Start Meter" xl={3} lg={4} md={6} sm={12}>
            <span className="text-dark font-monospace">
              {log?.start_meter != null ? formatCeil3Decimals(log.start_meter) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="End Meter" xl={3} lg={4} md={6} sm={12}>
            <span className="text-dark font-monospace">
              {log?.end_meter != null ? formatCeil3Decimals(log.end_meter) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Run Hours" xl={3} lg={4} md={6} sm={12}>
            <span className="text-primary fw-bold font-monospace fs-15">
              {log?.run_hours != null ? formatCeil3Decimals(log.run_hours) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Project" value={log?.project_name} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Cost Center" value={log?.cost_center_name} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Operator" value={log?.operator_name} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Meter Reading Ref ID" xl={3} lg={4} md={6} sm={12}>
            {log?.asset_meter_reading ? (
              <Badge bg="info" className="bg-opacity-10 text-info fw-normal font-monospace fs-12">
                ID: {log.asset_meter_reading}
              </Badge>
            ) : '—'}
          </DetailsField>
          <DetailsField label="Fuel Reading Ref ID" xl={3} lg={4} md={6} sm={12}>
            {log?.asset_fuel_reading ? (
              <Badge bg="warning" className="bg-opacity-10 text-warning fw-normal font-monospace fs-12">
                ID: {log.asset_fuel_reading}
              </Badge>
            ) : '—'}
          </DetailsField>
          <DetailsField label="Work Description" xl={12} lg={12} md={12} sm={12}>
            <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
              {log?.work_description || '—'}
            </p>
          </DetailsField>
          <DetailsField label="Remarks" xl={12} lg={12} md={12} sm={12}>
            <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
              {log?.remarks || '—'}
            </p>
          </DetailsField>
        </DetailsCard>

        {(meterDetails || fuelDetails) && (
          <Row className="mt-3 g-3">
            {meterDetails && (
              <Col xl={6}>
                <DetailsCard title={
                  <span className="text-primary d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:meter-broken" />
                    Linked Meter Reading
                  </span>
                }>
                  <DetailsField label="Meter Type" value={meterDetails.meter_type === 'HOUR_METER' ? 'Hour Meter' : meterDetails.meter_type === 'ODOMETER' ? 'Odometer' : meterDetails.meter_type} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Reading Value" xl={4} lg={4} md={6} sm={12}>
                    <span className="text-success fw-bold font-monospace fs-13">
                      {meterDetails.reading_value != null ? formatCeil3Decimals(meterDetails.reading_value) : '—'}
                    </span>
                  </DetailsField>
                  <DetailsField label="Source Note" value={meterDetails.source_note} xl={4} lg={4} md={12} sm={12} />
                </DetailsCard>
              </Col>
            )}

            {fuelDetails && (
              <Col xl={6}>
                <DetailsCard title={
                  <span className="text-warning d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:gas-station-broken" />
                    Linked Fuel Log
                  </span>
                }>
                  <DetailsField label="Fuel Date" value={fuelDetails.fuel_date ? new Date(fuelDetails.fuel_date).toLocaleDateString('en-GB') : '—'} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Fuel Type" value={fuelDetails.fuel_type} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Quantity" xl={4} lg={4} md={6} sm={12}>
                    <span className="text-primary fw-bold font-monospace fs-13">
                      {fuelDetails.quantity != null ? `${formatCeil3Decimals(fuelDetails.quantity)} ${fuelDetails.unit || ''}` : '—'}
                    </span>
                  </DetailsField>
                  <DetailsField label="Rate per Unit" xl={4} lg={4} md={6} sm={12}>
                    <span className="text-dark font-monospace fs-13">
                      {fuelDetails.rate_per_unit != null ? formatCeil3Decimals(fuelDetails.rate_per_unit) : '—'}
                    </span>
                  </DetailsField>
                  <DetailsField label="Supplier" value={fuelDetails.supplier_name || fuelDetails.supplier} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Slip No" value={fuelDetails.slip_no} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Notes" xl={12} lg={12} md={12} sm={12}>
                    <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {fuelDetails.notes || '—'}
                    </p>
                  </DetailsField>
                </DetailsCard>
              </Col>
            )}
          </Row>
        )}
      </>
    </PageAccessGuard>
  )
}

export default AssetWorkLogDetailsPage
