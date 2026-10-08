# 09. Reusable Form Inputs Design System

## 1. Problem Statement: Form Input Inconsistency

Currently in the ERP, while we have global dropdowns and date pickers, **normal inputs (text, numbers, currency, textareas, switches)** are written with raw, uncoordinated Bootstrap markup in every modal:

```jsx
// How a number input is written today in CreateSalaryIncrementModal (30 lines of boilerplate):
<Col md={6}>
    <Form.Group>
        <Form.Label className="fs-13 fw-medium">
            Final Amount (৳) <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Enter final amount"
            value={formData.final_amount}
            onChange={(e) => handleFinalAmountChange(e.target.value)}
            disabled={submitting}
            required
            isInvalid={Boolean(finalAmountError)}
        />
        {finalAmountError && (
            <Form.Control.Feedback type="invalid" className="d-block fs-11">
                {finalAmountError}
            </Form.Control.Feedback>
        )}
    </Form.Group>
</Col>
```

### The Inefficiencies:
1. **Design Inconsistency:** Different developers use different label sizes (`fs-12` vs `fs-13` vs `small`), different margin bottoms, and inconsistent required asterisks.
2. **Error Display Fragmentation:** Some modals use `<Form.Control.Feedback>`, some use `<small className="text-danger">`, others omit inline errors and rely solely on top-right toasts.
3. **Number Input Mouse-Wheel Glitches:** Focused number inputs accidentally change values when scrolling the mouse wheel.
4. **Currency & Percentage Awkwardness:** Money amounts (salaries, budgets, allowances) lack consistent prefix currency symbols (`৳`) and formatting.
5. **Boilerplate Duplication:** Writing `<Form.Group>`, `<Form.Label>`, `<Form.Control>`, and `<Feedback>` takes 25–35 lines per field. A 10-field form takes **350 lines of pure input ceremony**.

---

## 2. The Solution: Unified Form Input Primitives

We establish a cohesive suite of **React Hook Form primitives (`src/components/form/rhf/`)** sharing identical visual standards, label typography, required indicators, and validation feedback:

```
┌────────────────────────────────────────────────────────────────────────┐
│ UNIFIED RHF INPUT SUITE (src/components/form/rhf/)                     │
│                                                                        │
│  1. <RHFTextInput />     - Standard text, codes, emails, search        │
│  2. <RHFNumberInput />   - Numeric inputs (disables wheel scrolling)   │
│  3. <RHFCurrencyInput /> - Money amounts with currency prefix (৳ / $)  │
│  4. <RHFPercentInput />  - Rates & increments with % suffix addon      │
│  5. <RHFTextarea />      - Remarks, notes, with optional max chars     │
│  6. <RHFSwitch />        - Active toggles & boolean settings           │
│  7. <RHFDatePicker />    - Universal date picker integration           │
│  8. <RHFDropdown />      - GlobalDropdown registry integration         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Specifications for Each Input Primitive

### 1. Standard Text Input (`<RHFTextInput />`)
```jsx
<RHFTextInput
  name="reference_no"
  label="Reference Number"
  placeholder="e.g. REF-2026-001"
  required
  helperText="Official document tracking number"
/>
```
* **Auto-Label:** Renders label with `<span className="text-danger">*</span>` if `required` is true.
* **Auto-Validation:** Reads schema error message from `formState.errors.reference_no`.
* **Addons:** Supports `prefixIcon="solar:tag-broken"` or text addons.

---

### 2. Number Input (`<RHFNumberInput />`)
```jsx
<RHFNumberInput
  name="quantity"
  label="Quantity"
  min={1}
  step={1}
  required
/>
```
* **Mouse-Wheel Guard:** Automatically prevents the mouse wheel from altering the numeric value when focused.
* **Numeric Type Casting:** Automatically ensures values stored in form state are parsed as valid numbers or empty string.

---

### 3. Currency / Monetary Input (`<RHFCurrencyInput />`)
Essential for an ERP managing salaries, procurement bills, bonuses, and budgets:

```jsx
<RHFCurrencyInput
  name="final_amount"
  label="Final Amount"
  currency="৳"
  required
/>
```
* Renders a clean InputGroup with a prefix badge (`৳` or `$`).
* Prevents negative inputs unless explicitly configured (`allowNegative={true}`).

---

### 4. Percentage Input (`<RHFPercentInput />`)
```jsx
<RHFPercentInput
  name="increment_percentage"
  label="Increment Rate"
  step={0.01}
  disabled
/>
```
* Renders suffix addon (`%`).

---

### 5. Multi-line Textarea (`<RHFTextarea />`)
```jsx
<RHFTextarea
  name="remarks"
  label="Justification & Remarks"
  rows={3}
  maxLength={500}
  placeholder="Enter notes or approval justifications..."
/>
```
* **Character Counter:** Automatically displays `42 / 500 characters` at the bottom-right when `maxLength` is specified.
* Clean resize control (resizes vertically only).

---

### 6. Switch & Checkbox (`<RHFSwitch />`)
```jsx
<RHFSwitch
  name="is_active"
  label="Active Employee"
  description="Enable active payroll disbursements for this record"
/>
```
* Renders a modern Bootstrap switch toggle with title and subtitle description.

---

## 4. How a Real Modal Looks (Before vs. After)

### Before: 350 Lines of Raw Ceremony
Dozens of `useState`, manual handlers, manual `<Form.Group>`, manual `isInvalid` checks.

### After: 35 Lines of Declarative Assembly
```jsx
<Row className="g-3">
  <Col md={12}>
    <RHFDropdown name="employee" type="employee" companyId={companyId} required />
  </Col>

  <Col md={6}>
    <RHFCurrencyInput name="final_amount" label="Final Amount" currency="৳" required />
  </Col>

  <Col md={6}>
    <RHFPercentInput name="increment_percentage" label="Increment Rate" disabled />
  </Col>

  <Col md={6}>
    <RHFDropdown name="final_designation" type="designation" companyId={companyId} required />
  </Col>

  <Col md={6}>
    <RHFDatePicker name="effective_from" label="Effective From" required />
  </Col>

  <Col md={12}>
    <RHFTextarea name="remarks" label="Remarks" rows={2} maxLength={300} />
  </Col>
</Row>
```

---

## 5. Architectural Benefits

1. **Pixel-Perfect Consistency:** Every form across HR, Payroll, Procurement, and Attendance looks identical.
2. **Unified Validation Experience:** Errors always appear directly under the corresponding input in clean red text with matching typography.
3. **90% Code Reduction:** A 10-field form shrinks from **350 lines down to 35 lines**.
4. **Maintenance Simplicity:** Updating form input styling or accessibility attributes is done in **one component folder** (`src/components/form/rhf/`), updating the entire system immediately.
