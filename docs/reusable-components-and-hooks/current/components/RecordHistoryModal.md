# `RecordHistoryModal`

> **File Path:** [`src/components/modals/RecordHistoryModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/modals/RecordHistoryModal.jsx)  
> **Type:** React UI / Modal Component  
> **Role:** Audit Trail Timeline & Field Change Inspector

---

## 📌 Overview

`RecordHistoryModal` provides the full historical audit log for an individual record.

### Key Features:
1. **Interactive Timeline**: Renders a chronologically ordered tree of changes ([`HistoryTree`](HistoryTree.md)).
2. **Field-Level Diffing**: Shows before/after values for each modified field.
3. **Actor & Timestamp**: Displays who performed the change (actor avatar, name, email) and the timestamp.
4. **Audit RBAC Check**: Enforces `'audit-view'` permission check automatically.

---

## 📥 Import

```javascript
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `fetchData` | `Function` | — | **Yes** | Async fetch function: `() => Promise<Array<object>>`. |
| `modelName` | `string` | — | No | Entity model name for error messages and permission gating. |

---

## 💡 Real-World Usage Example

```jsx
<RecordHistoryModal
  show={showHistory}
  onHide={() => setShowHistory(false)}
  fetchData={() => myApi.getHistory(record.id)}
  modelName="Loan Application"
/>
```

> **Tip:** When using [`useRecordActions`](../hooks/useRecordActions.md), `RecordHistoryModal` is managed and rendered automatically via `recordHistoryModalComponent`!

---

## 🔗 Related Components & Hooks
- [`useRecordActions`](../hooks/useRecordActions.md)
- [`HistoryViewModal`](HistoryViewModal.md)
