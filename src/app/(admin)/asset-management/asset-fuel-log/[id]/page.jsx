'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Form, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetFuelLogApi } from '../utils/assetFuelLogApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'

const FUEL_TYPE_OPTIONS = [
  {
 value: 'GASOLINE_PETROL',
label: 'Gasoline / Petrol' 
},
  {
 value: 'DIESEL',
label: 'Diesel' 
},
  {
 value: 'KEROSINE',
label: 'Kerosene' 
},
  {
 value: 'LPG',
label: 'Liquid Petroleum Gas (LPG)' 
},
  {
 value: 'CNG',
label: 'Compressed Natural Gas (CNG)' 
},
  {
 value: 'BIODIESEL',
label: 'Bio-Diesel' 
},
  {
 value: 'HYDROGEN',
label: 'Hydrogen Fuel' 
},
  {
 value: 'COAL',
label: 'Coal' 
},
  {
 value: 'WOOD',
label: 'Wood' 
},
  {
 value: 'ELECTRICITY',
label: 'Electricity' 
},
]

const FUEL_UNIT_OPTIONS = [
  {
 value: 'LTR',
label: 'Ltr' 
},
  {
 value: 'GAL',
label: 'Gallons' 
},
  {
 value: 'BBL',
label: 'Barrels (BBL)' 
},
  {
 value: 'CFT',
label: 'CFT' 
},
  {
 value: 'KG',
label: 'Kilograms (KG)' 
},
  {
 value: 'KWH',
label: 'KWh' 
},
]

const AssetFuelLogDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const logId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('asset-fuel-log')

  const [log, setLog] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    fuel_date: '',
    fuel_type: 'GASOLINE_PETROL',
    quantity: '',
    unit: 'LTR',
    rate_per_unit: '',
    slip_no: '',
    notes: '',
  })

  const loadData = useCallback(async () => {
    if (!logId) return

    setPageLoading(true)
    try {
      const details = await assetFuelLogApi.getById(logId)
      setLog(details)
      setFormData({
        fuel_date: details?.fuel_date || '',
        fuel_type: details?.fuel_type || 'GASOLINE_PETROL',
        quantity: String(details?.quantity || ''),
        unit: details?.unit || 'LTR',
        rate_per_unit: String(details?.rate_per_unit || ''),
        slip_no: details?.slip_no || '',
        notes: details?.notes || '',
      })
    } catch (err) {
      showToast(err?.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [logId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (log) {
      setFormData({
        fuel_date: log.fuel_date || '',
        fuel_type: log.fuel_type || 'GASOLINE_PETROL',
        quantity: String(log.quantity || ''),
        unit: log.unit || 'LTR',
        rate_per_unit: String(log.rate_per_unit || ''),
        slip_no: log.slip_no || '',
        notes: log.notes || '',
      })
    }
  }, [log])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSave = useCallback(async () => {
    if (!logId) return

    if (!formData.fuel_date) {
      showToast('Fuel Date is required.', 'danger')
      return
    }

    if (!formData.fuel_type) {
      showToast('Fuel Type is required.', 'danger')
      return
    }

    const qtyNum = ceilTo3Decimals(formData.quantity)
    if (isNaN(qtyNum) || formData.quantity === '') {
      showToast('A valid numeric Quantity is required.', 'danger')
      return
    }
    if (qtyNum <= 0) {
      showToast('Quantity must be greater than zero.', 'danger')
      return
    }

    if (!formData.unit) {
      showToast('Unit is required.', 'danger')
      return
    }

    const rateNum = ceilTo3Decimals(formData.rate_per_unit)
    if (isNaN(rateNum) || formData.rate_per_unit === '') {
      showToast('A valid numeric Rate Per Unit is required.', 'danger')
      return
    }
    if (rateNum <= 0) {
      showToast('Rate Per Unit must be greater than zero.', 'danger')
      return
    }

    if (!formData.slip_no.trim()) {
      showToast('Slip No is required.', 'danger')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        fuel_date: formData.fuel_date,
        fuel_type: formData.fuel_type,
        quantity: qtyNum,
        unit: formData.unit,
        rate_per_unit: rateNum,
        slip_no: formData.slip_no.trim(),
        notes: formData.notes.trim(),
      }

      const result = await assetFuelLogApi.update(logId, payload)
      setLog(result)
      showToast('Fuel log updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update fuel log.', 'danger')
    } finally {
      setUpdating(false)
    }
  }, [logId, formData])

  const handleDeleteSuccess = useCallback(() => {
    router.push(`/asset-management/asset-fuel-log?company=${companyQueryId}`)
  }, [companyQueryId, router])

  const fuelTypeDisplay = useMemo(() => {
    if (!log?.fuel_type) return '—'
    const found = FUEL_TYPE_OPTIONS.find((opt) => opt.value === log.fuel_type)
    return found ? found.label : log.fuel_type
  }, [log?.fuel_type])

  const fuelUnitDisplay = useMemo(() => {
    if (!log?.unit) return '—'
    const found = FUEL_UNIT_OPTIONS.find((opt) => opt.value === log.unit)
    return found ? found.label : log.unit
  }, [log?.unit])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Fuel Log Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-fuel-log" requiredAction="view">
      <>
        <PageTitle title="Fuel Log Details" />

        <DetailsPageHeader
          record={log}
          can={can}
          api={assetFuelLogApi}
          modelName="Fuel Log"
          title={log?.asset_name ? `${log.asset_name} (${log.asset_code})` : (log?.asset_code || 'Fuel Log')}
          onBack={() => router.push(`/asset-management/asset-fuel-log?company=${companyQueryId}`)}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={can.update}
          canDelete={can.delete && log?.can_delete === true}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitEdit={handleSave}
          onCancelEdit={handleCancelEdit}
          submitting={updating}
          showHistory={true}
          historyFetchData={() => assetFuelLogApi.getHistory(logId)}
        />

        <DetailsCard title="Fuel Log Details" isEditing={editMode} editContent={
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
                label="Fuel Date"
                required
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={formData.fuel_date}
                onChange={(e) => handleChange('fuel_date', e.target.value)}
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField label="Fuel Type" required xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  options={FUEL_TYPE_OPTIONS}
                  value={formData.fuel_type}
                  onChange={(e) => handleChange('fuel_type', e.target.value)}
                  placeholder="Select fuel type..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField label="Unit" required xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  options={FUEL_UNIT_OPTIONS}
                  value={formData.unit}
                  onChange={(e) => handleChange('unit', e.target.value)}
                  placeholder="Select unit..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField
                label="Quantity"
                required
                type="number"
                step="0.001"
                min="0.001"
                value={formData.quantity}
                onChange={(e) => handleChange('quantity', e.target.value)}
                placeholder="e.g. 12"
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Rate Per Unit"
                required
                type="number"
                step="0.001"
                min="0.001"
                value={formData.rate_per_unit}
                onChange={(e) => handleChange('rate_per_unit', e.target.value)}
                placeholder="e.g. 2.54"
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Slip No"
                required
                type="text"
                value={formData.slip_no}
                onChange={(e) => handleChange('slip_no', e.target.value)}
                placeholder="e.g. 123"
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Notes"
                as="textarea"
                rows={3}
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                placeholder="Enter remarks..."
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
          <DetailsField label="Slip No" value={log?.slip_no} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Fuel Date" value={log?.fuel_date ? new Date(log.fuel_date).toLocaleDateString('en-GB') : '—'} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Fuel Type" xl={3} lg={4} md={6} sm={12}>
            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
              {fuelTypeDisplay}
            </Badge>
          </DetailsField>
          <DetailsField label="Quantity" xl={3} lg={4} md={6} sm={12}>
            <span className="text-dark fw-bold font-monospace">
              {log?.quantity != null ? formatCeil3Decimals(log.quantity) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Unit" value={fuelUnitDisplay} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Rate Per Unit" xl={3} lg={4} md={6} sm={12}>
            <span className="text-dark font-monospace">
              {log?.rate_per_unit != null ? formatCeil3Decimals(log.rate_per_unit) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Total Cost" xl={3} lg={4} md={6} sm={12}>
            <span className="text-primary fw-bold font-monospace fs-15">
              {log?.total_cost != null ? formatCeil3Decimals(log.total_cost) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Supplier" value={log?.supplier} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Notes" xl={12} lg={12} md={12} sm={12}>
            <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
              {log?.notes || '—'}
            </p>
          </DetailsField>
        </DetailsCard>
      </>
    </PageAccessGuard>
  )
}

export default AssetFuelLogDetailsPage
