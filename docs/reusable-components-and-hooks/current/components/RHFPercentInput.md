# `RHFPercentInput`

> **File Path:** [`src/components/form/rhf/RHFPercentInput.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFPercentInput.jsx)  
> **Type:** React Hook Form Controlled Percentage Input  
> **Role:** Percentage Rate Input (% suffix, 0-100% boundary protection)

---

## 📌 Overview

`RHFPercentInput` standardizes interest rates, tax deductions, appraisal increments, and performance percentages with a `%` suffix adornment and automatic clamping.

---

## 📥 Import

```javascript
import { RHFPercentInput } from '@/components/form/rhf';
// or
import RHFPercentInput from '@/components/form/rhf/RHFPercentInput';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | `'Percentage'` | No | Label text. |
| `suffixText` | `string` | `'%'` | No | Suffix adornment. |
| `min` | `number` | `0` | No | Minimum value. |
| `max` | `number` | `100` | No | Maximum value. |
| `step` | `number` | `0.01` | No | Decimal step interval. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |

---

## 💡 Real-World Usage Example

```jsx
<RHFPercentInput
  name="interest_rate"
  label="Interest Rate"
  placeholder="0.00"
  step={0.1}
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCurrencyInput`](RHFCurrencyInput.md)
- [`RHFNumberInput`](RHFNumberInput.md)
