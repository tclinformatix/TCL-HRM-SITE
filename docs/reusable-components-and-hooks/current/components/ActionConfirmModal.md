# `ActionConfirmModal`

> **File Path:** [`src/components/modals/ActionConfirmModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/modals/ActionConfirmModal.jsx)  
> **Type:** React UI / Modal Component  
> **Role:** Versatile Confirmation Prompt for Critical Actions

---

## 📌 Overview

`ActionConfirmModal` standardizes prompt dialogs before executing critical or irreversible operations (such as "Submit for Approval", "Cancel Application", or "Reverse Transaction").

It features:
- Action verb conjugations (e.g., "Submit" becomes "Submitting...").
- Color variants matching severity (`'primary'`, `'success'`, `'danger'`, `'warning'`).
- Integrated error toast handling.

---

## 📥 Import

```javascript
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `onConfirm` | `Function` | — | **Yes** | Confirmed execution callback. |
| `actionName` | `string` | `'Submit'` | No | Action verb (e.g. `'Reverse'`). |
| `message` | `string` | — | No | Warning prompt text. |
| `variant` | `'success'\|'danger'\|'warning'\|'primary'` | `'success'` | No | Color theme of the confirm button and icon. |
| `submitting` | `boolean` | `false` | No | In-flight submission spinner state. |
| `irreversible`| `boolean` | `true` | No | Displays irreversible action notice. |

---

## 💡 Real-World Usage Example

```jsx
<ActionConfirmModal
  show={showConfirm}
  onHide={() => setShowConfirm(false)}
  onConfirm={handleSubmitToManagement}
  actionName="Submit for Approval"
  message="Are you sure you want to submit this appraisal request? Changes cannot be made after submission."
  variant="primary"
  submitting={isSubmitting}
/>
```

---

## 🔗 Related Components & Hooks
- [`useActionConfirm`](../hooks/useActionConfirm.md)
- [`DeleteConfirmModal`](DeleteConfirmModal.md)
- [`DecisionModal`](DecisionModal.md)
