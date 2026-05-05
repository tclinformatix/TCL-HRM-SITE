'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetMaintainerApi } from '../utils/assetMaintainerApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const AssetMaintainerDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const maintainerId = params?.id
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-maintainer', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [maintainer, setMaintainer] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useTimedState('')

  const [editMode, setEditMode] = useState(false)
  const [updatingMaintainer, setUpdatingMaintainer] = useState(false)
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [selectedEmployee, setSelectedEmployee] = useState('')

  const loadMaintainer = useCallback(async () => {
    if (!maintainerId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetMaintainerApi.getDetail(maintainerId)
      setMaintainer(details)
      setSelectedEmployee(details?.employee?.employee_id || '')
    } catch (err) {
      setError(err?.message || 'Failed to load maintainer details.')
      showToast(err.message || 'Failed to load maintainer details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [maintainerId, setError])

  const handleStartEdit = useCallback(async () => {
    if (!maintainer) return
    setEditMode(true)
    try {
      const utils = await assetMaintainerApi.getUtils(maintainer.company, maintainer.category)
      const list = (Array.isArray(utils?.employees) ? utils.employees : []).map((emp) => ({
        value: String(emp.employee_id),
        label: emp.employee_full_name && emp.employee_id ? `${emp.employee_full_name} (${emp.employee_id})` : emp.employee_full_name || emp.employee_id || '—',
      }))
      setEmployeeOptions(list)
    } catch (err) {
      showToast('Failed to load employee list.', 'danger')
    }
  }, [maintainer])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setSelectedEmployee(maintainer?.employee?.employee_id || '')
  }, [maintainer])

  const handleMaintainerUpdate = useCallback(async () => {
    if (!maintainerId || !selectedEmployee) return
    
    setUpdatingMaintainer(true)
    try {
      const result = await assetMaintainerApi.update(maintainerId, {
        employee_id: selectedEmployee,
      })
      setMaintainer(result)
      setEditMode(false)
      showToast('Maintainer updated successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update maintainer.', 'danger')
    } finally {
      setUpdatingMaintainer(false)
    }
  }, [maintainerId, selectedEmployee])

  useEffect(() => {
    loadMaintainer()
  }, [loadMaintainer])

  useEffect(() => {
    const title = maintainer?.employee?.employee_full_name
      ? `Maintainer Details - ${maintainer.employee.employee_full_name} - NEXORA`
      : 'Maintainer Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [maintainer])

  const infoRows = useMemo(
    () => [
      { label: 'Maintainer ID', value: maintainer?.id },
      { label: 'Company', value: maintainer?.company_name },
      { label: 'Category', value: maintainer?.category_name },
      { label: 'Sub Category', value: maintainer?.sub_category_name },
      {
        label: 'Assigned On',
        value: maintainer?.created_at ? new Date(maintainer.created_at).toLocaleString() : '—',
      },
    ],
    [maintainer],
  )

  const employeeRows = useMemo(
    () => [
      { label: 'Full Name', value: maintainer?.employee?.employee_full_name },
      { label: 'Employee ID', value: maintainer?.employee?.employee_id },
      { label: 'Designation', value: maintainer?.employee?.employee_designation_title },
      { label: 'Department', value: maintainer?.employee?.employee_department_title },
      { label: 'Email', value: maintainer?.employee?.employee_email },
      { label: 'Phone', value: maintainer?.employee?.employee_phone },
    ],
    [maintainer],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Maintainer Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  const backUrl = `/asset-management/asset-maintainer?company=${searchParams.get('company') || ''}&category_id=${searchParams.get('category_id') || ''}&sub_category_id=${searchParams.get('sub_category_id') || ''}`

  return (
    <PageAccessGuard featureName="asset-maintainer" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Maintainer Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <Button variant="outline-secondary" size="sm" onClick={() => router.push(backUrl)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">
                  {maintainer?.employee?.employee_full_name
                    ? `${maintainer.employee.employee_full_name} (${maintainer.employee.employee_id})`
                    : 'Maintainer Details'}
                </h5>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode ? (
                  <>
                    {can.delete && (
                      <Button variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Update Maintainer
                      </Button>
                    )}
                    {can.auditView && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={recordHistory.show}>
                        <IconifyIcon icon="solar:history-broken" className="me-1" />
                        History
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button variant="light" size="sm" onClick={handleCancelEdit} disabled={updatingMaintainer}>
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleMaintainerUpdate}
                      disabled={updatingMaintainer || !selectedEmployee || selectedEmployee === maintainer?.employee?.employee_id}>
                      {updatingMaintainer ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          Save
                        </>
                      )}
                    </Button>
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
                <CardHeader className="py-2">
                  <h6 className="mb-0">Edit Maintainer</h6>
                </CardHeader>
                <CardBody>
                  <Row className="g-3">
                    <Col md={12}>
                      <UniversalSearchableDropdown
                        label="Assigned Employee"
                        required
                        options={employeeOptions}
                        value={selectedEmployee}
                        onChange={(e) => setSelectedEmployee(e.target.value)}
                        placeholder="Search and select employee..."
                        isDisabled={updatingMaintainer}
                        showIcon={false}
                      />
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
          <Row className="g-3">
            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="py-2">
                  <h6 className="mb-0">Assignment Information</h6>
                </CardHeader>
                <CardBody>
                  {error && !maintainer ? (
                    <div className="text-center py-4">
                      <p className="text-danger mb-3">{error}</p>
                      <Button variant="primary" onClick={loadMaintainer}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {infoRows.map((row) => (
                          <tr key={row.label}>
                            <th style={{ width: '35%' }} className="text-muted fw-medium py-2">
                              {row.label}
                            </th>
                            <td className="py-2">{toText(row.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
            </Col>

            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="py-2">
                  <h6 className="mb-0">Employee Details</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {employeeRows.map((row) => (
                        <tr key={row.label}>
                          <th style={{ width: '35%' }} className="text-muted fw-medium py-2">
                            {row.label}
                          </th>
                          <td className="py-2">{toText(row.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetMaintainerApi.getHistory(maintainerId)}
          onHide={recordHistory.hide}
          modelName="Asset Maintainer"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintainerDetailsPage
