'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { messFoodingApi } from '../utils/messFoodingApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const EMPTY_EDIT_FORM = {
  company: '',
  location: '',
}

const MessFoodingDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const pk = params?.pk
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-config', ['view', 'update'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      delete: hasPermission('delete'),
    }),
    [hasPermission],
  )

  const [record, setRecord] = useState(null)
  const [companies, setCompanies] = useState([])
  const [locations, setLocations] = useState([])
  const [locationsLoading, setLocationsLoading] = useState(false)

  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [savingEdit, setSavingEdit] = useState(false)
  const [error, setError] = useTimedState('')

  const loadRecord = useCallback(async () => {
    if (!pk) return
    setPageLoading(true)
    setError('')
    try {
      const data = await messFoodingApi.getDetail(pk)
      setRecord(data)
      setEditForm({
        company: data?.company_information?.id || data?.company || '',
        location: data?.location_information?.id || data?.location || '',
      })

      // Load utils (companies/locations)
      const utils = await messFoodingApi.getUtils(null)
      setCompanies(utils.companies || [])

      const companyId = data?.company_information?.id || data?.company
      if (companyId) {
        const locUtils = await messFoodingApi.getUtils(companyId)
        setLocations(locUtils.locations || [])
      }
    } catch (err) {
      showToast(err.message || 'Failed to load mess fooding details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [pk, setError])

  useEffect(() => {
    loadRecord()
  }, [loadRecord])

  const handleCompanyChange = async (compId) => {
    setEditForm((prev) => ({
 ...prev,
company: compId,
location: '' 
}))
    if (!compId) {
      setLocations([])
      return
    }
    setLocationsLoading(true)
    try {
      const data = await messFoodingApi.getUtils(compId)
      setLocations(data.locations || [])
    } catch {
      setLocations([])
    } finally {
      setLocationsLoading(false)
    }
  }

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm({
      company: record?.company_information?.id || record?.company || '',
      location: record?.location_information?.id || record?.location || '',
    })
  }, [record])

  const handleSaveEdit = useCallback(async () => {
    if (!editForm.company) return showToast('Company is required.', 'danger')
    if (!editForm.location) return showToast('Location is required.', 'danger')

    setSavingEdit(true)
    try {
      await messFoodingApi.update(pk, editForm)
      showToast('Mess fooding updated successfully.', 'success')
      setEditMode(false)
      await loadRecord()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [editForm, pk, loadRecord])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Mess Fooding"
        title="Mess Fooding Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="mess-fooding-config" requiredAction="view">
      <div className="mess-fooding-details-container animate__animated animate__fadeIn">
        <PageTitle title="Record Details" />

        {/* Header Section */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString())
                    router.push(`/mess-fooding/mess-fooding-config?${params.toString()}`)
                  }}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  #{record?.pk} - {record?.location_information?.name || 'Mess Fooding'}
                </h5>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode ? (
                  can.update && (
                    <AppButton variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={() => setEditMode(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit
                    </AppButton>
                  )
                ) : (
                  <>
                    <AppButton variant="light" size="sm" className="text-nowrap" onClick={handleCancelEdit} disabled={savingEdit}>
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleSaveEdit}
                      disabled={savingEdit}>
                      {savingEdit ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          Save Changes
                        </>
                      )}
                    </AppButton>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0 text-uppercase fw-bold text-muted" style={{ fontSize: '12px' }}>
                    Update Mess Fooding
                  </h6>
                  <small className="text-muted">Company is read-only.</small>
                </CardHeader>
                <CardBody>
                  <Row className="g-3">
                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Company"
                        required
                        options={companies.map((c) => ({
 value: c.id,
label: c.name 
}))}
                        value={editForm.company}
                        onChange={(e) => handleCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        disabled={true}
                        showIcon={false}
                      />
                    </Col>
                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Location"
                        required
                        options={locations.map((l) => ({
 value: l.id,
label: l.name 
}))}
                        value={editForm.location}
                        onChange={(e) => setEditForm((prev) => ({
 ...prev,
location: e.target.value 
}))}
                        placeholder={locationsLoading ? 'Loading locations...' : 'Select Location'}
                        disabled={locationsLoading}
                        showIcon={false}
                      />
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
          <Row className="g-4">
            <Col lg={12}>
              <Card className="border-0 shadow-sm overflow-hidden h-100">
                <CardHeader className="bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-primary">
                    <IconifyIcon icon="solar:info-circle-bold-duotone" />
                    Identity
                  </h6>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-4">
                    <Col md={4}>
                      <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                        <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                          <IconifyIcon icon="solar:buildings-bold-duotone" />
                          COMPANY NAME
                        </div>
                        <div className="fw-bold text-dark fs-16">{record?.company_information?.name || '-'}</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                        <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                          <IconifyIcon icon="solar:tag-bold-duotone" />
                          SHORT NAME
                        </div>
                        <div className="fw-bold text-dark fs-16">{record?.company_information?.short_name || '-'}</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                        <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                          <IconifyIcon icon="solar:map-point-bold-duotone" />
                          LOCATION
                        </div>
                        <div className="fw-bold text-dark fs-16">{record?.location_information?.name || '-'}</div>
                      </div>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}
      </div>
    </PageAccessGuard>
  )
}

export default MessFoodingDetailsPage
