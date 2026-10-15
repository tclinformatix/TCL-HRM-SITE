'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Modal, Form, Row, Col, Table, Spinner } from 'react-bootstrap'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { computeLine, computePoTotals, formatPct, sameRate } from '../utils/poCalculations'
import { LineTotalWithReceipt, TotalsWaterfall, buildWaterfallRows } from './PoCalculationParts'
import ModalActions from '@/components/modals/ModalActions'
import PoAdjustmentsEditor, { adjustmentsPayload, validateAdjustments } from './PoAdjustmentsEditor'
import ShopBillsEditor, {
  newShopBill, shopBillLabel, shopBillsPayload, validateShopBills,
} from './ShopBillsEditor'

// Who the company settles a Direct Purchase with. SUPPLIER is every purchase
// that existed before; EMPLOYEE is one an employee paid cash for at local shops,
// where the shops carry no payable and the buyer is the only party.
const SETTLE_SUPPLIER = 'SUPPLIER'
const SETTLE_EMPLOYEE = 'EMPLOYEE'

const lineCalc = (item) => computeLine({
  qty: item.ordered_quantity,
  unitPrice: item.unit_price,
  vatPct: item.value_added_tax_percentage,
  aitPct: item.advance_income_tax_percentage,
  discount: item.discount_amount,
})

/** Under a default-rate input: does the default actually match what the lines carry? */
const DefaultRateStatus = ({ lines, field, rate }) => {
  if (!lines.length) return null
  const differing = lines.filter((l) => !sameRate(l[field], rate)).length
  return differing === 0 ? (
    <Form.Text className="text-success d-block" style={{ fontSize: '0.7rem' }}>
      {lines.length === 1 ? 'The line uses' : `All ${lines.length} lines use`} {formatPct(rate)}
    </Form.Text>
  ) : (
    <Form.Text className="text-warning-emphasis d-block" style={{ fontSize: '0.7rem' }}>
      {differing} of {lines.length} line{lines.length === 1 ? ' uses' : 's use'} a different rate — totals follow each line
    </Form.Text>
  )
}

/** A raise shows its requisition too, so it can be found by either number. */
const sourceOption = (r) => {
  const main = r.raised_no || r.raised_for_po_no || r.po_no || r.purchase_order_no || r.requisition_no || r.requisition_number || String(r.id)
  return {
    value: String(r.id),
    label: r.raised_no && r.requisition_no ? `${main} · ${r.requisition_no}` : main,
  }
}

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false })

const quillModules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
}

const CreatePurchaseOrderModal = ({
  show = false,
  onHide = () => { },
  companyId = '',
  onSuccess = () => { },
  initialCreationType = '',
  initialRaisedForPoId = '',
  initialRaisedForPoLabel = '',
}) => {
  const [submitting, setSubmitting] = useState(false)
  const setError = (msg) => {
    if (msg) {
      showToast(msg, 'danger')
    }
  }
  const [loadingOptions, setLoadingOptions] = useState(false)

  // Dropdown Options
  const [supplierOptions, setSupplierOptions] = useState([])
  const [currencyOptions, setCurrencyOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])
  const [raisedForPoOptions, setRaisedForPoOptions] = useState([])
  const [termsAndConditionsList, setTermsAndConditionsList] = useState([])

  // Parent PO Form Fields
  const [creationType, setCreationType] = useState('')
  const [raisedForPoId, setRaisedForPoId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [purchaseCurrencyId, setPurchaseCurrencyId] = useState('')
  const [exchangeCurrencyId, setExchangeCurrencyId] = useState('')
  const [exchangeRate, setExchangeRate] = useState('1.000')
  const [defaultVatPercent, setDefaultVatPercent] = useState('15.000')
  const [defaultAitPercent, setDefaultAitPercent] = useState('5.000')
  // PO-level charges / deductions: [{ key, name, direction: 'ADD' | 'DEDUCT', amount }]
  const [adjustments, setAdjustments] = useState([])
  const committedDefaultsRef = useRef({ value_added_tax_percentage: '15.000', advance_income_tax_percentage: '5.000' })
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryContactPerson, setDeliveryContactPerson] = useState('')
  const [deliveryContactPhone, setDeliveryContactPhone] = useState('')
  const [remarks, setRemarks] = useState('')
  const [advanceRecoveryPercent, setAdvanceRecoveryPercent] = useState('')
  const [settlementMode, setSettlementMode] = useState(SETTLE_SUPPLIER)
  const [settlementEmployeeId, setSettlementEmployeeId] = useState('')
  // [{ ref, supplier_id, supplier_name, challan_no, invoice_no, challan_date }]
  const [shopBills, setShopBills] = useState([])
  const [termsAndConditionsId, setTermsAndConditionsId] = useState('')
  const [termsAndConditionsText, setTermsAndConditionsText] = useState('')

  // Line Items State
  // { item_id, order_unit_id, ordered_quantity, unit_price, description, value_added_tax_percentage, advance_income_tax_percentage, discount_amount }
  const [lineItems, setLineItems] = useState([])

  // Only a Direct Purchase can be employee-settled, so the flag follows the mode.
  const isEmployeeSettled = creationType === 'direct' && settlementMode === SETTLE_EMPLOYEE

  // The buyer is usually whoever is filling the form in, so the picker starts there.
  const currentEmployeeId = useMemo(() => {
    if (typeof window === 'undefined') return ''
    try {
      return localStorage.getItem('employee_id') || ''
    } catch {
      return ''
    }
  }, [])

  const searchTimeoutRef = useRef(null)
  const searchSeqRef = useRef(0)
  const initialRaisedForPoOptionsRef = useRef([])
  const selectedSourceOptionRef = useRef(null)

  // Replacing the options must not drop the source that is already selected.
  const setSourceOptions = useCallback((options) => {
    const selected = selectedSourceOptionRef.current
    if (selected && !options.some((o) => o.value === selected.value)) {
      setRaisedForPoOptions([selected, ...options])
    } else {
      setRaisedForPoOptions(options)
    }
  }, [])

  // Fetch requisition list on search change
  const handleRequisitionSearch = useCallback(async (searchKeyword) => {
    if (!companyId) return
    const seq = ++searchSeqRef.current
    if (!searchKeyword || !searchKeyword.trim()) {
      if (creationType === 'from_raised_po') {
        setSourceOptions(initialRaisedForPoOptionsRef.current || [])
      } else {
        setSourceOptions([])
      }
      return
    }

    try {
      const response = await purchaseOrderApi.getRequisitionList({
        company_id: companyId,
        search: searchKeyword.trim(),
        po_creation_type: creationType,
      })
      // A slower, older search must not overwrite the results of a newer one.
      if (seq !== searchSeqRef.current) return

      const list = Array.isArray(response)
        ? response
        : (response?.requisition || response?.raised_for_po || response?.results || [])

      setSourceOptions(list.map(sourceOption))
    } catch (err) {
      console.error('Failed to search options:', err)
    }
  }, [companyId, creationType, setSourceOptions])

  const handleRequisitionSearchDebounced = useCallback((searchKeyword) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    searchTimeoutRef.current = setTimeout(() => {
      handleRequisitionSearch(searchKeyword)
    }, 400)
  }, [handleRequisitionSearch])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])



  // Memoized options for Terms and Conditions dropdown
  const termsOptions = useMemo(() => {
    return termsAndConditionsList.map((t) => ({
      value: String(t.id),
      label: t.title,
    }))
  }, [termsAndConditionsList])

  // Change handler for Terms and Conditions dropdown selection
  const handleTermsChange = (id) => {
    setTermsAndConditionsId(id)
    const matched = termsAndConditionsList.find((t) => String(t.id) === String(id))
    if (matched) {
      setTermsAndConditionsText(matched.terms_and_conditions || '')
    } else {
      setTermsAndConditionsText('')
    }
  }

  // Load dropdown options based on creation type
  const loadOptions = useCallback(async (mode) => {
    if (!companyId) return
    setLoadingOptions(true)
    setError('')
    try {
      const data = await purchaseOrderApi.getUtils(
        mode === 'from_raised_po'
          ? { company_id: companyId }
          : { company_id: companyId, po_creation_type: mode }
      )

      // Map suppliers
      const rawSuppliers = data?.suppliers || []
      setSupplierOptions(
        rawSuppliers.map((s) => ({
          value: String(s.id),
          label: s.supplier_name,
        }))
      )

      // Map currencies
      const rawCurrencies = data?.currencies || []
      const currencies = rawCurrencies.map((c) => ({
        value: String(c.id),
        label: `${c.code} (${c.symbol})`,
        code: c.code,
      }))
      setCurrencyOptions(currencies)

      // Set default currencies if BDT exists
      if (currencies.length > 0) {
        const bdtCurrency = currencies.find((c) => c.code === 'BDT')
        const defaultId = bdtCurrency ? bdtCurrency.value : currencies[0].value
        setPurchaseCurrencyId((prev) => prev || defaultId)
        setExchangeCurrencyId((prev) => prev || defaultId)
      }

      // Map employees for delivery contact person
      const rawEmployees = data?.employees || []
      setEmployeeOptions(
        rawEmployees.map((e) => ({
          value: e.employee_id,
          label: `${e.employee_full_name} (${e.employee_id})`,
        }))
      )

      // Map items (returned in direct mode)
      const rawItems = data?.items || []
      setItemOptions(
        rawItems.map((item) => ({
          value: String(item.id),
          label: item.sku ? `${item.name} (${item.sku})` : item.name,
        }))
      )

      // Map UOMs (returned in direct mode)
      const rawUoms = data?.uom || []
      setUomOptions(
        rawUoms.map((u) => ({
          value: String(u.id),
          label: u.symbol ? `${u.name} (${u.symbol})` : u.name,
        }))
      )

      // Populate raised_for_po options from utils if from_raised_po
      if (mode === 'from_raised_po') {
        const mapped = (data?.raised_for_po || []).map(sourceOption)
        initialRaisedForPoOptionsRef.current = mapped
        setSourceOptions(mapped)
      } else {
        initialRaisedForPoOptionsRef.current = []
        setSourceOptions([])
      }

      // Map terms and conditions
      setTermsAndConditionsList(data?.terms_and_conditions || [])
    } catch (err) {
      showToast(err.message || 'Failed to load configuration options.', 'danger')
    } finally {
      setLoadingOptions(false)
    }
  }, [companyId, setSourceOptions])

  // Fetch requisition lines when a Requisition No is selected
  const handleRaisedForPoChange = useCallback(async (val, overrideMode) => {
    setRaisedForPoId(val)
    if (!val) {
      selectedSourceOptionRef.current = null
    } else if (selectedSourceOptionRef.current?.value !== String(val)) {
      selectedSourceOptionRef.current = raisedForPoOptions.find((o) => o.value === String(val)) || null
    }
    if (!val) {
      setLineItems([])
      return
    }
    const mode = overrideMode || creationType
    setLoadingOptions(true)
    setError('')
    try {
      const data = await purchaseOrderApi.getUtils({
        company_id: companyId,
        po_creation_type: mode,
        raised_for_po_id: mode === 'from_requisition' ? undefined : val,
        requisition_pk: mode === 'from_requisition' ? val : undefined,
      })

      // Attempt to load and pre-fill additional entity, employee, and supplier data from the selected source
      const raisedEntity = data?.purchase_order || data?.requisition || data?.raised_for_po || data?.po || data || {}

      if (raisedEntity.supplier_id || raisedEntity.supplier) {
        setSupplierId(String(raisedEntity.supplier_id || raisedEntity.supplier?.id || raisedEntity.supplier || ''))
      }
      if (raisedEntity.purchase_currency_id || raisedEntity.purchase_currency) {
        setPurchaseCurrencyId(String(raisedEntity.purchase_currency_id || raisedEntity.purchase_currency?.id || raisedEntity.purchase_currency || ''))
      }
      if (raisedEntity.exchange_currency_id || raisedEntity.exchange_currency) {
        setExchangeCurrencyId(String(raisedEntity.exchange_currency_id || raisedEntity.exchange_currency?.id || raisedEntity.exchange_currency || ''))
      }
      if (raisedEntity.exchange_rate) {
        setExchangeRate(String(raisedEntity.exchange_rate))
      }
      if (raisedEntity.expected_delivery_date) {
        setExpectedDeliveryDate(raisedEntity.expected_delivery_date.split('T')[0])
      }
      if (raisedEntity.delivery_address) {
        setDeliveryAddress(raisedEntity.delivery_address)
      }
      if (raisedEntity.delivery_contact_person) {
        setDeliveryContactPerson(raisedEntity.delivery_contact_person)
      }
      if (raisedEntity.delivery_contact_person_contact_no || raisedEntity.delivery_contact_phone) {
        setDeliveryContactPhone(raisedEntity.delivery_contact_person_contact_no || raisedEntity.delivery_contact_phone)
      }
      if (raisedEntity.terms_and_conditions_id) {
        setTermsAndConditionsId(String(raisedEntity.terms_and_conditions_id))
      }
      if (raisedEntity.terms_and_conditions_text || raisedEntity.terms_and_conditions) {
        setTermsAndConditionsText(raisedEntity.terms_and_conditions_text || raisedEntity.terms_and_conditions || '')
      }
      if (raisedEntity.remarks) {
        setRemarks(raisedEntity.remarks)
      }

      const rawLines = data?.requisition_lines || data?.po_lines || data?.purchase_order_lines || data?.line_items || []
      setLineItems(
        rawLines.map((line) => ({
          checked: true,
          item_id: line.requisition_item?.id || line.requisition_item || line.item_id || line.item?.id || line.item || '',
          item_name: line.item_name || line.item?.name || line.requisition_item?.name || line.name || 'Unnamed Item',
          item_sku: line.item_sku || line.item?.sku || line.requisition_item?.sku || line.sku || '',
          order_unit_id: line.unit?.id || line.unit || line.order_unit_id || line.order_unit?.id || line.order_unit || '',
          unit_name: line.unit_name || line.unit?.name || line.order_unit_name || line.order_unit?.name || '',
          unit_symbol: line.unit_symbol || line.unit?.symbol || line.order_unit_symbol || line.order_unit?.symbol || '',
          // From a raise, only what is not already on another PO is left to order.
          ordered_quantity: line.remaining_po_quantity || line.requisition_quantity || line.quantity || line.ordered_quantity || '1',
          unit_price: line.unit_price || line.price || '0.00',
          description: line.specification || line.description || '',
          value_added_tax_percentage: line.value_added_tax_percentage || defaultVatPercent,
          advance_income_tax_percentage: line.advance_income_tax_percentage || defaultAitPercent,
          discount_amount: line.discount_amount || '0.000',
          tagged_requisition_line_id: line.id,
        }))
      )
    } catch (err) {
      showToast(err.message || 'Failed to load lines from selected source.', 'danger')
    } finally {
      setLoadingOptions(false)
    }
  }, [companyId, creationType, defaultVatPercent, defaultAitPercent, raisedForPoOptions])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      const mode = initialCreationType || ''
      const sourceId = initialRaisedForPoId || ''
      const sourceLabel = initialRaisedForPoLabel || ''

      setCreationType(mode)
      setRaisedForPoId(sourceId)
      searchSeqRef.current += 1

      if (sourceId && sourceLabel) {
        selectedSourceOptionRef.current = { value: String(sourceId), label: sourceLabel }
        setRaisedForPoOptions([selectedSourceOptionRef.current])
      } else {
        selectedSourceOptionRef.current = null
        setRaisedForPoOptions([])
      }

      setSupplierId('')
      setPurchaseCurrencyId('')
      setExchangeCurrencyId('')
      setExchangeRate('1.000')
      setDefaultVatPercent('15.000')
      setDefaultAitPercent('5.000')
      committedDefaultsRef.current = { value_added_tax_percentage: '15.000', advance_income_tax_percentage: '5.000' }
      setAdjustments([])
      setExpectedDeliveryDate('')
      setDeliveryAddress('')
      setDeliveryContactPerson('')
      setDeliveryContactPhone('')
      setRemarks('')
      setAdvanceRecoveryPercent('')
      setSettlementMode(SETTLE_SUPPLIER)
      setSettlementEmployeeId('')
      setShopBills([])
      setTermsAndConditionsList([])
      setTermsAndConditionsId('')
      setTermsAndConditionsText('')

      if (mode === 'direct') {
        setLineItems([
          {
            item_id: '',
            order_unit_id: '',
            ordered_quantity: '1',
            unit_price: '0.00',
            description: '',
            value_added_tax_percentage: '15.000',
            advance_income_tax_percentage: '5.000',
            discount_amount: '0.000',
          },
        ])
      } else {
        setLineItems([])
      }

      setError('')

      if (mode) {
        loadOptions(mode)
        if (sourceId) {
          handleRaisedForPoChange(sourceId, mode)
        }
      }
    }
  }, [show, initialCreationType, initialRaisedForPoId, initialRaisedForPoLabel]) // eslint-disable-line react-hooks/exhaustive-deps

  // Manage direct mode line items
  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        item_id: '',
        order_unit_id: '',
        ordered_quantity: '1',
        unit_price: '0.00',
        description: '',
        value_added_tax_percentage: defaultVatPercent,
        // Nothing is withheld from a cash memo.
        advance_income_tax_percentage: isEmployeeSettled ? '0.000' : defaultAitPercent,
        discount_amount: '0.000',
        // Items off one shop's bill are usually typed together, so a new row
        // starts on the same bill as the previous one.
        shop_bill_ref: prev.length ? prev[prev.length - 1].shop_bill_ref || '' : (shopBills[0]?.ref || ''),
      },
    ])
  }

  const removeLineItem = (index) => {
    setLineItems((prev) => prev.filter((_, idx) => idx !== index))
  }

  const updateLineItem = (index, key, val) => {
    setLineItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: val } : item))
    )
  }

  // When a default rate is changed (on blur, not per keystroke), lines still carrying the
  // previous default follow it; lines the user set to something else are left alone.
  const commitDefaultRate = (field, next, label) => {
    const prev = committedDefaultsRef.current[field]
    committedDefaultsRef.current[field] = next
    if (next === '' || sameRate(prev, next)) return
    const following = lineItems.filter((item) => sameRate(item[field], prev)).length
    if (!following) return
    setLineItems((current) =>
      current.map((item) => (sameRate(item[field], prev) ? { ...item, [field]: next } : item))
    )
    const kept = lineItems.length - following
    showToast(
      `${label} changed to ${formatPct(next)} on ${following} line${following === 1 ? '' : 's'} that used the old default`
        + (kept ? `; ${kept} customised line${kept === 1 ? '' : 's'} kept.` : '.'),
      'info'
    )
  }

  // Apply default tax values to all lines
  const applyDefaultVatToAll = () => {
    setLineItems((prev) =>
      prev.map((item) => ({ ...item, value_added_tax_percentage: defaultVatPercent }))
    )
    showToast('Applied VAT % to all items.', 'success')
  }

  const applyDefaultAitToAll = () => {
    setLineItems((prev) =>
      prev.map((item) => ({ ...item, advance_income_tax_percentage: defaultAitPercent }))
    )
    showToast('Applied AIT % to all items.', 'success')
  }

  // Totals — same arithmetic and rounding as the backend's recalculate_po_totals.
  const activeLines = useMemo(
    () => (creationType === 'direct' ? lineItems : lineItems.filter((item) => item.checked)),
    [lineItems, creationType]
  )
  const totals = useMemo(
    () => computePoTotals(activeLines.map(lineCalc), { adjustments }),
    [activeLines, adjustments]
  )

  const shopBillOptions = useMemo(
    () => shopBills
      .filter((bill) => bill.supplier_id)
      .map((bill) => ({ value: bill.ref, label: shopBillLabel(bill) })),
    [shopBills]
  )
  const lineSubtotal = useCallback((line) => lineCalc(line).total, [])

  // What the buyer is owed: the whole purchase, since they paid for all of it.
  const shopCount = useMemo(
    () => new Set(shopBills.filter((b) => b.supplier_id).map((b) => b.supplier_id)).size,
    [shopBills]
  )
  const challanCount = useMemo(
    () => shopBills.filter((b) => (b.challan_no || '').trim() || (b.invoice_no || '').trim()).length,
    [shopBills]
  )
  const settlementEmployeeName = useMemo(() => {
    const matched = employeeOptions.find((o) => String(o.value) === String(settlementEmployeeId))
    return matched?.label || 'the buyer'
  }, [employeeOptions, settlementEmployeeId])

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Basic Validation
    if (!companyId) {
      setError('Company is required.')
      return
    }
    if (!creationType) {
      setError('PO Creation Mode is required.')
      return
    }
    if (!['direct', 'from_raised_po', 'from_requisition'].includes(creationType)) {
      setError('Unsupported PO Creation Mode.')
      return
    }
    if (['from_raised_po', 'from_requisition'].includes(creationType) && !raisedForPoId) {
      setError(`${creationType === 'from_raised_po' ? 'Purchase Order' : 'Requisition'} No is required.`)
      return
    }
    if (creationType === 'direct' && !isEmployeeSettled && !supplierId) {
      setError('Supplier is required.')
      return
    }
    if (isEmployeeSettled) {
      if (!settlementEmployeeId) {
        setError('Choose who paid for this purchase.')
        return
      }
      if (shopBills.length === 0) {
        setError('Add at least one shop bill.')
        return
      }
      const shopProblems = validateShopBills(shopBills)
      if (shopProblems.length) {
        setError(shopProblems[0])
        return
      }
      const unassigned = lineItems.findIndex((line) => !line.shop_bill_ref)
      if (unassigned !== -1) {
        setError(`Row ${unassigned + 1}: choose the shop bill this item was bought on.`)
        return
      }
    }
    if (!purchaseCurrencyId || !exchangeCurrencyId) {
      setError('Currencies are required.')
      return
    }
    if (Number(exchangeRate) <= 0) {
      setError('Exchange rate must be greater than 0.')
      return
    }
    if (!expectedDeliveryDate) {
      setError('Expected Delivery Date is required.')
      return
    }
    const today = new Date().toISOString().split('T')[0]
    if (expectedDeliveryDate < today) {
      setError('Expected Delivery Date cannot be in the past.')
      return
    }
    if (!deliveryAddress) {
      setError('Delivery Address is required.')
      return
    }
    if (!termsAndConditionsId) {
      setError('Terms & Conditions Template is required.')
      return
    }
    const cleanedTerms = termsAndConditionsText.replace(/<[^>]*>/g, '').trim()
    if (!cleanedTerms) {
      setError('Terms & Conditions Text is required.')
      return
    }
    if (Number(defaultVatPercent) < 0) {
      setError('Default VAT percentage cannot be negative.')
      return
    }
    if (Number(defaultAitPercent) < 0) {
      setError('Default AIT percentage cannot be negative.')
      return
    }
    const adjustmentErrors = validateAdjustments(adjustments, totals.linesTotal, totals.taxable)
    if (adjustmentErrors.length) {
      setError(adjustmentErrors[0])
      return
    }

    const activeLineItems = creationType === 'direct'
      ? lineItems
      : lineItems.filter((line) => line.checked)

    if (activeLineItems.length === 0) {
      setError('Please add or select at least one line item.')
      return
    }

    // Validate line items
    for (let i = 0; i < activeLineItems.length; i++) {
      const line = activeLineItems[i]
      if (!line.item_id) {
        setError(`Item is missing at row ${i + 1}.`)
        return
      }
      if (!line.order_unit_id) {
        setError(`UOM is missing at row ${i + 1}.`)
        return
      }
      if (Number(line.ordered_quantity) <= 0) {
        setError(`Ordered quantity must be greater than 0 at row ${i + 1}.`)
        return
      }
      if (Number(line.unit_price) < 0) {
        setError(`Unit price cannot be negative at row ${i + 1}.`)
        return
      }
      if (Number(line.value_added_tax_percentage) < 0) {
        setError(`VAT percentage cannot be negative at row ${i + 1}.`)
        return
      }
      if (Number(line.advance_income_tax_percentage) < 0) {
        setError(`AIT percentage cannot be negative at row ${i + 1}.`)
        return
      }
      if (Number(line.discount_amount) < 0) {
        setError(`Discount amount cannot be negative at row ${i + 1}.`)
        return
      }
      const { gross } = lineCalc(line)
      if (Number(line.discount_amount) > gross) {
        setError(`Discount at row ${i + 1} (${formatAmount(line.discount_amount)}) is larger than its gross amount (${formatAmount(gross)}).`)
        return
      }
    }
    if (totals.grandTotal < 0) {
      setError('Grand total cannot be negative — reduce the deductions.')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        company_id: companyId,
        po_creation_type: creationType,
        raised_for_po_id: creationType === 'from_raised_po' ? Number(raisedForPoId) : null,
        requisition_id: creationType === 'from_requisition' ? raisedForPoId : null,
        requisition_pk: creationType === 'from_requisition' ? raisedForPoId : null,
        supplier_id: isEmployeeSettled ? null : (supplierId || null),
        settlement_mode: creationType === 'direct' ? settlementMode : SETTLE_SUPPLIER,
        settlement_employee_id: isEmployeeSettled ? settlementEmployeeId : null,
        shop_bills: isEmployeeSettled ? shopBillsPayload(shopBills) : undefined,
        purchase_currency_id: Number(purchaseCurrencyId),
        exchange_currency_id: Number(exchangeCurrencyId),
        exchange_rate: Number(exchangeRate).toFixed(3),
        default_value_added_tax_percentage: Number(defaultVatPercent).toFixed(3),
        // Nothing is withheld from a cash memo, and there is no supplier advance
        // to recover against.
        default_advance_income_tax_percentage: isEmployeeSettled
          ? '0.000'
          : Number(defaultAitPercent).toFixed(3),
        adjustments: adjustmentsPayload(adjustments),
        expected_delivery_date: expectedDeliveryDate,
        delivery_address: deliveryAddress,
        delivery_contact_person: deliveryContactPerson || null,
        delivery_contact_person_contact_no: deliveryContactPhone || null,
        terms_and_conditions_id: Number(termsAndConditionsId),
        terms_and_conditions_text: termsAndConditionsText,
        remarks: remarks || null,
        advance_recovery_percent: (isEmployeeSettled || advanceRecoveryPercent === '')
          ? null
          : Number(advanceRecoveryPercent).toFixed(3),
        line_items: activeLineItems.map((line) => {
          const itemPayload = {
            item_id: line.item_id,
            order_unit_id: line.order_unit_id,
            ordered_quantity: Number(line.ordered_quantity).toFixed(3),
            unit_price: Number(line.unit_price).toFixed(3),
            description: line.description || null,
            value_added_tax_percentage: Number(line.value_added_tax_percentage).toFixed(3),
            advance_income_tax_percentage: isEmployeeSettled
              ? '0.000'
              : Number(line.advance_income_tax_percentage).toFixed(3),
            discount_amount: Number(line.discount_amount).toFixed(3),
          }
          if (isEmployeeSettled) {
            itemPayload.shop_bill_ref = line.shop_bill_ref
          }
          if (['from_raised_po', 'from_requisition'].includes(creationType)) {
            itemPayload.tagged_requisition_line_id = line.tagged_requisition_line_id
          }
          return itemPayload
        }),
      }

      const res = await purchaseOrderApi.create(payload)
      showToast('Purchase Order created successfully!', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create Purchase Order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }


  return (
    <Modal show={show} onHide={onHide} centered size="xl" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-add-broken" />
          Create Purchase Order
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body style={{ maxHeight: '78vh', overflowY: 'auto' }}>


          {/* PO Creation Mode Dropdown */}
          <div className="bg-light-subtle p-3 rounded border mb-3">
            <Row className="g-3">
              <Col md={['from_raised_po', 'from_requisition'].includes(creationType) ? 6 : 12}>
                <Form.Group className="mb-0">
                  <UniversalSearchableDropdown
                    options={[
                      { label: 'Direct Purchase', value: 'direct' },
                      { label: 'From Requisition', value: 'from_requisition' },
                      { label: 'From Raised PO', value: 'from_raised_po' }
                    ]}
                    value={creationType}
                    onChange={(e) => {
                      const mode = e.target.value
                      setCreationType(mode)
                      setRaisedForPoId('')
                      selectedSourceOptionRef.current = null
                      searchSeqRef.current += 1
                      if (mode === 'direct') {
                        setLineItems([
                          {
                            item_id: '',
                            order_unit_id: '',
                            ordered_quantity: '1',
                            unit_price: '0.00',
                            description: '',
                            value_added_tax_percentage: defaultVatPercent,
                            advance_income_tax_percentage: defaultAitPercent,
                            discount_amount: '0.000',
                          },
                        ])
                      } else {
                        setLineItems([])
                      }
                      if (mode) {
                        loadOptions(mode)
                      }
                    }}
                    label="PO Creation Mode"
                    placeholder="Select PO Creation Mode..."
                    showIcon={false}
                    required
                    disabled={submitting}
                  />
                </Form.Group>
              </Col>

              {['from_raised_po', 'from_requisition'].includes(creationType) && (
                <Col md={6}>
                  <Form.Group className="mb-0">
                    <UniversalSearchableDropdown
                      options={raisedForPoOptions}
                      value={raisedForPoId}
                      label={creationType === 'from_requisition' ? 'Requisition No' : 'Raised Requisition No'}
                      onChange={(e) => handleRaisedForPoChange(e.target.value)}
                      placeholder={
                        creationType === 'from_requisition' ? 'Type search term to load Requisitions...' : 'Search raised requisitions...'
                      }
                      emptyPlaceholder={
                        creationType === 'from_requisition' ? 'Type search term to load Requisitions...' : 'No matching raised requisitions found.'
                      }
                      onSearchChange={
                        ['from_requisition', 'from_raised_po'].includes(creationType)
                          ? handleRequisitionSearchDebounced
                          : undefined
                      }
                      showIcon={false}
                      required
                      disabled={submitting || loadingOptions}
                    />
                  </Form.Group>
                </Col>
              )}
            </Row>
          </div>

          {creationType === 'direct' && (
            <div className="bg-light-subtle p-3 rounded border mb-3">
              <div className="fs-13 fw-semibold text-dark mb-2">Who pays the shops?</div>
              <div className="d-flex flex-wrap gap-2">
                {[
                  {
                    value: SETTLE_SUPPLIER,
                    icon: 'solar:shop-broken',
                    title: 'Supplier on credit',
                    hint: 'One listed supplier bills the company and is paid later.',
                  },
                  {
                    value: SETTLE_EMPLOYEE,
                    icon: 'solar:wallet-money-broken',
                    title: 'Employee paid cash at local shops',
                    hint: 'Several shops, each with its own challan. Settled with the buyer.',
                  },
                ].map((option) => {
                  const selected = settlementMode === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`btn text-start flex-grow-1 ${selected ? 'btn-primary' : 'btn-outline-secondary'}`}
                      style={{ minWidth: '260px' }}
                      disabled={submitting}
                      onClick={() => {
                        if (settlementMode === option.value) return
                        setSettlementMode(option.value)
                        if (option.value === SETTLE_EMPLOYEE) {
                          setSupplierId('')
                          setAdvanceRecoveryPercent('')
                          setDefaultAitPercent('0.000')
                          committedDefaultsRef.current.advance_income_tax_percentage = '0.000'
                          const firstBill = newShopBill()
                          setShopBills([firstBill])
                          setLineItems((prev) => prev.map((line) => ({
                            ...line,
                            advance_income_tax_percentage: '0.000',
                            shop_bill_ref: firstBill.ref,
                          })))
                          if (!settlementEmployeeId) {
                            setSettlementEmployeeId(currentEmployeeId || '')
                          }
                        } else {
                          setShopBills([])
                          setSettlementEmployeeId('')
                          setLineItems((prev) => prev.map(({ shop_bill_ref, ...line }) => line))
                        }
                      }}
                    >
                      <span className="d-flex align-items-center gap-2 fw-semibold">
                        <IconifyIcon icon={option.icon} />
                        {option.title}
                      </span>
                      <span className={`d-block fs-11 mt-1 ${selected ? 'text-white-50' : 'text-muted'}`}>
                        {option.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {!creationType && (
            <div className="text-center py-5 border border-dashed rounded bg-light">
              <IconifyIcon icon="solar:document-add-broken" className="fs-36 text-muted mb-2 d-block mx-auto" />
              <div className="text-muted fw-semibold fs-14">Choose a creation mode above to create your Purchase Order</div>
            </div>
          )}

          {['direct', 'from_raised_po', 'from_requisition'].includes(creationType) && (
            <>

              {/* Section 1: General PO Info */}
              <div className="bg-light-subtle p-3 rounded mb-3 border">
                <h5 className="fs-14 fw-semibold text-dark mb-3 d-flex align-items-center gap-1 border-bottom pb-2">
                  <IconifyIcon icon="solar:info-square-broken" className="text-primary" />
                  Purchase & Supplier Information
                </h5>
                {loadingOptions ? (
                  <div className="text-center py-4">
                    <Spinner size="md" className="text-primary mb-2" />
                    <div className="text-muted fs-13">Loading configuration options...</div>
                  </div>
                ) : (
                  <Row className="g-3">
                    <Col lg={6} xl={3}>
                      <Form.Group>
                        {isEmployeeSettled ? (
                          <>
                            <UniversalSearchableDropdown
                              options={employeeOptions}
                              value={settlementEmployeeId}
                              label="Purchased by"
                              onChange={(e) => setSettlementEmployeeId(e.target.value)}
                              placeholder="Select the buyer..."
                              showIcon={false}
                              required
                              disabled={submitting}
                              truncateLength={28}
                            />
                            <Form.Text className="text-muted fs-11">
                              The company settles with this person, not with the shops.
                            </Form.Text>
                          </>
                        ) : (
                          <UniversalSearchableDropdown
                            options={supplierOptions}
                            value={supplierId}
                            label="Supplier"
                            onChange={(e) => setSupplierId(e.target.value)}
                            placeholder="Select Supplier..."
                            showIcon={false}
                            required
                            disabled={submitting}
                            truncateLength={28}
                          />
                        )}
                      </Form.Group>
                    </Col>

                    <Col lg={6} xl={3}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Expected Delivery Date <span className="text-danger">*</span></Form.Label>
                        <UniversalDatePicker
                          type="date"
                          value={expectedDeliveryDate}
                          onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                          required
                          min={new Date().toISOString().split('T')[0]}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={6} xl={3}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={employeeOptions}
                          value={deliveryContactPerson}
                          label="Delivery Contact Person"
                          onChange={(e) => setDeliveryContactPerson(e.target.value)}
                          placeholder="Select Person..."
                          showIcon={false}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={6} xl={3}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Contact Person Phone</Form.Label>
                        <Form.Control
                          type="text"
                          placeholder="Enter phone number..."
                          value={deliveryContactPhone}
                          onChange={(e) => {
                            const val = e.target.value
                            const cleaned = val.startsWith('+')
                              ? '+' + val.slice(1).replace(/[^0-9]/g, '')
                              : val.replace(/[^0-9]/g, '')
                            setDeliveryContactPhone(cleaned)
                          }}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12} lg={8}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Delivery Address <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={1}
                          placeholder="Enter delivery address..."
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    {/* Financial Fields */}
                    <Col lg={4}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={currencyOptions}
                          value={purchaseCurrencyId}
                          label="Purchase Currency"
                          onChange={(e) => setPurchaseCurrencyId(e.target.value)}
                          placeholder="Select Currency"
                          showIcon={false}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={currencyOptions}
                          value={exchangeCurrencyId}
                          label="Exchange Currency"
                          onChange={(e) => setExchangeCurrencyId(e.target.value)}
                          placeholder="Select Currency"
                          showIcon={false}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Exchange Rate <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={exchangeRate}
                          onChange={(e) => setExchangeRate(e.target.value)}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex justify-content-between align-items-center">
                          <span>Default VAT % <span className="text-muted fw-normal fs-11">(pre-fills lines)</span></span>
                          {lineItems.length > 0 && (
                            <button
                              type="button"
                              onClick={applyDefaultVatToAll}
                              className="btn btn-link p-0 text-primary fs-11"
                              disabled={submitting}
                            >
                              Apply to all lines
                            </button>
                          )}
                        </Form.Label>
                        <div className="input-group">
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            value={defaultVatPercent}
                            onChange={(e) => setDefaultVatPercent(e.target.value)}
                            onBlur={(e) => commitDefaultRate('value_added_tax_percentage', e.target.value, 'VAT')}
                            disabled={submitting}
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        <DefaultRateStatus lines={activeLines} field="value_added_tax_percentage" rate={defaultVatPercent} />
                      </Form.Group>
                    </Col>

                    {!isEmployeeSettled && (
                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex justify-content-between align-items-center">
                          <span>Default AIT % <span className="text-muted fw-normal fs-11">(pre-fills lines)</span></span>
                          {lineItems.length > 0 && (
                            <button
                              type="button"
                              onClick={applyDefaultAitToAll}
                              className="btn btn-link p-0 text-primary fs-11"
                              disabled={submitting}
                            >
                              Apply to all lines
                            </button>
                          )}
                        </Form.Label>
                        <div className="input-group">
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            value={defaultAitPercent}
                            onChange={(e) => setDefaultAitPercent(e.target.value)}
                            onBlur={(e) => commitDefaultRate('advance_income_tax_percentage', e.target.value, 'AIT')}
                            disabled={submitting}
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        <DefaultRateStatus lines={activeLines} field="advance_income_tax_percentage" rate={defaultAitPercent} />
                      </Form.Group>
                    </Col>
                    )}

                    {!isEmployeeSettled && (
                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          Advance Recovery % <span className="text-muted fw-normal fs-11">(optional)</span>
                        </Form.Label>
                        <div className="input-group">
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            max="100"
                            placeholder="As much as available"
                            value={advanceRecoveryPercent}
                            onChange={(e) => setAdvanceRecoveryPercent(e.target.value)}
                            disabled={submitting}
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                          Share of each bill on this PO suggested for recovery from the vendor&apos;s open advances.
                        </Form.Text>
                      </Form.Group>
                    </Col>
                    )}

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Remarks</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          placeholder="Enter general remarks..."
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                )}
              </div>

              {/* Section 2: Terms & Conditions */}
              <div className="bg-light-subtle p-3 rounded mb-3 border">
                <h5 className="fs-14 fw-semibold text-dark mb-3 d-flex align-items-center gap-1 border-bottom pb-2">
                  <IconifyIcon icon="solar:document-text-broken" className="text-primary" />
                  Terms & Conditions
                </h5>
                <Row className="g-3">
                  <Col md={12}>
                    <Form.Group>
                      <UniversalSearchableDropdown
                        options={termsOptions}
                        value={termsAndConditionsId}
                        onChange={(e) => handleTermsChange(e.target.value)}
                        label="Terms & Conditions Template"
                        placeholder="Select Terms & Conditions template..."
                        showIcon={false}
                        required
                        disabled={submitting || loadingOptions}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group className="mb-0">
                      <Form.Label className="fw-semibold">
                        Terms & Conditions Text <span className="text-danger">*</span>
                      </Form.Label>
                      <div className="quill-editor-wrapper bg-white rounded border">
                        <ReactQuill
                          theme="snow"
                          value={termsAndConditionsText}
                          onChange={(val) => setTermsAndConditionsText(val)}
                          modules={quillModules}
                          placeholder="Select a template to load its terms & conditions text here. You can then edit it..."
                          readOnly={submitting}
                        />
                      </div>
                    </Form.Group>
                  </Col>
                </Row>
              </div>

              {/* Section 2b: Shop bills — only on an employee-paid purchase */}
              {isEmployeeSettled && (
                <div className="bg-light-subtle p-3 rounded mb-3 border">
                  <div className="d-flex justify-content-between align-items-center mb-3 border-bottom pb-2">
                    <h5 className="fs-14 fw-semibold text-dark mb-0 d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:bill-list-broken" className="text-primary" />
                      Shop bills
                    </h5>
                    <span className="text-muted fs-11">
                      One card per challan or cash memo the buyer is holding.
                    </span>
                  </div>
                  <ShopBillsEditor
                    bills={shopBills}
                    onChange={setShopBills}
                    shopOptions={supplierOptions}
                    onShopCreated={(option) => {
                      setSupplierOptions((prev) => (
                        prev.some((o) => String(o.value) === String(option.value))
                          ? prev
                          : [option, ...prev]
                      ))
                    }}
                    lineItems={lineItems}
                    currencySymbol=""
                    lineSubtotal={lineSubtotal}
                    disabled={submitting}
                  />
                </div>
              )}

              {/* Section 3: Line Items */}
              <div className="bg-light-subtle p-3 rounded mb-3 border">
                <div className="d-flex justify-content-between align-items-center mb-3 border-bottom pb-2">
                  <h5 className="fs-14 fw-semibold text-dark mb-0 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:playlist-2-broken" className="text-primary" />
                    PO Line Items
                  </h5>
                </div>

                {['from_raised_po', 'from_requisition'].includes(creationType) && !raisedForPoId ? (
                  <div className="text-center py-5 border border-dashed rounded bg-light">
                    <IconifyIcon icon="solar:document-add-broken" className="fs-36 text-muted mb-2 d-block mx-auto" />
                    <div className="text-muted fw-semibold fs-14">
                      Please select a {creationType === 'from_raised_po' ? 'Purchase Order' : 'Requisition'} No above to load line items
                    </div>
                  </div>
                ) : lineItems.length === 0 ? (
                  <div className="text-center py-5 border border-dashed rounded bg-light">
                    <IconifyIcon icon="solar:playlist-2-broken" className="fs-36 text-muted mb-2 d-block mx-auto" />
                    <div className="text-muted fw-semibold fs-14 mb-3">No items added to this Purchase Order</div>
                    {creationType === 'direct' && (
                      <Button
                        variant="soft-primary"
                        size="sm"
                        onClick={addLineItem}
                        disabled={submitting || loadingOptions}
                      >
                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                        Add First Item
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table bordered hover className="align-middle fs-13" style={{ minWidth: '100%' }}>
                      <thead className="table-light">
                        <tr>
                          {isEmployeeSettled && (
                            <th style={{ width: '200px', minWidth: '200px' }}>
                              Shop bill <span className="text-danger">*</span>
                            </th>
                          )}
                          <th style={{ minWidth: '280px' }}>Item Details & Specs <span className="text-danger">*</span></th>
                          <th style={{ width: '230px', minWidth: '230px' }}>Qty & UOM <span className="text-danger">*</span></th>
                          <th style={{ width: '180px', minWidth: '180px' }}>Price & Discount <span className="text-danger">*</span></th>
                          <th style={{ width: '140px', minWidth: '140px' }}>Taxes (VAT / AIT)</th>
                          <th style={{ width: '130px', minWidth: '130px' }} className="text-end">Line Total</th>
                          <th style={{ width: '60px', minWidth: '60px' }} className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lineItems.map((item, index) => {
                          const calc = lineCalc(item)
                          const discountTooBig = calc.discount > calc.gross
                          const vatDiffers = !sameRate(item.value_added_tax_percentage, defaultVatPercent)
                          const aitDiffers = !sameRate(item.advance_income_tax_percentage, defaultAitPercent)

                          const isDirect = creationType === 'direct'

                          return (
                            <tr
                              key={index}
                              className="po-line-row"
                              style={{ opacity: (!isDirect && !item.checked) ? 0.6 : 1 }}
                            >
                              {isEmployeeSettled && (
                                <td>
                                  <UniversalSearchableDropdown
                                    options={shopBillOptions}
                                    value={item.shop_bill_ref || ''}
                                    onChange={(e) => updateLineItem(index, 'shop_bill_ref', e.target.value)}
                                    placeholder="Which shop?"
                                    emptyPlaceholder="Add a shop bill above first"
                                    showIcon={false}
                                    disabled={submitting}
                                    truncateLength={22}
                                  />
                                  {!item.shop_bill_ref && (
                                    <div className="text-danger fs-11 mt-1">
                                      Choose the bill this item is on.
                                    </div>
                                  )}
                                </td>
                              )}

                              {/* Item Selector & Description */}
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  {!isDirect ? (
                                    <div className="d-flex align-items-center gap-2 mb-1">
                                      <Form.Check
                                        type="checkbox"
                                        checked={!!item.checked}
                                        onChange={(e) => {
                                          updateLineItem(index, 'checked', e.target.checked)
                                        }}
                                        disabled={submitting}
                                        id={`po-line-chk-${index}`}
                                      />
                                      <label
                                        htmlFor={`po-line-chk-${index}`}
                                        className="fw-semibold text-dark mb-0 cursor-pointer"
                                      >
                                        {item.item_name} {item.item_sku && `(${item.item_sku})`}
                                      </label>
                                    </div>
                                  ) : (
                                    <UniversalSearchableDropdown
                                      options={itemOptions}
                                      value={item.item_id}
                                      onChange={(e) => updateLineItem(index, 'item_id', e.target.value)}
                                      placeholder="Choose Item..."
                                      showIcon={false}
                                      compact
                                      disabled={submitting}
                                      truncateLength={30}
                                    />
                                  )}
                                  <Form.Control
                                    as="textarea"
                                    rows={2}
                                    placeholder="Specs / Line remarks..."
                                    value={item.description || ''}
                                    onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                                    className="form-control-sm mt-1"
                                    disabled={submitting || (!isDirect && !item.checked)}
                                  />
                                </div>
                              </td>

                              {/* Quantity & UOM (Stacked) */}
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '32px' }}>Qty:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.ordered_quantity}
                                      onChange={(e) => updateLineItem(index, 'ordered_quantity', e.target.value)}
                                      className="form-control-sm"
                                      required={isDirect || item.checked}
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '32px' }}>UOM:</span>
                                    {!isDirect ? (
                                      <span className="badge bg-secondary-subtle text-secondary py-1 px-2 border fs-12 w-100 text-start text-truncate">
                                        {item.unit_name || item.unit_symbol || '—'}
                                      </span>
                                    ) : (
                                      <div style={{ flex: 1 }}>
                                        <UniversalSearchableDropdown
                                          options={uomOptions}
                                          value={item.order_unit_id}
                                          onChange={(e) => updateLineItem(index, 'order_unit_id', e.target.value)}
                                          placeholder="Choose UOM"
                                          showIcon={false}
                                          compact
                                          required
                                          disabled={submitting}
                                          truncateLength={15}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* Price & Discount (Stacked) */}
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '32px' }}>Price:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.unit_price}
                                      onChange={(e) => updateLineItem(index, 'unit_price', e.target.value)}
                                      className="form-control-sm"
                                      required={isDirect || item.checked}
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                  <div className="d-flex justify-content-between fs-11 px-1 py-1 rounded bg-light border">
                                    <span className="text-muted" title="Quantity × unit price">Gross</span>
                                    <span className="fw-semibold font-monospace text-dark">{formatAmount(calc.gross)}</span>
                                  </div>
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '32px' }}>Disc:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.discount_amount}
                                      onChange={(e) => updateLineItem(index, 'discount_amount', e.target.value)}
                                      className="form-control-sm"
                                      isInvalid={discountTooBig}
                                      title={discountTooBig ? 'Discount is larger than the gross amount' : undefined}
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                </div>
                              </td>

                              {/* Taxes: VAT & AIT (Stacked) */}
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '35px' }}>VAT%:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.value_added_tax_percentage}
                                      onChange={(e) => updateLineItem(index, 'value_added_tax_percentage', e.target.value)}
                                      className={`form-control-sm ${vatDiffers ? 'border-warning bg-warning-subtle' : ''}`}
                                      title={vatDiffers ? `Differs from the default VAT ${formatPct(defaultVatPercent)}` : undefined}
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                  <div className="text-end fs-11 font-monospace text-success">+ {formatAmount(calc.vat)}</div>
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '35px' }}>AIT%:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.advance_income_tax_percentage}
                                      onChange={(e) => updateLineItem(index, 'advance_income_tax_percentage', e.target.value)}
                                      className={`form-control-sm ${aitDiffers ? 'border-warning bg-warning-subtle' : ''}`}
                                      title={aitDiffers ? `Differs from the default AIT ${formatPct(defaultAitPercent)}` : undefined}
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                  <div className="text-end fs-11 font-monospace text-danger">− {formatAmount(calc.ait)}</div>
                                </div>
                              </td>

                              {/* Total */}
                              <td className="text-end pr-2 pt-3">
                                <LineTotalWithReceipt
                                  calc={calc}
                                  qty={item.ordered_quantity}
                                  unitPrice={item.unit_price}
                                  unitSymbol={item.unit_symbol}
                                  preview
                                />
                              </td>

                              {/* Action Button */}
                              <td className="text-center pt-3">
                                {isDirect ? (
                                  <Button
                                    variant="soft-danger"
                                    onClick={() => removeLineItem(index)}
                                    disabled={submitting || lineItems.length <= 1}
                                    className="d-inline-flex align-items-center justify-content-center text-danger"
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      padding: 0,
                                      ...((submitting || lineItems.length <= 1) ? {
                                        backgroundColor: '#f8f9fa',
                                        color: '#adb5bd',
                                        border: '1px solid #dee2e6',
                                        cursor: 'not-allowed',
                                        opacity: 0.7
                                      } : {})
                                    }}
                                  >
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-16" style={{ color: (submitting || lineItems.length <= 1) ? '#adb5bd' : undefined }} />
                                  </Button>
                                ) : (
                                  <span className="text-muted fs-11">—</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                        {creationType === 'direct' && (
                          <tr>
                            <td colSpan={6} className="py-2 border-0 bg-transparent">
                              <Button
                                variant="soft-primary"
                                size="sm"
                                onClick={addLineItem}
                                disabled={submitting || loadingOptions}
                                className="d-inline-flex align-items-center gap-1"
                              >
                                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                                Add Item
                              </Button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                )}

                {activeLines.length > 0 && (
                  <div className="mt-3">
                    <PoAdjustmentsEditor
                      rows={adjustments}
                      onChange={setAdjustments}
                      linesTotal={totals.linesTotal}
                      disabled={submitting}
                    />
                  </div>
                )}

                {isEmployeeSettled && activeLines.length > 0 && (
                  <div className="border rounded bg-white p-2 mt-3 d-flex flex-wrap align-items-center gap-2 fs-13">
                    <IconifyIcon icon="solar:wallet-money-broken" className="text-primary" />
                    <span className="fw-semibold text-dark">
                      {shopCount} shop{shopCount === 1 ? '' : 's'}
                    </span>
                    <span className="text-muted">·</span>
                    <span className="fw-semibold text-dark">
                      {challanCount} challan{challanCount === 1 ? '' : 's'}
                    </span>
                    <span className="text-muted">·</span>
                    <span className="fw-semibold text-dark">{formatAmount(totals.grandTotal)}</span>
                    <span className="text-muted">to settle with {settlementEmployeeName}</span>
                  </div>
                )}

                {activeLines.length > 0 && (
                  <Row className="g-3 mt-1">
                    <Col lg={5}>
                      <div className="border rounded bg-white p-3 h-100 fs-12">
                        <div className="fw-semibold text-dark mb-2 d-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-primary" />
                          How the total is built
                        </div>
                        <ol className="ps-3 mb-2 text-muted">
                          <li className="mb-1"><b className="text-dark">Gross</b> = quantity × unit price, per line.</li>
                          <li className="mb-1"><span className="text-danger fw-semibold">− Line discount</span> → taxable value.</li>
                          <li className="mb-1">
                            <span className="text-success fw-semibold">+ VAT</span> at each line&apos;s own rate, on the
                            taxable value → subtotal after VAT.
                          </li>
                          <li className="mb-1">
                            <span className="text-danger fw-semibold">− AIT (withheld)</span> at each line&apos;s own
                            rate, on the taxable value → lines total.
                          </li>
                          <li>
                            <span className="text-success fw-semibold">+ added</span> /{' '}
                            <span className="text-danger fw-semibold">− deducted</span> PO-level adjustments apply once
                            to the whole PO → <b className="text-dark">net payable</b>. Those in item cost also raise or
                            lower the received stock cost.
                          </li>
                        </ol>
                        <div className="text-muted border-top pt-2">
                          Default VAT/AIT only pre-fill lines. Rates highlighted in{' '}
                          <span className="px-1 rounded bg-warning-subtle text-warning-emphasis">amber</span> differ from the default.
                          Hover a line total for its breakdown.
                        </div>
                      </div>
                    </Col>
                    <Col lg={7}>
                      <div className="border rounded bg-white p-3 h-100">
                        <TotalsWaterfall
                          rows={buildWaterfallRows(totals, {
                            linesTotalHint: 'Sum of the line totals above',
                            emptyAdjustmentsHint: 'None added',
                            settleWith: isEmployeeSettled ? settlementEmployeeName : undefined,
                          })}
                        />
                      </div>
                    </Col>
                  </Row>
                )}
              </div>



            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-top py-2 bg-light">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            cancelVariant="light"
            primaryLabel={submitting ? 'Creating…' : 'Create Purchase Order'}
            primaryLoading={submitting}
            primaryDisabled={
              submitting ||
              loadingOptions ||
              !creationType ||
              ((creationType === 'from_raised_po' || creationType === 'from_requisition') && !raisedForPoId) ||
              (creationType === 'direct' ? lineItems.length === 0 : lineItems.filter((li) => li.checked).length === 0) ||
              (isEmployeeSettled && (
                shopBills.length === 0 ||
                validateShopBills(shopBills).length > 0 ||
                !settlementEmployeeId ||
                lineItems.some((line) => !line.shop_bill_ref)
              )) ||
              !termsAndConditionsId ||
              !termsAndConditionsText.replace(/<[^>]*>/g, '').trim()
            }
          />
        </Modal.Footer>
        <style jsx global>{`
          .po-line-row td {
            padding-top: 12px !important;
            padding-bottom: 12px !important;
            border-bottom: 2px solid var(--bs-border-color) !important;
          }
          .quill-editor-wrapper .ql-toolbar {
            border: none;
            border-bottom: 1px solid #dee2e6;
          }
          .quill-editor-wrapper .ql-container {
            border: none;
          }
          .quill-editor-wrapper .ql-editor {
            min-height: 180px;
            max-height: 320px;
            font-size: 13px;
          }
        `}</style>
      </Form>
    </Modal>
  )
}

export default CreatePurchaseOrderModal
