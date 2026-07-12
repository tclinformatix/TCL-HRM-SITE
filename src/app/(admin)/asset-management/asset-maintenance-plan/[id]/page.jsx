'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Form, Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'

const AssetMaintenancePlanDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const planId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('asset-maintenance-plan', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [plan, setPlan] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [, setError] = useTimedState('')

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    interval_days: '',
    interval_hours: '',
    last_service_date: '',
    last_service_hour_meter: '',
    active: true,
  })

  const loadData = useCallback(async () => {
    if (!planId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetMaintenancePlanApi.getById(planId)
      setPlan(details)
      setFormData({
        name: details?.name || '',
        interval_days: details?.interval_days !== null && details?.interval_days !== undefined ? String(details.interval_days) : '',
        interval_hours: details?.interval_hours !== null && details?.interval_hours !== undefined ? String(details.interval_hours) : '',
        last_service_date: details?.last_service_date || new Date().toISOString().split('T')[0],
        last_service_hour_meter:
          details?.last_service_hour_meter !== null && details?.last_service_hour_meter !== undefined ? String(details.last_service_hour_meter) : '',
        active: details?.active ?? true,
      })
    } catch (err) {
      setError(err?.message || 'Failed to load details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [planId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false)
    if (plan) {
      setFormData({
        name: plan.name || '',
        interval_days: plan.interval_days !== null && plan.interval_days !== undefined ? String(plan.interval_days) : '',
        interval_hours: plan.interval_hours !== null && plan.interval_hours !== undefined ? String(plan.interval_hours) : '',
        last_service_date: plan.last_service_date || new Date().toISOString().split('T')[0],
        last_service_hour_meter:
          plan.last_service_hour_meter !== null && plan.last_service_hour_meter !== undefined ? String(plan.last_service_hour_meter) : '',
        active: plan.active ?? true,
      })
    }
  }, [plan])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSave = useCallback(async () => {
    if (!planId) return

    // Name: Non-empty, max 150 chars
    if (!formData.name.trim() || formData.name.trim().length > 150) {
      showToast('Plan name is required and must be ≤ 150 characters.', 'danger')
      return
    }

    // Interval XOR: Either interval_days OR interval_hours, not both, not neither
    const hasDays = formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined
    const hasHours = formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined
    if ((hasDays && hasHours) || (!hasDays && !hasHours)) {
      showToast('Provide either interval days or interval hours, but not both.', 'danger')
      return
    }

    // interval_days: Positive integer > 0 (if provided)
    if (hasDays) {
      const daysVal = Number(formData.interval_days)
      if (isNaN(daysVal) || daysVal <= 0 || !Number.isInteger(daysVal)) {
        showToast('Must be greater than 0.', 'danger')
        return
      }
    }

    // interval_hours: Decimal > 0 (if provided)
    if (hasHours) {
      const hoursVal = Number(formData.interval_hours)
      if (isNaN(hoursVal) || hoursVal <= 0) {
        showToast('Must be greater than 0.', 'danger')
        return
      }
    }

    // last_service_date validation
    if (formData.last_service_date) {
      const selectedDate = new Date(formData.last_service_date)
      if (isNaN(selectedDate.getTime())) {
        showToast('Invalid date format.', 'danger')
        return
      }
    }

    // last_service_hour_meter: Valid decimal >= 0 (if provided)
    if (formData.last_service_hour_meter !== '' && formData.last_service_hour_meter !== null && formData.last_service_hour_meter !== undefined) {
      const meterVal = Number(formData.last_service_hour_meter)
      if (isNaN(meterVal) || meterVal < 0) {
        showToast('Must be a valid number ≥ 0.', 'danger')
        return
      }
    }

    setUpdating(true)
    try {
      const payload = {
        name: formData.name.trim(),
        interval_days: hasDays ? parseInt(formData.interval_days, 10) : null,
        interval_hours: hasHours ? ceilTo3Decimals(formData.interval_hours) : null,
        last_service_date: formData.last_service_date || null,
        last_service_hour_meter: formData.last_service_hour_meter !== '' ? ceilTo3Decimals(formData.last_service_hour_meter) : null,
        active: Boolean(formData.active),
      }

      const result = await assetMaintenancePlanApi.update(planId, payload)
      setPlan(result)
      showToast('Maintenance plan updated successfully.', 'success')
      setIsEditing(false)
    } catch (err) {
      showToast(err.message || 'Failed to update maintenance plan.', 'danger')
    } finally {
      setUpdating(false)
    }
  }, [planId, formData])

  const handleBack = useCallback(() => {
    router.push(`/asset-management/asset-maintenance-plan?company=${companyQueryId}`)
  }, [companyQueryId, router])

  const handleDeleteSuccess = useCallback(() => {
    router.push(`/asset-management/asset-maintenance-plan?company=${companyQueryId}`)
  }, [companyQueryId, router])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Maintenance Plan Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-maintenance-plan" requiredAction="view">
      <>
        <PageTitle title="Maintenance Plan Details" />

        <DetailsPageHeader
          record={plan}
          can={can}
          api={assetMaintenancePlanApi}
          modelName="Maintenance Plan"
          title={plan?.asset_name ? `${plan.name} — ${plan.asset_name} (${plan.asset_code})` : plan?.name || 'Maintenance Plan'}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          onSubmitEdit={handleSave}
          onCancelEdit={handleCancelEdit}
          onBack={handleBack}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => assetMaintenancePlanApi.getHistory(planId)}
          submitting={updating}
          canUpdate={can.update}
          canDelete={can.delete}
        />

        <Row className="gy-3">
          <Col xl={12}>
            <DetailsCard
              title="Maintenance Plan Information"
              isEditing={isEditing}
              editContent={
                <Form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSave()
                  }}>
                  <Row className="g-3">
                    <DetailsFormField label="Asset Code">
                      <Form.Control value={plan?.asset_code || '—'} disabled />
                    </DetailsFormField>

                    <DetailsFormField label="Asset Name">
                      <Form.Control value={plan?.asset_name || '—'} disabled />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Maintenance Plan Name"
                      required
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="e.g. Komatsu Excavator Service A"
                      disabled={updating}
                    />

                    <DetailsFormField
                      label="Interval (Days)"
                      type="number"
                      step="1"
                      value={formData.interval_days}
                      onChange={(e) => handleChange('interval_days', e.target.value)}
                      placeholder="e.g. 30"
                      disabled={
                        updating || (formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined)
                      }
                    />

                    <DetailsFormField
                      label="Interval (Hours)"
                      type="number"
                      step="0.001"
                      value={formData.interval_hours}
                      onChange={(e) => handleChange('interval_hours', e.target.value)}
                      placeholder="e.g. 250.000"
                      disabled={
                        updating || (formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined)
                      }
                    />

                    <DetailsFormField
                      label="Last Service Date"
                      type="date"
                      value={formData.last_service_date}
                      onChange={(e) => handleChange('last_service_date', e.target.value)}
                    />

                    <DetailsFormField
                      label="Last Service Hour Meter (hrs)"
                      type="number"
                      step="0.001"
                      value={formData.last_service_hour_meter}
                      onChange={(e) => handleChange('last_service_hour_meter', e.target.value)}
                      placeholder="e.g. 1500.000"
                      disabled={updating}
                    />

                    <DetailsFormField label="Active Plan" xl={12} lg={12} md={12} sm={12}>
                      <Form.Check
                        type="switch"
                        id="active-plan-switch-edit"
                        label="Active Plan"
                        checked={formData.active}
                        onChange={(e) => handleChange('active', e.target.checked)}
                        disabled={updating}
                      />
                    </DetailsFormField>
                  </Row>
                </Form>
              }>
              <DetailsField label="Asset Code" value={plan?.asset_code} fontMonospace />
              <DetailsField label="Asset Name" value={plan?.asset_name} />
              <DetailsField label="Plan Name" value={plan?.name} />
              <DetailsField label="Active Status">
                <Badge bg={plan?.active ? 'success' : 'danger'} className={`bg-opacity-10 text-${plan?.active ? 'success' : 'danger'} fw-semibold`}>
                  {plan?.active ? 'Active' : 'Inactive'}
                </Badge>
              </DetailsField>
              <DetailsField
                label="Interval (Days)"
                value={plan?.interval_days !== null && plan?.interval_days !== undefined ? `${plan.interval_days} days` : '—'}
              />
              <DetailsField
                label="Interval (Hours)"
                value={plan?.interval_hours !== null && plan?.interval_hours !== undefined ? `${formatCeil3Decimals(plan.interval_hours)} hrs` : '—'}
                fontMonospace
              />
              <DetailsField
                label="Last Service Date"
                value={plan?.last_service_date ? new Date(plan.last_service_date).toLocaleDateString('en-GB') : '—'}
              />
              <DetailsField
                label="Last Service Hour Meter"
                value={
                  plan?.last_service_hour_meter !== null && plan?.last_service_hour_meter !== undefined
                    ? `${formatCeil3Decimals(plan.last_service_hour_meter)} hrs`
                    : '—'
                }
                fontMonospace
              />
              <DetailsField label="Next Due Date" value={plan?.next_due_date ? new Date(plan.next_due_date).toLocaleDateString('en-GB') : '—'} />
              <DetailsField
                label="Next Due Hours"
                value={plan?.next_due_hours !== null && plan?.next_due_hours !== undefined ? `${formatCeil3Decimals(plan.next_due_hours)} hrs` : '—'}
                fontMonospace
              />
              <DetailsField label="Status" value={plan?.status} />
            </DetailsCard>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintenancePlanDetailsPage
