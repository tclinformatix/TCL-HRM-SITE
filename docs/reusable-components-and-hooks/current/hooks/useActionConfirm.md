# `useActionConfirm`

> **File Path:** [`src/hooks/useActionConfirm.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useActionConfirm.js)  
> **Type:** React Custom Hook  
> **Role:** Declarative Action Confirmation Controller

---

## 📌 Overview

`useActionConfirm` is a lightweight hook that allows any button or handler to trigger an [`ActionConfirmModal`](../components/ActionConfirmModal.md) before executing an action.

It decouples the imperative trigger (`triggerConfirm({ ... })`) from the declarative modal component rendering (`confirmModalProps`), making actions like "Submit for Approval", "Reverse Entry", or "Cancel Request" clean and reliable.

---

## 📥 Import

```javascript
import { useActionConfirm } from '@/hooks/useActionConfirm';
// or
import useActionConfirm from '@/hooks/useActionConfirm';
```

---

## ⚙️ Parameters API

The hook accepts no parameters on instantiation:

```typescript
useActionConfirm(): UseActionConfirmReturn
```

---

## 📤 Return Value

- **`triggerConfirm(config)`**: Function to prompt the confirmation dialog.
  - `config.actionName` (`string`): Action verb (e.g., `'Submit'`, `'Cancel'`).
  - `config.message` (`string`): Confirmation prompt text.
  - `config.variant` (`'success'|'danger'|'warning'|'primary'`): Visual theme of confirm button.
  - `config.onConfirm` (`Function`): Async callback executed when user confirms.
- **`confirmModalProps`** (`object`): Props bundle ready to spread directly onto [`<ActionConfirmModal {...confirmModalProps} />`](../components/ActionConfirmModal.md).

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useActionConfirm from '@/hooks/useActionConfirm';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import AppButton from '@/components/ui/AppButton';

export default function SubmitActionButton({ record, onSubmitSuccess }) {
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const handleClick = () => {
    triggerConfirm({
      actionName: 'Submit for Approval',
      message: `Are you sure you want to submit application #${record.id}? You cannot edit this afterwards.`,
      variant: 'primary',
      onConfirm: async () => {
        await myApi.submit(record.id);
        onSubmitSuccess?.();
      },
    });
  };

  return (
    <>
      <AppButton variant="primary" onClick={handleClick}>
        Submit
      </AppButton>

      {/* Renders the confirm modal */}
      <ActionConfirmModal {...confirmModalProps} />
    </>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`ActionConfirmModal`](../components/ActionConfirmModal.md)
- [`DecisionModal`](../components/DecisionModal.md)
- [`useRecordActions`](useRecordActions.md)
