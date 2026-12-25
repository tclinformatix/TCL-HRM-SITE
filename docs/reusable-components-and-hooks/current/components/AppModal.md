# `AppModal`

> **File Path:** [`src/components/ui/AppModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/AppModal.jsx)  
> **Type:** React UI / Base Modal Component  
> **Role:** Foundation Modal Container with Sticky Header/Footer, Animations, and Backdrop Management

---

## 📌 Overview

`AppModal` is the foundational modal dialog primitive upon which [`CrudModal`](CrudModal.md), [`DecisionModal`](DecisionModal.md), [`BulkUploadModal`](BulkUploadModal.md), and all custom dialogs are built.

### Features:
1. **Debounced Form Submission**: Prevents double-clicking by debouncing form triggers.
2. **Standard Sticky Footer**: Uses [`ModalFooter`](ModalFooter.md) for uniform Save/Cancel button styling.
3. **Scrollable Body**: Body content scrolls smoothly while headers and footers remain fixed.
4. **Static Backdrop Protection**: Prevents accidental closures when clicking outside during editing.

---

## 📥 Import

```javascript
import AppModal from '@/components/ui/AppModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `title` | `string\|ReactNode`| — | **Yes** | Header title. |
| `size` | `'sm'\|'md'\|'lg'\|'xl'` | `'md'` | No | Dialog width. |
| `onSubmit` | `Function` | — | No | Form submit handler. |
| `submitLabel` | `string` | `'Submit'` | No | Submit button label. |
| `cancelLabel` | `string` | `'Cancel'` | No | Cancel button label. |
| `submitting` | `boolean` | `false` | No | Submit pending spinner state. |
| `scrollable` | `boolean` | `true` | No | Keep header/footer fixed and scroll body. |
| `children` | `ReactNode` | — | **Yes** | Modal content. |

---

## 💡 Real-World Usage Example

```jsx
<AppModal
  show={open}
  onHide={close}
  title="Custom Confirmation"
  onSubmit={handleSave}
  submitting={loading}
>
  <p>Modal body content goes here.</p>
</AppModal>
```

---

## 🔗 Related Components & Hooks
- [`CrudModal`](CrudModal.md)
- [`useModalView`](../hooks/useModalView.md)
