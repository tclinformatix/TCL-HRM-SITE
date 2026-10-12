# `DeleteConfirmModal`

> **File Path:** [`src/components/modals/DeleteConfirmModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/modals/DeleteConfirmModal.jsx)  
> **Type:** React UI / Modal Component  
> **Role:** Safe Entity Deletion Prompt

---

## 📌 Overview

`DeleteConfirmModal` is the dedicated confirmation dialog for destructive deletions.

### Safety Features:
- Displays the exact entity identifier or record name (`itemName`).
- Red danger icon with clear warning message.
- Integrated spinner on delete button during in-flight deletion.

---

## 📥 Import

```javascript
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `onConfirm` | `Function` | — | **Yes** | Confirmed deletion callback. |
| `itemName` | `string` | `''` | No | Identifier of the item being deleted (e.g. `'LN-2026-001'`). |
| `title` | `string` | `'Confirm Deletion'` | No | Modal header title. |
| `message` | `string` | — | No | Custom description text. |
| `submitting` | `boolean` | `false` | No | Pending deletion state. |

---

## 💡 Real-World Usage Example

```jsx
<DeleteConfirmModal
  show={deleteModalOpen}
  onHide={() => setDeleteModalOpen(false)}
  onConfirm={handleDeleteRecord}
  itemName="Investment Request #42"
  submitting={isDeleting}
/>
```

> **Tip:** When using [`useRecordActions`](../hooks/useRecordActions.md), `DeleteConfirmModal` is generated and wired automatically via `deleteModalComponent`!

---

## 🔗 Related Components & Hooks
- [`useRecordActions`](../hooks/useRecordActions.md)
- [`ActionConfirmModal`](ActionConfirmModal.md)
