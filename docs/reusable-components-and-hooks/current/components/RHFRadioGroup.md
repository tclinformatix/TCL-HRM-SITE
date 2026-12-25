# `RHFRadioGroup`

> **File Path:** [`src/components/form/rhf/RHFRadioGroup.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFRadioGroup.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Mutually Exclusive Radio Button Group

---

## 📌 Overview

`RHFRadioGroup` provides mutually exclusive single selection across a set of options, supporting both stacked and inline layouts.

### Features:
- Direct binding to `react-hook-form` without `<Controller>` boilerplate.
- Supports inline layout (`inline={true}`) for compact forms.
- Optional subtitle descriptions for each individual radio choice.
- Red error indicator and validation message on form validation failure.

---

## 📥 Import

```javascript
import { RHFRadioGroup } from '@/components/form/rhf';
// or
import RHFRadioGroup from '@/components/form/rhf/RHFRadioGroup';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Group header label text. |
| `options` | `Array<{ value, label, description }>` | `[]` | **Yes** | List of radio options. |
| `inline` | `boolean` | `false` | No | Renders radio buttons horizontally side-by-side. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to header. |
| `disabled` | `boolean` | `false` | No | Disables all radio buttons. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
<RHFRadioGroup
  name="calculation_mode"
  label="Attendance Calculation Mode"
  options={[
    { value: 'first_last', label: 'First In & Last Out', description: 'Calculates total span between day entry and exit' },
    { value: 'every_punch', label: 'Every Punch Cumulative', description: 'Sums paired in/out punch intervals' },
  ]}
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCheckbox`](RHFCheckbox.md)
- [`RHFCheckboxGroup`](RHFCheckboxGroup.md)
- [`RHFSwitch`](RHFSwitch.md)
