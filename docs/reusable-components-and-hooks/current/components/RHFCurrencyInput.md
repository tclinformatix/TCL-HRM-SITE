# `RHFCurrencyInput`

> **File Path:** [`src/components/form/rhf/RHFCurrencyInput.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFCurrencyInput.jsx)  
> **Type:** React Hook Form Controlled Currency Input  
> **Role:** Formatted Currency Amount Input (৳ prefix, thousands comma separator)

---

## 📌 Overview

`RHFCurrencyInput` provides a financial amount input tailored for ERP monetary fields.

### Features:
1. **User Experience**: Automatically formats user typing with comma separators (e.g. `1,250,000.00`).
2. **Form Value Contract**: Stores the clean numeric / float value in `react-hook-form` state so backend payloads receive numbers, not formatted strings.
3. **Currency Prefix**: Displays Bangladeshi Taka symbol (৳) prefix by default (customizable via `prefixText`).

---

## 📥 Import

```javascript
import { RHFCurrencyInput } from '@/components/form/rhf';
// or
import RHFCurrencyInput from '@/components/form/rhf/RHFCurrencyInput';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | `'Amount'` | No | Label text. |
| `prefixText` | `string` | `'৳'` | No | Currency symbol prefix. |
| `placeholder` | `string` | `'0.00'` | No | Placeholder prompt text. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disable input. |

---

## 💡 Real-World Usage Example

```jsx
<RHFCurrencyInput
  name="principal_amount"
  label="Loan Principal Amount"
  placeholder="Enter amount..."
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFNumberInput`](RHFNumberInput.md)
- [`RHFPercentInput`](RHFPercentInput.md)
- [`CrudModal`](CrudModal.md)
