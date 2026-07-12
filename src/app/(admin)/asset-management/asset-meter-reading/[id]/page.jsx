'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Form, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-GB')
}

const METER_TYPE_OPTIONS = [
  {
 value: 'HOUR_METER',
label: 'Hour Meter' 
},
  {
 value: 'ODOMETER',
label: 'Odometer' 
},
]

const AssetMeterReadingDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const readingId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('asset-meter-reading')

  const [reading, setReading] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    meter_type: 'HOUR_METER',
    reading_value: '',
    source_note: '',
  })

  const loadData = useCallback(async () => {
    if (!readingId) return

    setPageLoading(true)
    try {
      const details = await assetMeterReadingApi.getById(readingId)
      setReading(details)
      setFormData({
        meter_type: details?.meter_type || 'HOUR_METER',
        reading_value: String(details?.reading_value || ''),
        source_note: details?.source_note || '',
      })
    } catch (err) {
      showToast(err?.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [readingId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (reading) {
      setFormData({
        meter_type: reading.meter_type || 'HOUR_METER',
        reading_value: String(reading.reading_value || ''),
        source_note: reading.source_note || '',
      })
    }
  }, [reading])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSave = useCallback(async () => {
    if (!readingId) return

    if (!formData.meter_type) {
      showToast('Meter Type is required.', 'danger')
      return
    }

    const valueNum = ceilTo3Decimals(formData.reading_value)
    if (isNaN(valueNum) || formData.reading_value === '') {
      showToast('A valid numeric Reading Value is required.', 'danger')
      return
    }

    if (valueNum < 0) {
      showToast('Reading Value cannot be negative.', 'danger')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        meter_type: formData.meter_type,
        reading_value: valueNum,
        source_note: formData.source_note.trim(),
      }

      const result = await assetMeterReadingApi.update(readingId, payload)
      setReading(result)
      showToast('Meter reading updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update meter reading.', 'danger')
    } finally {
      setUpdating(false)
    }
  }, [readingId, formData])

  const handleDeleteSuccess = useCallback(() => {
    router.push(`/asset-management/asset-meter-reading?company=${companyQueryId}`)
  }, [companyQueryId, router])

  const meterTypeDisplay = useMemo(() => {
    if (!reading?.meter_type) return '—'
    const found = METER_TYPE_OPTIONS.find((opt) => opt.value === reading.meter_type)
    return found ? found.label : reading.meter_type
  }, [reading?.meter_type])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Meter Reading Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-meter-reading" requiredAction="view">
      <>
        <PageTitle title="Meter Reading Details" />

        <DetailsPageHeader
          record={reading}
          can={can}
          api={assetMeterReadingApi}
          modelName="Meter Reading"
          title={reading?.asset_name ? `${reading.asset_name} (${reading.asset_code})` : (reading?.asset_code || 'Meter Reading')}
          onBack={() => router.push(`/asset-management/asset-meter-reading?company=${companyQueryId}`)}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={can.update}
          canDelete={can.delete && reading?.can_delete === true}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitEdit={handleSave}
          onCancelEdit={handleCancelEdit}
          submitting={updating}
          showHistory={true}
          historyFetchData={() => assetMeterReadingApi.getHistory(readingId)}
        />

        <DetailsCard title="Meter Reading Details" isEditing={editMode} editContent={
          <Form onSubmit={handleSave}>
            <Row className="g-3">
              <DetailsFormField
                label="Asset Code"
                type="text"
                value={reading?.asset_code || ''}
                disabled
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Asset Name"
                type="text"
                value={reading?.asset_name || ''}
                disabled
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField label="Meter Type" required xl={3} lg={4} md={6} sm={12}>
                <UniversalSearchableDropdown
                  options={METER_TYPE_OPTIONS}
                  value={formData.meter_type}
                  onChange={(e) => handleChange('meter_type', e.target.value)}
                  placeholder="Select meter type..."
                  showIcon={false}
                  disabled={updating}
                />
              </DetailsFormField>
              <DetailsFormField
                label="Reading Value"
                required
                type="number"
                step="0.001"
                min="0"
                value={formData.reading_value}
                onChange={(e) => handleChange('reading_value', e.target.value)}
                placeholder="e.g. 3.987"
                disabled={updating}
                xl={3} lg={4} md={6} sm={12}
              />
              <DetailsFormField
                label="Source Note"
                as="textarea"
                rows={3}
                value={formData.source_note}
                onChange={(e) => handleChange('source_note', e.target.value)}
                placeholder="Enter source notes..."
                disabled={updating}
                xl={12} lg={12} md={12} sm={12}
              />
            </Row>
          </Form>
        }>
          <DetailsField label="Asset Code" xl={3} lg={4} md={6} sm={12}>
            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
              {reading?.asset_code || '—'}
            </Badge>
          </DetailsField>
          <DetailsField label="Asset Name" value={reading?.asset_name} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Meter Type" xl={3} lg={4} md={6} sm={12}>
            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
              {meterTypeDisplay}
            </Badge>
          </DetailsField>
          <DetailsField label="Reading Value" xl={3} lg={4} md={6} sm={12}>
            <span className="text-dark fw-bold font-monospace">
              {reading?.reading_value != null ? formatCeil3Decimals(reading.reading_value) : '—'}
            </span>
          </DetailsField>
          <DetailsField label="Reading At" value={formatDateTime(reading?.reading_at)} xl={3} lg={4} md={6} sm={12} />
          <DetailsField label="Source Note" xl={12} lg={12} md={12} sm={12}>
            <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
              {reading?.source_note || '—'}
            </p>
          </DetailsField>
        </DetailsCard>
      </>
    </PageAccessGuard>
  )
}

export default AssetMeterReadingDetailsPage
