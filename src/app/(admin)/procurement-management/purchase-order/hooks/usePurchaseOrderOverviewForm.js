import { useState, useCallback } from 'react'
import { adjustmentsFromRecord } from '../components/PoAdjustmentsEditor'

export const usePurchaseOrderOverviewForm = () => {
  const [editSupplierId, setEditSupplierId] = useState('')
  const [editTermsId, setEditTermsId] = useState('')
  const [editTermsText, setEditTermsText] = useState('')
  const [editExpectedDeliveryDate, setEditExpectedDeliveryDate] = useState('')
  const [editDeliveryAddress, setEditDeliveryAddress] = useState('')
  const [editDeliveryContactPerson, setEditDeliveryContactPerson] = useState('')
  const [editDeliveryContactNo, setEditDeliveryContactNo] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [editAdvanceRecoveryPercent, setEditAdvanceRecoveryPercent] = useState('')
  const [editExchangeRate, setEditExchangeRate] = useState('')
  const [editPurchaseCurrencyId, setEditPurchaseCurrencyId] = useState('')
  const [editExchangeCurrencyId, setEditExchangeCurrencyId] = useState('')
  const [editVatPercentage, setEditVatPercentage] = useState('')
  const [editAitPercentage, setEditAitPercentage] = useState('')
  // PO-level charges / deductions: [{ key, name, direction, amount }]
  const [editAdjustments, setEditAdjustments] = useState([])

  const resetForm = useCallback((record) => {
    if (!record) return
    const currentTermsId = record.terms_and_conditions_id || record.terms_and_conditions || ''
    setEditSupplierId(record.supplier ? String(record.supplier) : '')
    setEditTermsId(currentTermsId ? String(currentTermsId) : '')
    setEditTermsText(record.terms_and_conditions_text || '')
    setEditExpectedDeliveryDate(record.expected_delivery_date || '')
    setEditDeliveryAddress(record.delivery_address || '')
    // The FK's to_field is employee_id, so the serialized value is the employee id.
    setEditDeliveryContactPerson(
      record.delivery_contact_person ? String(record.delivery_contact_person) : ''
    )
    setEditDeliveryContactNo(record.delivery_contact_person_contact_no || '')
    setEditRemarks(record.remarks || '')
    setEditAdvanceRecoveryPercent(record.advance_recovery_percent ?? '')
    setEditExchangeRate(record.exchange_rate || '1.000')
    setEditPurchaseCurrencyId(record.purchase_currency ? String(record.purchase_currency) : '')
    setEditExchangeCurrencyId(record.exchange_currency ? String(record.exchange_currency) : '')
    setEditVatPercentage(record.default_value_added_tax_percentage || '0.000')
    setEditAitPercentage(record.default_advance_income_tax_percentage || '0.000')
    setEditAdjustments(adjustmentsFromRecord(record))
  }, [])

  return {
    editSupplierId,
    setEditSupplierId,
    editTermsId,
    setEditTermsId,
    editTermsText,
    setEditTermsText,
    editExpectedDeliveryDate,
    setEditExpectedDeliveryDate,
    editDeliveryAddress,
    setEditDeliveryAddress,
    editDeliveryContactPerson,
    setEditDeliveryContactPerson,
    editDeliveryContactNo,
    setEditDeliveryContactNo,
    editRemarks,
    setEditRemarks,
    editAdvanceRecoveryPercent,
    setEditAdvanceRecoveryPercent,
    editExchangeRate,
    setEditExchangeRate,
    editPurchaseCurrencyId,
    setEditPurchaseCurrencyId,
    editExchangeCurrencyId,
    setEditExchangeCurrencyId,
    editVatPercentage,
    setEditVatPercentage,
    editAitPercentage,
    setEditAitPercentage,
    editAdjustments,
    setEditAdjustments,
    resetForm,
  }
}
