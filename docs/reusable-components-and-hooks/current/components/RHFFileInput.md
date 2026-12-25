# `RHFFileInput`

> **File Path:** [`src/components/form/rhf/RHFFileInput.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFFileInput.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Form File Upload with Badge Preview & Quick Clear

---

## 📌 Overview

`RHFFileInput` integrates file attachments with `react-hook-form`. It stores either a `File`, an array of `File` objects, or an existing attachment URL, and renders a badge preview with a quick clear button.

### Features:
- Direct binding to `react-hook-form` via `useFormContext()`.
- Supports single file or multiple file uploads (`multiple={true}`).
- File name and size badge preview.
- One-click file clear button.
- Format restrictions via `accept` prop (e.g., `accept=".pdf,.png,.jpg"`).
- Standard inline validation errors and required asterisks (`*`).

---

## 📥 Import

```javascript
import { RHFFileInput } from '@/components/form/rhf';
// or
import RHFFileInput from '@/components/form/rhf/RHFFileInput';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Input label text. |
| `accept` | `string` | — | No | Permitted file extensions or MIME types. |
| `multiple` | `boolean` | `false` | No | Allows selecting multiple files. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables the file input. |
| `helperText` | `string` | — | No | Form hint (e.g. "PDF or Images up to 5MB"). |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
<RHFFileInput
  name="policy_document"
  label="Attendance Policy Document"
  accept=".pdf,.docx"
  helperText="Upload official policy document (PDF or Word, max 10MB)"
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`FileUploadComponent`](FileUploadComponent.md)
- [`DocumentDownloadButton`](DocumentDownloadButton.md)
- [`CrudModal`](CrudModal.md)
