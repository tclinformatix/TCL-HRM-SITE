'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Form, Modal, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { detailsApi } from '../utils/detailsApi'
import { unwrapMetadataPage } from '../../../requisition-list/utils/requisitionApi'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

// Line-item type now encodes ONLY budget linkage:
//   BUDGETED_BOQ_ITEMS → item picked from the project's approved budget (project
//                        work + BOQ cascade shown, budget tracked).
//   GENERAL_ITEMS      → any inventory item, no budget linkage (cascade hidden).
const FALLBACK_ITEM_TYPES = [
  { value: 'BUDGETED_BOQ_ITEMS', label: 'Budgeted BOQ Items' },
  { value: 'GENERAL_ITEMS', label: 'General Items' },
]

// Payload + cascade-navigation fields (NOT requisition_item or unit — kept separate
// so cascade resets don't clobber pre-populated edit values on init)
const EMPTY_FORM = {
  requisition_item_type: 'BUDGETED_BOQ_ITEMS',
  project_work: '',
  boq_header: '',
  boq_line_item: '',
  requisition_quantity: '',
  unit_price: '0',
  requisition_remarks: '',
  specification: '',
}

// ─── Component ────────────────────────────────────────────────────────────────
const AddEditLineItemModal = ({
  show,
  onHide,
  onSave,
  mode = 'add',
  lineItem = null,
  requisition,
  submitting,
  submittingAction, // 'save' | 'saveAndNew' | null — which button triggered the current save
  resetToken, // bumped by parent after a successful "Save and Add Another" to reset the form
  error,
}) => {
  const isEdit = mode === 'edit'
  const companyId = requisition?.company_id

  // ── Core form state ────────────────────────────────────────────────────
  const [form, setForm] = useState(EMPTY_FORM)
  const [pendingAddNew, setPendingAddNew] = useState(false)

  // Kept separate so cascade-reset effects never overwrite pre-populated values
  const [requisitionItem, setRequisitionItem] = useState('')
  const [unit, setUnit] = useState('')
  const [selectedBudgetItem, setSelectedBudgetItem] = useState(null)

  // ── Dropdown option lists ──────────────────────────────────────────────
  const [itemTypes, setItemTypes] = useState([])
  const [projectWorks, setProjectWorks] = useState([])
  const [boqHeaders, setBoqHeaders] = useState([])
  const [boqLineItems, setBoqLineItems] = useState([])
  const [budgetItems, setBudgetItems] = useState([])
  const [uoms, setUoms] = useState([])

  const [loadingBase, setLoadingBase] = useState(false)
  const [loadingBoqH, setLoadingBoqH] = useState(false)
  const [loadingBoqLI, setLoadingBoqLI] = useState(false)
  const [loadingBudget, setLoadingBudget] = useState(false)

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  // General items carry no budget linkage → the project-work/BOQ cascade and the
  // budget-stats panel are hidden and the item picker lists all inventory items.
  const isGeneral = form.requisition_item_type === 'GENERAL_ITEMS'

  // ── Init when modal opens ──────────────────────────────────────────────
  useEffect(() => {
    if (!show) return

    setBoqHeaders([])
    setBoqLineItems([])
    setBudgetItems([])
    setSelectedBudgetItem(null)

    if (isEdit && lineItem) {
      setForm({
        requisition_item_type: lineItem.requisition_item_type ?? 'BUDGETED_BOQ_ITEMS',
        project_work: lineItem.project_work ?? '',
        boq_header: lineItem.boq_header_id ?? (typeof lineItem.boq_header === 'object' ? lineItem.boq_header?.id : lineItem.boq_header) ?? '',
        boq_line_item:
          lineItem.boq_header_line_item_id ??
          (typeof lineItem.boq_line_item === 'object' ? lineItem.boq_line_item?.id : lineItem.boq_line_item) ??
          '',
        requisition_quantity: lineItem.requisition_quantity ?? '',
        unit_price: lineItem.unit_price ?? '0',
        requisition_remarks: lineItem.requisition_remarks ?? '',
        specification: lineItem.specification ?? '',
      })
      setRequisitionItem(lineItem.requisition_item ?? '')
      setUnit(lineItem.unit ?? '')
    } else {
      setForm(EMPTY_FORM)
      setRequisitionItem('')
      setUnit('')
    }

    let cancelled = false
    setLoadingBase(true)
    const utilsParams = {
      company_id: companyId,
      unit: 'true',
      ...(requisition?.project_code
        ? { project_code: requisition.project_code, project_works: 'true' }
        : {}),
    }
    Promise.all([
      detailsApi.getItemTypes().catch(() => []),
      companyId ? detailsApi.getUtils(utilsParams).catch(() => ({})) : Promise.resolve({}),
    ])
      .then(([typesRes, utilsData]) => {
        if (cancelled) return
        setItemTypes(Array.isArray(typesRes) ? typesRes : [])
        setProjectWorks(unwrapMetadataPage(utilsData?.project_works))
        setUoms(unwrapMetadataPage(utilsData?.unit || utilsData?.uoms))
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoadingBase(false)
      })

    return () => {
      cancelled = true
    }
  }, [show, companyId, requisition?.project_code]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reset form after "Save and Add Another" ────────────────────────────────
  useEffect(() => {
    if (!show || isEdit || !resetToken) return
    setForm(EMPTY_FORM)
    setRequisitionItem('')
    setUnit('')
    setSelectedBudgetItem(null)
    setBoqHeaders([])
    setBoqLineItems([])
    setBudgetItems([])
  }, [resetToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Effects: only load data, never reset requisitionItem/unit ─────────
  // (Cascade resets are handled by onChange handlers below so they only
  // fire on explicit user interaction, not on init.)

  useEffect(() => {
    setBoqHeaders([])
    // General items may carry a project_work tag but never drive the BOQ cascade.
    if (!show || !form.project_work || isGeneral) return
    let cancelled = false
    setLoadingBoqH(true)
    detailsApi
      .getBoqHeaders(form.project_work, companyId)
      .then((data) => {
        if (cancelled) return
        setBoqHeaders(data)
        // There is always at most one BOQ header per project work, so auto-select
        // it instead of making the user pick from a single-option dropdown.
        if (data?.length === 1) {
          setForm((f) => (f.boq_header === data[0].id ? f : { ...f, boq_header: data[0].id, boq_line_item: '' }))
        }
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoadingBoqH(false)
      })
    return () => {
      cancelled = true
    }
  }, [show, form.project_work, companyId, isGeneral])

  useEffect(() => {
    setBoqLineItems([])
    if (!show || !form.boq_header) return
    let cancelled = false
    setLoadingBoqLI(true)
    detailsApi
      .getBoqLineItems(form.boq_header, companyId)
      .then((data) => {
        if (!cancelled) setBoqLineItems(data)
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoadingBoqLI(false)
      })
    return () => {
      cancelled = true
    }
  }, [show, form.boq_header, companyId])

  useEffect(() => {
    setBudgetItems([])
    if (!show || !form.requisition_item_type) return
    // BUDGETED items are keyed off the selected BOQ line item; GENERAL items list
    // the whole inventory and need no BOQ context.
    if (!isGeneral && !form.boq_line_item) return
    let cancelled = false
    setLoadingBudget(true)
    detailsApi
      .getItemsByType(
        form.requisition_item_type,
        requisition?.project_code,
        isGeneral ? null : form.boq_line_item,
        companyId,
      )
      .then((data) => {
        if (!cancelled) setBudgetItems(data)
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoadingBudget(false)
      })
    return () => {
      cancelled = true
    }
  }, [show, form.boq_line_item, form.requisition_item_type, isGeneral, requisition?.project_code, companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-resolve selectedBudgetItem from budgetItems if requisitionItem matches
  useEffect(() => {
    if (requisitionItem && budgetItems.length > 0) {
      const item = budgetItems.find((i) => i.id === requisitionItem)
      if (item) {
        setSelectedBudgetItem(item)
      }
    }
  }, [requisitionItem, budgetItems])

  // ── Cascade onChange handlers ──────────────────────────────────────────
  const handleTypeChange = (val) => {
    // Switching the budget-linkage type invalidates any picked item and the whole
    // cascade, so reset them. The item-fetch effect then reloads the right list.
    setForm((f) => ({ ...f, requisition_item_type: val, project_work: '', boq_header: '', boq_line_item: '' }))
    setBoqHeaders([])
    setBoqLineItems([])
    setBudgetItems([])
    setSelectedBudgetItem(null)
    setRequisitionItem('')
    setUnit('')
  }

  const handleProjectWorkChange = (val) => {
    setForm((f) => ({ ...f, project_work: val, boq_header: '', boq_line_item: '' }))
    setBoqLineItems([])
    setBudgetItems([])
    setSelectedBudgetItem(null)
    setRequisitionItem('')
    setUnit('')
  }

  const handleBoqHeaderChange = (val) => {
    setForm((f) => ({ ...f, boq_header: val, boq_line_item: '' }))
    setBudgetItems([])
    setSelectedBudgetItem(null)
    setRequisitionItem('')
    setUnit('')
  }

  const handleBoqLineItemChange = (val) => {
    set('boq_line_item', val)
    setSelectedBudgetItem(null)
    setRequisitionItem('')
    setUnit('')
  }

  // General items carry no budget linkage, so picking a project_work here is purely
  // an informational tag — it must not touch the BOQ cascade or budget-item state.
  const handleGeneralProjectWorkChange = (val) => {
    set('project_work', val)
  }

  const handleBudgetItemSelect = (val) => {
    const item = budgetItems.find((i) => i.id === val)
    setSelectedBudgetItem(item ?? null)
    setRequisitionItem(val)
    if (item?.base_uom?.id) setUnit(item.base_uom.id)
    // Preload the budgeted rate into Unit Price (still user-editable afterwards)
    if (item?.boq_planned_rate != null) set('unit_price', String(item.boq_planned_rate))
  }

  // ── Derived values ─────────────────────────────────────────────────────
  const lineTotal = useMemo(() => {
    const q = parseFloat(form.requisition_quantity) || 0
    const p = parseFloat(form.unit_price) || 0
    return q * p
  }, [form.requisition_quantity, form.unit_price])

  const budgetStats = selectedBudgetItem?.budget_stats ?? null

  const budgetQty = useMemo(() => {
    if (selectedBudgetItem) {
      return budgetStats?.budget_quantity ?? null
    }
    if (isEdit && lineItem) {
      return lineItem.boq_planned_quantity ?? null
    }
    return null
  }, [selectedBudgetItem, budgetStats, isEdit, lineItem])

  const committedQty = useMemo(() => {
    if (selectedBudgetItem) {
      return budgetStats?.total_committed_quantity ?? null
    }
    if (isEdit && lineItem) {
      return lineItem.total_committed_quantity_on_requisition_date ?? null
    }
    return null
  }, [selectedBudgetItem, budgetStats, isEdit, lineItem])

  const remainingQty = useMemo(() => {
    if (selectedBudgetItem) {
      return budgetStats?.remaining_quantity_on_budget ?? null
    }
    if (isEdit && lineItem) {
      return lineItem.remaining_quantity_on_requisition_date ?? null
    }
    return null
  }, [selectedBudgetItem, budgetStats, isEdit, lineItem])

  // Budgeted unit rate of the selected budget item, and how the entered price compares.
  const budgetedRate = useMemo(() => {
    const raw = selectedBudgetItem?.boq_planned_rate
    if (raw == null || raw === '') return null
    const val = parseFloat(raw)
    return isNaN(val) ? null : val
  }, [selectedBudgetItem])

  const priceVsBudget = useMemo(() => {
    if (budgetedRate === null) return null
    const price = parseFloat(form.unit_price)
    if (isNaN(price)) return null
    const diff = price - budgetedRate
    if (diff === 0) return { status: 'equal', diff: 0 }
    return { status: diff > 0 ? 'higher' : 'lower', diff }
  }, [budgetedRate, form.unit_price])

  // Over budget = entered qty exceeds the REMAINING budget (planned − already
  // committed), matching the backend's over-budget check. remainingQty already
  // excludes this line while it is DRAFT, so the comparison is apples-to-apples.
  const isQtyExceedsBudget = useMemo(() => {
    if (remainingQty === null || remainingQty === undefined || remainingQty === '') return false
    const limit = parseFloat(remainingQty)
    const current = parseFloat(form.requisition_quantity)
    if (isNaN(limit) || isNaN(current)) return false
    return current > limit
  }, [remainingQty, form.requisition_quantity])

  const resolvedItemTypes = itemTypes.length > 0 ? itemTypes : FALLBACK_ITEM_TYPES

  // ── Processed dropdown options ─────────────────────────────────────────
  const projectWorkOptions = useMemo(
    () =>
      projectWorks.map((pw) => ({
        ...pw,
        project_work_id: pw.project_work_id || pw.project_code || '',
        project_work_name: `${pw.project_work_name || pw.project_name || ''} - (${pw.project_work_id || pw.project_code || ''})`,
        display_label: pw.project_work_name || pw.project_name || '',
      })),
    [projectWorks],
  )

  const boqHeaderOptions = useMemo(
    () =>
      boqHeaders.map((h) => ({
        ...h,
        display_label: `${h.title || h.code}${h.version ? ` (v${h.version})` : ''}`,
      })),
    [boqHeaders],
  )

  const boqLineItemOptions = useMemo(
    () =>
      boqLineItems.map((li) => ({
        ...li,
        display_label: `${li.item_name !== null ? li.item_name : `Item`} (id: ${li.id})`,
      })),
    [boqLineItems],
  )

  // Label is also the search haystack for UniversalSearchableDropdown, so building
  // the full "Category › Sub Category › Item Name (SKU)" path here makes the budget
  // item both readable and searchable by every one of those values.
  const budgetItemOptions = useMemo(
    () =>
      budgetItems.map((i) => {
        const hierarchy = [i.category, i.sub_category].filter(Boolean).join(' › ')
        const namePart = `${i.name}${i.sku ? ` (${i.sku})` : ''}`
        return {
          ...i,
          display_label: hierarchy ? `${hierarchy} › ${namePart}` : namePart,
        }
      }),
    [budgetItems],
  )

  const uomOptions = useMemo(() => uoms.map((u) => ({ ...u, display_label: `${u.name} (${u.symbol})` })), [uoms])

  // ── Submit ─────────────────────────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault()

    // Fields that always go through.
    const payload = {
      requisition_item_type: form.requisition_item_type,
      requisition_item: requisitionItem,
      requisition_quantity: form.requisition_quantity,
      unit,
      unit_price: form.unit_price || '0',
      requisition_remarks: form.requisition_remarks || '',
      specification: form.specification || '',
    }

    if (isGeneral) {
      // General items never carry budget linkage, but may optionally be tagged
      // with a project_work for informational tracking.
      payload.project_work = form.project_work || null
      payload.boq_budgeting_line = null
    } else if (!isEdit || selectedBudgetItem) {
      // BUDGETED: send the linkage on add, or on edit only when the user actually
      // (re)selected a budget item through the cascade.
      payload.project_work = form.project_work || null
      payload.boq_budgeting_line = selectedBudgetItem?.boq_budgeting_line_id || null
    }
    // Editing a BUDGETED line WITHOUT re-picking the cascade → omit project_work /
    // boq_budgeting_line entirely so the partial update preserves the existing
    // budget linkage (no need to re-traverse Project Work → BOQ → Budget Item).

    onSave(payload, { addNew: pendingAddNew })
  }

  const isLoading = loadingBase || loadingBoqH || loadingBoqLI || loadingBudget
  // BUDGETED requires the full BOQ cascade + budget-limit check; GENERAL only needs
  // an item, quantity and unit.
  const cascadeSatisfied = isGeneral
    ? true
    : isEdit
      ? !form.boq_header || (!!form.boq_header && !!form.boq_line_item)
      : !!form.boq_header && !!form.boq_line_item
  // Note: over-budget quantity is intentionally NOT part of this gate — budget
  // control is warn-only, so an over-budget line can still be submitted.
  const canSubmitForm =
    !submitting &&
    cascadeSatisfied &&
    !!requisitionItem &&
    !!form.requisition_quantity &&
    !!unit &&
    (isEdit ? !loadingBase : !isLoading)

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>{isEdit ? `Edit Line ${lineItem?.line_no ?? ''} — ${lineItem?.item_name ?? ''}` : 'Add Line Item'}</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 mb-3">
              {error}
            </Alert>
          )}

          <div className="row g-3">
            {/* ── Type ─────────────────────────────────────────────────── */}
            <div className="col-md-6">
              <UniversalSearchableDropdown
                label="Type"
                required
                value={form.requisition_item_type}
                onChange={(e) => handleTypeChange(e.target.value)}
                options={resolvedItemTypes}
                loading={loadingBase}
                placeholder="Select item type…"
                disabled={loadingBase || submitting}
                showIcon={false}
              />
            </div>

            {/* ── Project Work tag (GENERAL_ITEMS only — optional, no budget tie) ── */}
            {isGeneral && (
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-medium small">Project Work</Form.Label>
                  <UniversalSearchableDropdown
                    options={projectWorkOptions}
                    value={form.project_work}
                    onChange={(e) => handleGeneralProjectWorkChange(e.target.value)}
                    valueKey="project_work_id"
                    labelKey="project_work_name"
                    placeholder="Select project work (optional)…"
                    disabled={loadingBase || submitting}
                    showIcon={false}
                  />
                </Form.Group>
              </div>
            )}

            {/* ── Budget cascade (BUDGETED_BOQ_ITEMS only) ──────────────── */}
            {!isGeneral && (
              <>
                {/* ── Project Work ──────────────────────────────────────── */}
                <div className="col-md-6">
                  <Form.Group>
                    <Form.Label className="fw-medium small">
                      Project Work <span className="text-danger">*</span>
                    </Form.Label>
                    <UniversalSearchableDropdown
                      options={projectWorkOptions}
                      value={form.project_work}
                      onChange={(e) => handleProjectWorkChange(e.target.value)}
                      valueKey="project_work_id"
                      labelKey="project_work_name"
                      placeholder="Select project work…"
                      disabled={loadingBase || submitting}
                      showIcon={false}
                      required={!isEdit}
                    />
                  </Form.Group>
                </div>

                {/* ── BOQ Header ────────────────────────────────────────── */}
                <div className="col-md-6">
                  <Form.Group>
                    <Form.Label className="fw-medium small">
                      BOQ Header <span className="text-danger">*</span>
                    </Form.Label>
                    <UniversalSearchableDropdown
                      options={boqHeaderOptions}
                      value={form.boq_header}
                      onChange={(e) => handleBoqHeaderChange(e.target.value)}
                      valueKey="id"
                      labelKey="display_label"
                      placeholder={loadingBoqH ? 'Loading…' : 'Select BOQ header…'}
                      disabled
                      showIcon={false}
                      required={!isEdit}
                    />
                  </Form.Group>
                </div>

                {/* ── BOQ Item ──────────────────────────────────────────── */}
                <div className="col-md-6">
                  <Form.Group>
                    <Form.Label className="fw-medium small">
                      BOQ Item <span className="text-danger">*</span>
                    </Form.Label>
                    <UniversalSearchableDropdown
                      options={boqLineItemOptions}
                      value={form.boq_line_item}
                      onChange={(e) => handleBoqLineItemChange(e.target.value)}
                      valueKey="id"
                      labelKey="display_label"
                      placeholder={loadingBoqLI ? 'Loading…' : 'Select BOQ item…'}
                      disabled={!form.boq_header || loadingBoqLI || submitting}
                      showIcon={false}
                      required={!isEdit}
                    />
                  </Form.Group>
                </div>
              </>
            )}

            {/* ── Item picker (Budget Item for BUDGETED, Item for GENERAL) ─ */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  {isGeneral ? 'Item' : 'Budget Item'} <span className="text-danger">*</span>
                </Form.Label>
                {/* In edit mode show current item until user replaces it via cascade */}
                {isEdit && !selectedBudgetItem && lineItem?.item_name && (
                  <div className="p-2 rounded border bg-light mb-2" style={{ fontSize: '0.82rem' }}>
                    <span className="text-muted d-block mb-1">
                      <small style={{ fontSize: '0.68rem', textTransform: 'uppercase', fontWeight: 600 }}>Current {isGeneral ? 'item' : 'Budget item'}</small>
                      <small style={{ fontSize: '0.68rem', fontWeight: 600, marginLeft: 8 }}>
                        [{isGeneral
                          ? 'Select a new item to replace it'
                          : 'Kept as-is — only re-pick the cascade above if you want to change the budget item'}]
                      </small>
                    </span>

                    <span className="fw-medium">{lineItem.item_name}</span>
                    {lineItem.item_sku && <small className="text-muted ms-2">({lineItem.item_sku})</small>}
                    {(lineItem.item_category || lineItem.item_sub_category) && (
                      <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                        {lineItem.item_category}
                        {lineItem.item_sub_category ? ` › ${lineItem.item_sub_category}` : ''}
                      </small>
                    )}
                  </div>
                )}
                <UniversalSearchableDropdown
                  options={budgetItemOptions}
                  value={requisitionItem}
                  onChange={(e) => handleBudgetItemSelect(e.target.value)}
                  valueKey="id"
                  labelKey="display_label"
                  placeholder={loadingBudget ? 'Loading…' : isGeneral ? 'Select item…' : 'Select budget item…'}
                  disabled={(!isGeneral && !form.boq_line_item) || loadingBudget || submitting}
                  showIcon={false}
                  truncateLength={120}
                />
                {selectedBudgetItem?.base_uom && (
                  <Form.Text className="text-muted">
                    Base UOM: {selectedBudgetItem.base_uom.name} ({selectedBudgetItem.base_uom.symbol})
                  </Form.Text>
                )}
              </Form.Group>
            </div>

            {/* ── Budget stats (BUDGETED_BOQ_ITEMS only) ────────────────── */}
            {!isGeneral && (
              <>
                <div className="col-md-12 col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small">Budget Quantity</Form.Label>
                    <Form.Control type="text" readOnly value={budgetQty ?? '—'} className="bg-light" />
                  </Form.Group>
                </div>
                <div className="col-md-6 col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small">Total Committed Quantity</Form.Label>
                    <Form.Control type="text" readOnly value={committedQty ?? '—'} className="bg-light" />
                  </Form.Group>
                </div>
                <div className="col-md-6 col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small">Remaining Qty on Current Date</Form.Label>
                    <Form.Control type="text" readOnly value={remainingQty ?? '—'} className="bg-light" />
                  </Form.Group>
                </div>
              </>
            )}

            {/* ── Requisition Qty / Unit / Unit Price / Total ─────────────── */}
            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Requisition Qty <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min="0.0001"
                  step="any"
                  value={form.requisition_quantity}
                  onChange={(e) => set('requisition_quantity', e.target.value)}
                  required
                  placeholder="0.000"
                  disabled={submitting}
                />
                {/* Over-budget is a warning, not a block — the user may still submit
                    (budget control is warn-only; approvers see the over-budget flag). */}
                {isQtyExceedsBudget && (
                  <Form.Text className="text-warning">
                    Exceeds the remaining budget ({remainingQty ?? '—'}) — allowed, but this line will be flagged as over budget.
                  </Form.Text>
                )}
              </Form.Group>
            </div>

            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">
                  Unit <span className="text-danger">*</span>
                </Form.Label>
                <UniversalSearchableDropdown
                  options={uomOptions}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  valueKey="id"
                  labelKey="display_label"
                  placeholder={loadingBase ? 'Loading…' : 'Select unit…'}
                  disabled={!isGeneral || loadingBase || submitting}
                  showIcon={false}
                />
              </Form.Group>
            </div>

            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Unit Price</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="any"
                  value={form.unit_price}
                  onChange={(e) => set('unit_price', e.target.value)}
                  placeholder="0.000"
                  disabled={submitting}
                />
                {priceVsBudget && (
                  <Form.Text
                    className={
                      priceVsBudget.status === 'higher'
                        ? 'text-danger'
                        : priceVsBudget.status === 'lower'
                          ? 'text-success'
                          : 'text-muted'
                    }
                  >
                    {priceVsBudget.status === 'equal'
                      ? `Matches budgeted price (${budgetedRate.toLocaleString(undefined, { maximumFractionDigits: 3 })}).`
                      : `${priceVsBudget.status === 'higher' ? 'Higher' : 'Lower'} than budgeted price (${budgetedRate.toLocaleString(undefined, { maximumFractionDigits: 3 })}) by ${Math.abs(priceVsBudget.diff).toLocaleString(undefined, { maximumFractionDigits: 3 })}.`}
                  </Form.Text>
                )}
              </Form.Group>
            </div>

            <div className="col-md-6">
              <Form.Group>
                <Form.Label className="fw-medium small">Total Price</Form.Label>
                <Form.Control
                  type="text"
                  readOnly
                  value={lineTotal.toLocaleString(undefined, { maximumFractionDigits: 3 })}
                  className="bg-light fw-semibold"
                />
              </Form.Group>
            </div>

            {/* ── Remarks / Specification ───────────────────────────────── */}
            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.requisition_remarks}
                  onChange={(e) => set('requisition_remarks', e.target.value)}
                  placeholder="Line item remarks…"
                  disabled={submitting}
                />
              </Form.Group>
            </div>

            <div className="col-12">
              <Form.Group>
                <Form.Label className="fw-medium small">Specification</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.specification}
                  onChange={(e) => set('specification', e.target.value)}
                  placeholder="Technical specifications…"
                  disabled={submitting}
                />
              </Form.Group>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" onClick={() => setPendingAddNew(false)} disabled={!canSubmitForm}>
            {submitting && submittingAction === 'save' ? (
              <>
                <Spinner size="sm" className="" />
                Saving…
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" />
                {isEdit ? 'Update Item' : 'Save'}
              </>
            )}
          </AppButton>
          {!isEdit && (
            <AppButton
              type="submit"
              variant="outline-primary"
              onClick={() => setPendingAddNew(true)}
              disabled={!canSubmitForm}
            >
              {submitting && submittingAction === 'saveAndNew' ? (
                <>
                  <Spinner size="sm" className="" />
                  Saving…
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:diskette-broken" />
                  Save and Add Another
                </>
              )}
            </AppButton>
          )}
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AddEditLineItemModal
