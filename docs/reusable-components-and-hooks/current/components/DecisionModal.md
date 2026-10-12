# `DecisionModal` (`ApproveModal` & `RejectModal`)

> **File Path:** [`src/components/modals/DecisionModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/modals/DecisionModal.jsx)  
> **Type:** React UI / Modal Component  
> **Role:** Universal Workflow Decision Modal (Approve, Reject, Cancel) with Optional/Required Remarks

---

## 📌 Overview

`DecisionModal` provides the workflow decision interface across all approval chains in the ERP.

### Key Capabilities:
1. **Dual Tone (Positive vs. Negative)**:
   - `type="positive"`: Green styling (Approve, Verify, Confirm, Mark as Paid). Remarks typically optional.
   - `type="negative"`: Red styling (Reject, Decline, Cancel). Remarks automatically enforced as required!
2. **Built-in Remarks Field**: Includes a `<textarea>` for justifications, capturing reviewer feedback.
3. **AppModal Foundation**: Inherits keyboard accessibility, smooth animations, and clean modal layout.

---

## 📥 Import

```javascript
import DecisionModal from '@/components/modals/DecisionModal';
// Specialized aliases also available:
import ApproveModal from '@/components/modals/ApproveModal';
import RejectModal from '@/components/modals/RejectModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `onConfirm` | `Function` | — | **Yes** | Callback receiving remarks: `({ remarks }) => Promise<void>`. |
| `type` | `'positive'\|'negative'` | `'positive'` | No | Tone of the modal. Negative enforces remarks validation. |
| `title` | `string` | — | No | Modal title. |
| `message` | `string` | — | No | Decision prompt text. |
| `itemName` | `string` | `''` | No | Item name or code being reviewed. |
| `showRemarks` | `boolean` | `true` | No | Toggle remarks textarea. |
| `requireRemarks`| `boolean` | `false` | No | Force remarks to be non-empty (auto-true for negative actions). |
| `submitting` | `boolean` | `false` | No | Submission pending state. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React, { useState } from 'react';
import DecisionModal from '@/components/modals/DecisionModal';

export default function ApprovalButtons({ record, onApproved, onRejected }) {
  const [modalType, setModalType] = useState(null); // 'positive' or 'negative'

  const handleConfirm = async ({ remarks }) => {
    if (modalType === 'positive') {
      await myApi.approve(record.id, { remarks });
      onApproved?.();
    } else {
      await myApi.reject(record.id, { remarks });
      onRejected?.();
    }
    setModalType(null);
  };

  return (
    <>
      <button className="btn btn-success btn-sm" onClick={() => setModalType('positive')}>
        Approve
      </button>
      <button className="btn btn-outline-danger btn-sm" onClick={() => setModalType('negative')}>
        Reject
      </button>

      {modalType && (
        <DecisionModal
          show={Boolean(modalType)}
          onHide={() => setModalType(null)}
          type={modalType}
          title={modalType === 'positive' ? 'Approve Application' : 'Reject Application'}
          itemName={`Application #${record.id}`}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`ActionConfirmModal`](ActionConfirmModal.md)
- [`useDetailsWorkflow`](../hooks/useDetailsWorkflow.md)
