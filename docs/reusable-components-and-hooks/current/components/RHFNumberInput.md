# `RHFNumberInput`

> **File Path:** [`src/components/form/rhf/RHFNumberInput.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFNumberInput.jsx)  
> **Type:** React Hook Form Controlled Numeric Input  
> **Role:** Numerical Quantity / Counter Input with Min/Max and Step Validation

---

## 📌 Overview

`RHFNumberInput` manages integer and decimal values inside React Hook Form. It enforces numeric boundaries (`min`, `max`), step increments, and converts string inputs into numbers.

---

## 📥 Import

```javascript
import { RHFNumberInput } from '@/components/form/rhf';
// or
import RHFNumberInput from '@/components/form/rhf/RHFNumberInput';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | — | No | Input label text. |
| `min` | `number` | — | No | Minimum allowed number. |
| `max` | `number` | — | No | Maximum allowed number. |
| `step` | `number` | `1` | No | Stepper increment amount. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables input. |

---

## 💡 Real-World Usage Example

```jsx
<RHFNumberInput
  name="number_of_installments"
  label="Installment Count"
  min={1}
  max={60}
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCurrencyInput`](RHFCurrencyInput.md)
- [`RHFPercentInput`](RHFPercentInput.md)
