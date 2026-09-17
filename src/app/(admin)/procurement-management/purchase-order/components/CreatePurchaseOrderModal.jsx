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
import { formatNumber } from '@/utils/numberFormatter'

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
  const [discountAmount, setDiscountAmount] = useState('0.000')
  const [othersParticulars, setOthersParticulars] = useState('')
  const [othersAmount, setOthersAmount] = useState('0.000')
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryContactPerson, setDeliveryContactPerson] = useState('')
  const [deliveryContactPhone, setDeliveryContactPhone] = useState('')
  const [remarks, setRemarks] = useState('')
  const [termsAndConditionsId, setTermsAndConditionsId] = useState('')
  const [termsAndConditionsText, setTermsAndConditionsText] = useState('')

  // Line Items State
  // { item_id, order_unit_id, ordered_quantity, unit_price, description, value_added_tax_percentage, advance_income_tax_percentage, discount_amount }
  const [lineItems, setLineItems] = useState([])

  const searchTimeoutRef = useRef(null)
  const initialRaisedForPoOptionsRef = useRef([])

  // Fetch requisition list on search change
  const handleRequisitionSearch = useCallback(async (searchKeyword) => {
    if (!companyId) return
    if (!searchKeyword || !searchKeyword.trim()) {
      if (creationType === 'from_raised_po') {
        setRaisedForPoOptions(initialRaisedForPoOptionsRef.current || [])
      } else {
        setRaisedForPoOptions([])
      }
      return
    }

    try {
      const response = await purchaseOrderApi.getRequisitionList({
        company_id: companyId,
        search: searchKeyword,
        po_creation_type: creationType,
      })

      const list = Array.isArray(response)
        ? response
        : (response?.requisition || response?.raised_for_po || response?.results || [])

      setRaisedForPoOptions(
        list.map((item) => ({
          value: String(item.id),
          label: item.raised_no || item.raised_for_po_no || item.po_no || item.purchase_order_no || item.requisition_no || item.requisition_number || String(item.id),
        }))
      )
    } catch (err) {
      console.error('Failed to search options:', err)
    }
  }, [companyId, creationType])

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
        const rawRaisedForPos = data?.raised_for_po || []
        const mapped = rawRaisedForPos.map((r) => ({
          value: String(r.id),
          label: r.raised_no || r.raised_for_po_no || r.po_no || r.purchase_order_no || r.requisition_no || r.requisition_number || String(r.id),
        }))
        initialRaisedForPoOptionsRef.current = mapped
        setRaisedForPoOptions(mapped)
      } else {
        initialRaisedForPoOptionsRef.current = []
        setRaisedForPoOptions([])
      }

      // Map terms and conditions
      setTermsAndConditionsList(data?.terms_and_conditions || [])
    } catch (err) {
      showToast(err.message || 'Failed to load configuration options.', 'danger')
    } finally {
      setLoadingOptions(false)
    }
  }, [companyId])

  // Fetch requisition lines when a Requisition No is selected
  const handleRaisedForPoChange = useCallback(async (val, overrideMode) => {
    setRaisedForPoId(val)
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
          ordered_quantity: line.requisition_quantity || line.quantity || line.ordered_quantity || '1',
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
  }, [companyId, creationType, defaultVatPercent, defaultAitPercent])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      const mode = initialCreationType || ''
      const sourceId = initialRaisedForPoId || ''
      const sourceLabel = initialRaisedForPoLabel || ''

      setCreationType(mode)
      setRaisedForPoId(sourceId)

      if (sourceId && sourceLabel) {
        setRaisedForPoOptions([
          { value: String(sourceId), label: sourceLabel }
        ])
      } else {
        setRaisedForPoOptions([])
      }

      setSupplierId('')
      setPurchaseCurrencyId('')
      setExchangeCurrencyId('')
      setExchangeRate('1.000')
      setDefaultVatPercent('15.000')
      setDefaultAitPercent('5.000')
      setDiscountAmount('0.000')
      setOthersParticulars('')
      setOthersAmount('0.000')
      setExpectedDeliveryDate('')
      setDeliveryAddress('')
      setDeliveryContactPerson('')
      setDeliveryContactPhone('')
      setRemarks('')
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
        advance_income_tax_percentage: defaultAitPercent,
        discount_amount: '0.000',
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

  // Totals calculations
  const totals = useMemo(() => {
    let subtotal = 0
    let vatAmount = 0
    let aitAmount = 0
    let itemDiscounts = 0

    const activeLines = creationType === 'direct'
      ? lineItems
      : lineItems.filter((item) => item.checked)

    activeLines.forEach((item) => {
      const qty = Number(item.ordered_quantity) || 0
      const price = Number(item.unit_price) || 0
      const lineSubtotal = qty * price
      const vatPercent = Number(item.value_added_tax_percentage) || 0
      const aitPercent = Number(item.advance_income_tax_percentage) || 0
      const lineDiscount = Number(item.discount_amount) || 0

      subtotal += lineSubtotal
      vatAmount += (lineSubtotal * vatPercent) / 100
      aitAmount += (lineSubtotal * aitPercent) / 100
      itemDiscounts += lineDiscount
    })

    const parentDiscount = Number(discountAmount) || 0
    const parentOthers = Number(othersAmount) || 0
    const grandTotal = subtotal + vatAmount - aitAmount - itemDiscounts - parentDiscount + parentOthers

    return {
      subtotal,
      vatAmount,
      aitAmount,
      itemDiscounts,
      grandTotal: Math.max(0, grandTotal),
    }
  }, [lineItems, discountAmount, othersAmount, creationType])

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
    if (creationType === 'direct' && !supplierId) {
      setError('Supplier is required.')
      return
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
    if (Number(discountAmount) < 0) {
      setError('Discount amount cannot be negative.')
      return
    }
    if (Number(othersAmount) < 0) {
      setError('Others amount cannot be negative.')
      return
    }
    if (Number(othersAmount) > 0 && !othersParticulars) {
      setError('Others Particulars Description is required when Others Amount is provided.')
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
    }

    setSubmitting(true)
    try {
      const payload = {
        company_id: companyId,
        po_creation_type: creationType,
        raised_for_po_id: creationType === 'from_raised_po' ? Number(raisedForPoId) : null,
        requisition_id: creationType === 'from_requisition' ? raisedForPoId : null,
        requisition_pk: creationType === 'from_requisition' ? raisedForPoId : null,
        supplier_id: supplierId || null,
        purchase_currency_id: Number(purchaseCurrencyId),
        exchange_currency_id: Number(exchangeCurrencyId),
        exchange_rate: Number(exchangeRate).toFixed(3),
        value_added_tax_percentage: Number(defaultVatPercent).toFixed(3),
        advance_income_tax_percentage: Number(defaultAitPercent).toFixed(3),
        additional_discount_amount: Number(discountAmount).toFixed(3),
        others_additional_particulars: Number(othersAmount) > 0 ? (othersParticulars || null) : null,
        others_additional_particulars_amount: Number(othersAmount).toFixed(3),
        expected_delivery_date: expectedDeliveryDate,
        delivery_address: deliveryAddress,
        delivery_contact_person: deliveryContactPerson || null,
        delivery_contact_person_contact_no: deliveryContactPhone || null,
        terms_and_conditions_id: Number(termsAndConditionsId),
        terms_and_conditions_text: termsAndConditionsText,
        remarks: remarks || null,
        line_items: activeLineItems.map((line) => {
          const itemPayload = {
            item_id: line.item_id,
            order_unit_id: line.order_unit_id,
            ordered_quantity: Number(line.ordered_quantity).toFixed(3),
            unit_price: Number(line.unit_price).toFixed(3),
            description: line.description || null,
            value_added_tax_percentage: Number(line.value_added_tax_percentage).toFixed(3),
            advance_income_tax_percentage: Number(line.advance_income_tax_percentage).toFixed(3),
            discount_amount: Number(line.discount_amount).toFixed(3),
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

  const formatCurrency = (val) => {
    return formatNumber(val)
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
                          <span>Default VAT %</span>
                          {lineItems.length > 0 && (
                            <span
                              onClick={applyDefaultVatToAll}
                              className="text-primary cursor-pointer fs-11"
                              style={{ textDecoration: 'underline' }}
                            >
                              Apply to All
                            </span>
                          )}
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          value={defaultVatPercent}
                          onChange={(e) => setDefaultVatPercent(e.target.value)}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex justify-content-between align-items-center">
                          <span>Default AIT %</span>
                          {lineItems.length > 0 && (
                            <span
                              onClick={applyDefaultAitToAll}
                              className="text-primary cursor-pointer fs-11"
                              style={{ textDecoration: 'underline' }}
                            >
                              Apply to All
                            </span>
                          )}
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          value={defaultAitPercent}
                          onChange={(e) => setDefaultAitPercent(e.target.value)}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Discount Amount</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col lg={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Others Amount</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          value={othersAmount}
                          onChange={(e) => setOthersAmount(e.target.value)}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    {Number(othersAmount) > 0 && (
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold">Others Particulars Description <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. Shipping charges, handling fees..."
                            value={othersParticulars}
                            onChange={(e) => setOthersParticulars(e.target.value)}
                            required
                            disabled={submitting}
                          />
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
                          <th style={{ minWidth: '280px' }}>Item Details & Specs <span className="text-danger">*</span></th>
                          <th style={{ width: '230px', minWidth: '230px' }}>Qty & UOM <span className="text-danger">*</span></th>
                          <th style={{ width: '180px', minWidth: '180px' }}>Price & Discount <span className="text-danger">*</span></th>
                          <th style={{ width: '140px', minWidth: '140px' }}>Taxes (VAT / AIT)</th>
                          <th style={{ width: '120px', minWidth: '120px' }}>Total</th>
                          <th style={{ width: '60px', minWidth: '60px' }} className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lineItems.map((item, index) => {
                          const qty = Number(item.ordered_quantity) || 0
                          const price = Number(item.unit_price) || 0
                          const vatPercent = Number(item.value_added_tax_percentage) || 0
                          const aitPercent = Number(item.advance_income_tax_percentage) || 0
                          const discount = Number(item.discount_amount) || 0

                          const sub = qty * price
                          const vat = (sub * vatPercent) / 100
                          const ait = (sub * aitPercent) / 100
                          const itemTotal = Math.max(0, sub + vat - ait - discount)

                          const isDirect = creationType === 'direct'

                          return (
                            <tr
                              key={index}
                              className="po-line-row"
                              style={{ opacity: (!isDirect && !item.checked) ? 0.6 : 1 }}
                            >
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
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '32px' }}>Disc:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.discount_amount}
                                      onChange={(e) => updateLineItem(index, 'discount_amount', e.target.value)}
                                      className="form-control-sm"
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
                                      className="form-control-sm"
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="text-muted fs-11" style={{ minWidth: '35px' }}>AIT%:</span>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0"
                                      value={item.advance_income_tax_percentage}
                                      onChange={(e) => updateLineItem(index, 'advance_income_tax_percentage', e.target.value)}
                                      className="form-control-sm"
                                      disabled={submitting || (!isDirect && !item.checked)}
                                    />
                                  </div>
                                </div>
                              </td>

                              {/* Total */}
                              <td className="fw-semibold text-end pr-2 text-dark pt-3">
                                {formatCurrency(itemTotal)}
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
                            <td colSpan={3} className="py-2 border-0 bg-transparent">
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
                            <td className="text-end fw-bold align-middle bg-light-subtle">
                              Grand Total:
                            </td>
                            <td className="fw-bold align-middle text-end text-primary bg-light-subtle pr-2 fs-14">
                              {formatCurrency(totals.grandTotal)}
                            </td>
                            <td className="bg-light-subtle"></td>
                          </tr>
                        )}
                        {creationType !== 'direct' && (
                          <tr>
                            <td colSpan={4} className="text-end fw-bold align-middle bg-light-subtle py-2">
                              Grand Total:
                            </td>
                            <td className="fw-bold align-middle text-end text-primary bg-light-subtle pr-2 fs-14">
                              {formatCurrency(totals.grandTotal)}
                            </td>
                            <td className="bg-light-subtle"></td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                )}
              </div>



            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-top py-2 bg-light">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={
              submitting ||
              loadingOptions ||
              !creationType ||
              ((creationType === 'from_raised_po' || creationType === 'from_requisition') && !raisedForPoId) ||
              (creationType === 'direct' ? lineItems.length === 0 : lineItems.filter((li) => li.checked).length === 0) ||
              !termsAndConditionsId ||
              !termsAndConditionsText.replace(/<[^>]*>/g, '').trim()
            }
          >
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />
                Creating...
              </>
            ) : (
              'Create Purchase Order'
            )}
          </Button>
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
