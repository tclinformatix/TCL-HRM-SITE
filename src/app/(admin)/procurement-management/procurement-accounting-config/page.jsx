'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { procurementAccountingConfigApi } from './utils/procurementAccountingConfigApi'

import CompanyFilter from './components/CompanyFilter'
import LoadingState from './components/LoadingState'
import NoCompanySelected from './components/NoCompanySelected'
import ConfigForm from './components/ConfigForm'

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
    other_po_charges_account: '',
    employee_purchase_account: '',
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
          other_po_charges_account: data.other_po_charges_account || '',
          employee_purchase_account: data.employee_purchase_account || '',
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
        other_po_charges_account: '',
        employee_purchase_account: '',
    employee_purchase_account: '',
    other_po_charges_account: '',
    employee_purchase_account: '',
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
    ; (async () => {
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
        other_po_charges_account: config.other_po_charges_account || '',
        employee_purchase_account: config.employee_purchase_account || '',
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
        purchase_returns_account: formData.purchase_returns_account || null,
        rejected_goods_loss_account: formData.rejected_goods_loss_account,
        grni_ap_account: formData.grni_ap_account,
        input_vat_account: formData.input_vat_account,
        ait_payable_account: formData.ait_payable_account,
        purchase_price_variance_account: formData.purchase_price_variance_account,
        // Optional: needed only once a PO carries an adjustment that is not part of item cost.
        other_po_charges_account: formData.other_po_charges_account || null,
        employee_purchase_account: formData.employee_purchase_account || null,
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
      <PageTitle title="Procurement Accounting Config" />

      <Row>
        <Col xl={12}>
          {/* Company Filter Container */}
          <CompanyFilter
            company={company}
            companyOptions={companyOptions}
            isEditing={isEditing}
            configLoading={configLoading}
            handleCompanyChange={handleCompanyChange}
          />

          {/* Config card / status views */}
          {configLoading || utilsLoading ? (
            <LoadingState />
          ) : !company ? (
            <NoCompanySelected />
          ) : (
            <ConfigForm
              formData={formData}
              config={config}
              isEditing={isEditing}
              submitting={submitting}
              canUpdate={can.update}
              canAudit={can.auditViewModel}
              accountOptions={accountOptions}
              journalOptions={journalOptions}
              onCancel={handleCancelEdit}
              onEdit={() => setIsEditing(true)}
              onSubmit={handleSubmit}
              onFormChange={handleFormChange}
              onShowHistory={modelHistoryModal.show}
            />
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
