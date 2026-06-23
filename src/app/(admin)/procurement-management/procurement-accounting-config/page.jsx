'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Col, Form, Row, CardBody, CardHeader } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { procurementAccountingConfigApi } from './utils/procurementAccountingConfigApi'

const ProcurementAccountingConfigPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // 1. Permissions setup
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'procurement-accounting-config': ['view', 'update', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('procurement-accounting-config', 'view'),
      update: hasPermission('procurement-accounting-config', 'update'),
      auditViewModel: hasPermission('procurement-accounting-config', 'audit-view-model'),
    }),
    [hasPermission],
  )

  // 2. State setup
  const [initLoading, setInitLoading] = useState(true)
  const [utilsLoading, setUtilsLoading] = useState(false)
  const [configLoading, setConfigLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [utilsData, setUtilsData] = useState({ accounts: [], journal: [] })
  const [config, setConfig] = useState(null)
  const [isEditing, setIsEditing] = useState(false)

  const modelHistoryModal = useModal()

  const [formData, setFormData] = useState({
    default_ap_account: '',
    purchase_returns_account: '',
    rejected_goods_loss_account: '',
    grni_ap_account: '',
    input_vat_account: '',
    ait_payable_account: '',
    purchase_price_variance_account: '',
    landed_cost_clearing_account: '',
    default_grn_journal: '',
    debit_note_journal: '',
    vendor_bill_journal: '',
    price_tolerance_percentage: '0.000',
  })

  // 3. Dropdown Options Mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const accountOptions = useMemo(() => {
    return (utilsData?.accounts || []).map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    }))
  }, [utilsData])

  const journalOptions = useMemo(() => {
    return (utilsData?.journal || []).map((j) => ({
      value: j.id,
      label: `${j.code} - ${j.name}`,
    }))
  }, [utilsData])

  // Helper to load company configuration
  const loadConfig = useCallback(async (companyId) => {
    if (!companyId) return
    setConfigLoading(true)
    try {
      const data = await procurementAccountingConfigApi.getConfig(companyId)
      if (data && data.id) {
        setConfig(data)
        setFormData({
          default_ap_account: data.default_ap_account || '',
          purchase_returns_account: data.purchase_returns_account || '',
          rejected_goods_loss_account: data.rejected_goods_loss_account || '',
          grni_ap_account: data.grni_ap_account || '',
          input_vat_account: data.input_vat_account || '',
          ait_payable_account: data.ait_payable_account || '',
          purchase_price_variance_account: data.purchase_price_variance_account || '',
          landed_cost_clearing_account: data.landed_cost_clearing_account || '',
          default_grn_journal: data.default_grn_journal || '',
          debit_note_journal: data.debit_note_journal || '',
          vendor_bill_journal: data.vendor_bill_journal || '',
          price_tolerance_percentage: data.price_tolerance_percentage != null
            ? Number(data.price_tolerance_percentage).toFixed(3)
            : '0.000',
        })
        setIsEditing(false)
      } else {
        throw new Error('No configuration details returned')
      }
    } catch (err) {
      // Configuration doesn't exist yet, enable edit mode for setup
      setConfig(null)
      setFormData({
        default_ap_account: '',
        purchase_returns_account: '',
        rejected_goods_loss_account: '',
        grni_ap_account: '',
        input_vat_account: '',
        ait_payable_account: '',
        purchase_price_variance_account: '',
        landed_cost_clearing_account: '',
        default_grn_journal: '',
        debit_note_journal: '',
        vendor_bill_journal: '',
        price_tolerance_percentage: '0.000',
      })
      setIsEditing(can.update)
    } finally {
      setConfigLoading(false)
    }
  }, [can.update])

  // Helper to load accounts and journals for the selected company
  const loadCompanyUtils = useCallback(async (companyId) => {
    if (!companyId) return
    setUtilsLoading(true)
    try {
      const data = await procurementAccountingConfigApi.getCompanyUtils(companyId)
      setUtilsData({
        accounts: data.accounts || [],
        journal: data.journal || [],
      })
    } catch (err) {
      showToast(err.message || 'Failed to load company dropdown values.', 'danger')
      setUtilsData({ accounts: [], journal: [] })
    } finally {
      setUtilsLoading(false)
    }
  }, [])

  // Initial load of companies list
  useEffect(() => {
    ;(async () => {
      try {
        const data = await procurementAccountingConfigApi.getCompanies()
        const rawCompanies = data.companies || []
        const companyList = (rawCompanies.length > 0 && Array.isArray(rawCompanies[0]))
          ? rawCompanies[0]
          : rawCompanies
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  // Fetch settings and utilities when selected company changes
  useEffect(() => {
    if (!company || initLoading) return
    loadCompanyUtils(company)
    loadConfig(company)
  }, [company, initLoading, loadCompanyUtils, loadConfig])

  const handleCompanyChange = useCallback(
    (id) => {
      setCompany(id)
      patchUrl({ company: id })
    },
    [patchUrl],
  )

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (config) {
      setFormData({
        default_ap_account: config.default_ap_account || '',
        purchase_returns_account: config.purchase_returns_account || '',
        rejected_goods_loss_account: config.rejected_goods_loss_account || '',
        grni_ap_account: config.grni_ap_account || '',
        input_vat_account: config.input_vat_account || '',
        ait_payable_account: config.ait_payable_account || '',
        purchase_price_variance_account: config.purchase_price_variance_account || '',
        landed_cost_clearing_account: config.landed_cost_clearing_account || '',
        default_grn_journal: config.default_grn_journal || '',
        debit_note_journal: config.debit_note_journal || '',
        vendor_bill_journal: config.vendor_bill_journal || '',
        price_tolerance_percentage: config.price_tolerance_percentage != null
          ? Number(config.price_tolerance_percentage).toFixed(3)
          : '0.000',
      })
      setIsEditing(false)
    } else {
      showToast('No saved configuration is available to restore.', 'warning')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Field validations
    const requiredFields = [
      'default_ap_account',
      'purchase_returns_account',
      'rejected_goods_loss_account',
      'grni_ap_account',
      'input_vat_account',
      'ait_payable_account',
      'purchase_price_variance_account',
      'landed_cost_clearing_account',
      'default_grn_journal',
      'debit_note_journal',
      'vendor_bill_journal',
    ]

    for (const field of requiredFields) {
      if (!formData[field]) {
        const fieldName = field.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        showToast(`${fieldName} is required.`, 'warning')
        return
      }
    }

    if (formData.price_tolerance_percentage === '' || formData.price_tolerance_percentage === null) {
      showToast('Price Tolerance Percentage is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const toleranceValue = Number(formData.price_tolerance_percentage)
      if (isNaN(toleranceValue) || toleranceValue < 0 || toleranceValue > 100) {
        showToast('Price Tolerance Percentage must be between 0 and 100.', 'warning')
        setSubmitting(false)
        return
      }

      // Rounded using ceiling rules as per standard guideline
      const roundedVal = ceilTo3Decimals(toleranceValue)

      const payload = {
        company: company,
        default_ap_account: formData.default_ap_account,
        purchase_returns_account: formData.purchase_returns_account,
        rejected_goods_loss_account: formData.rejected_goods_loss_account,
        grni_ap_account: formData.grni_ap_account,
        input_vat_account: formData.input_vat_account,
        ait_payable_account: formData.ait_payable_account,
        purchase_price_variance_account: formData.purchase_price_variance_account,
        landed_cost_clearing_account: formData.landed_cost_clearing_account,
        default_grn_journal: formData.default_grn_journal,
        debit_note_journal: formData.debit_note_journal,
        vendor_bill_journal: formData.vendor_bill_journal,
        price_tolerance_percentage: roundedVal.toFixed(3),
      }

      await procurementAccountingConfigApi.setConfig(payload)
      showToast('Procurement accounting configuration saved successfully.', 'success')
      await loadConfig(company)
      setIsEditing(false)
    } catch (err) {
      showToast(err.message || 'Failed to save configuration.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // 4. Loading States
  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Procurement Accounting Config"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Companies...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="procurement-accounting-config" requiredAction="view">
      <PageTitle subName="Procurement Management" title="Procurement Accounting Config" />

      <Row>
        <Col xl={12}>
          {/* Company Filter Container */}
          <FilterContainer activeFilterCount={0}>
            <Row className="g-2 align-items-stretch">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <UniversalSearchableDropdown
                  className="h-100 w-100 d-flex flex-column"
                  options={companyOptions}
                  value={company}
                  label="Scope Company"
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  placeholder="Select Company"
                  showIcon={false}
                  required
                  truncateLength={30}
                  disabled={isEditing && configLoading}
                />
              </Col>
            </Row>
          </FilterContainer>

          {/* Config card */}
          {configLoading || utilsLoading ? (
            <div className="text-center py-5 bg-white rounded shadow-sm border mt-4">
              <div className="spinner-border spinner-border-md text-primary mb-2" role="status"></div>
              <p className="text-muted mb-0">Loading configuration details...</p>
            </div>
          ) : !company ? (
            <div className="text-center py-5 bg-white rounded shadow-sm border mt-4">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-48 text-muted mb-3" />
              <h5 className="text-muted">No Company Selected</h5>
              <p className="text-muted mb-0">Select a company from the filters above to configure settings.</p>
            </div>
          ) : (
            <Form onSubmit={handleSubmit} className="mt-4">
              <Card className="border shadow-sm">
                <CardHeader className="d-flex justify-content-between align-items-center py-2 bg-light-subtle border-bottom">
                  <h6 className="mb-0 fw-semibold">
                    <IconifyIcon icon="solar:settings-broken" className="me-2 text-primary" />
                    Procurement Accounting Configuration Setup
                  </h6>
                  <div className="d-flex gap-2">
                    {isEditing ? (
                      <>
                        {config && (
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={handleCancelEdit}
                            disabled={submitting}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 32 }}
                          >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                            Cancel
                          </Button>
                        )}
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={submitting}
                          className="d-inline-flex align-items-center gap-1"
                          style={{ height: 32 }}
                        >
                          <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                          Save Configuration
                        </Button>
                      </>
                    ) : (
                      <>
                        {can.update && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setIsEditing(true)}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ height: 32 }}
                          >
                            <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                            Edit Configuration
                          </Button>
                        )}
                        <ModelHistoryButton
                          show={can.auditViewModel}
                          onClick={modelHistoryModal.show}
                        />
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-4">
                    {/* Section 1: AP & Purchase Accounts */}
                    <Col md={12}>
                      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
                        <IconifyIcon icon="solar:bill-list-broken" className="text-primary fs-20" />
                        <h6 className="text-primary mb-0 fw-bold">AP & Purchase Accounts</h6>
                      </div>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Default AP Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.default_ap_account}
                            onChange={(e) => handleFormChange('default_ap_account', e.target.value)}
                            placeholder="Select AP Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.default_ap_account_code ? `${config.default_ap_account_code} - ${config.default_ap_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Purchase Returns Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.purchase_returns_account}
                            onChange={(e) => handleFormChange('purchase_returns_account', e.target.value)}
                            placeholder="Select Purchase Returns Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.purchase_returns_account_code ? `${config.purchase_returns_account_code} - ${config.purchase_returns_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Rejected Goods Loss Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.rejected_goods_loss_account}
                            onChange={(e) => handleFormChange('rejected_goods_loss_account', e.target.value)}
                            placeholder="Select Rejected Goods Loss Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.rejected_goods_loss_account_code ? `${config.rejected_goods_loss_account_code} - ${config.rejected_goods_loss_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          GRNI AP Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.grni_ap_account}
                            onChange={(e) => handleFormChange('grni_ap_account', e.target.value)}
                            placeholder="Select GRNI AP Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.grni_ap_account_code ? `${config.grni_ap_account_code} - ${config.grni_ap_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Purchase Price Variance Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.purchase_price_variance_account}
                            onChange={(e) => handleFormChange('purchase_price_variance_account', e.target.value)}
                            placeholder="Select Purchase Price Variance Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.purchase_price_variance_account_code ? `${config.purchase_price_variance_account_code} - ${config.purchase_price_variance_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Landed Cost Clearing Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.landed_cost_clearing_account}
                            onChange={(e) => handleFormChange('landed_cost_clearing_account', e.target.value)}
                            placeholder="Select Landed Cost Clearing Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.landed_cost_clearing_account_code ? `${config.landed_cost_clearing_account_code} - ${config.landed_cost_clearing_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    {/* Section 2: Tax & VAT Accounts */}
                    <Col md={12} className="mt-4">
                      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
                        <IconifyIcon icon="solar:percent-broken" className="text-primary fs-20" />
                        <h6 className="text-primary mb-0 fw-bold">Tax & VAT Accounts</h6>
                      </div>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Input VAT Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.input_vat_account}
                            onChange={(e) => handleFormChange('input_vat_account', e.target.value)}
                            placeholder="Select Input VAT Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.input_vat_account_code ? `${config.input_vat_account_code} - ${config.input_vat_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          AIT Payable Account <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={accountOptions}
                            value={formData.ait_payable_account}
                            onChange={(e) => handleFormChange('ait_payable_account', e.target.value)}
                            placeholder="Select AIT Payable Account"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.ait_payable_account_code ? `${config.ait_payable_account_code} - ${config.ait_payable_account_name}` : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    {/* Section 3: Journals Configuration */}
                    <Col md={12} className="mt-4">
                      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
                        <IconifyIcon icon="solar:notebook-broken" className="text-primary fs-20" />
                        <h6 className="text-primary mb-0 fw-bold">Journals Configuration</h6>
                      </div>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Default GRN Journal <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={journalOptions}
                            value={formData.default_grn_journal}
                            onChange={(e) => handleFormChange('default_grn_journal', e.target.value)}
                            placeholder="Select GRN Journal"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.default_grn_journal_name
                              ? `${config.default_grn_journal_name} ${config.default_grn_journal_category ? `(${config.default_grn_journal_category})` : ''}`
                              : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Debit Note Journal <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={journalOptions}
                            value={formData.debit_note_journal}
                            onChange={(e) => handleFormChange('debit_note_journal', e.target.value)}
                            placeholder="Select Debit Note Journal"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.debit_note_journal_name
                              ? `${config.debit_note_journal_name} ${config.debit_note_journal_category ? `(${config.debit_note_journal_category})` : ''}`
                              : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Vendor Bill Journal <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <UniversalSearchableDropdown
                            options={journalOptions}
                            value={formData.vendor_bill_journal}
                            onChange={(e) => handleFormChange('vendor_bill_journal', e.target.value)}
                            placeholder="Select Vendor Bill Journal"
                            showIcon={false}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1">
                            {config?.vendor_bill_journal_name
                              ? `${config.vendor_bill_journal_name} ${config.vendor_bill_journal_category ? `(${config.vendor_bill_journal_category})` : ''}`
                              : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    {/* Section 4: Controls & Tolerances */}
                    <Col md={12} className="mt-4">
                      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
                        <IconifyIcon icon="solar:shield-warning-broken" className="text-primary fs-20" />
                        <h6 className="text-primary mb-0 fw-bold">Controls & Tolerances</h6>
                      </div>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Price Tolerance Percentage <span className="text-danger">*</span>
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            max="100"
                            value={formData.price_tolerance_percentage}
                            onChange={(e) => handleFormChange('price_tolerance_percentage', e.target.value)}
                            required
                          />
                        ) : (
                          <div className="fw-semibold text-dark fs-13 py-1 font-monospace">
                            {config?.price_tolerance_percentage != null
                              ? `${Number(config.price_tolerance_percentage).toFixed(3)} %`
                              : '—'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Form>
          )}
        </Col>
      </Row>

      {/* Model History Modal */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={procurementAccountingConfigApi.getModelHistory}
      />
    </PageAccessGuard>
  )
}

export default ProcurementAccountingConfigPage
