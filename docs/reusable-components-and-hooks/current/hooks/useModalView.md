# `useModalView` (`useModal`)

> **File Path:** [`src/hooks/useModalView.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useModalView.js)  
> **Type:** React Custom Hook  
> **Role:** Micro-Controller for Modal Visibility State

---

## 📌 Overview

`useModal` is the standard lightweight hook for managing binary modal visibility in the Nexora ERP. It replaces repetitive `const [show, setShow] = useState(false)` declarations with a standardized `{ open, show, hide }` object.

---

## 📥 Import

```javascript
import { useModal } from '@/hooks/useModalView';
```

---

## ⚙️ Parameters API

```typescript
useModal(initialState?: boolean): { open: boolean, show: () => void, hide: () => void }
```

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `initialState` | `boolean` | `false` | Initial visibility state of the modal. |

---

## 📤 Return Value

- **`open`** (`boolean`): Current modal visibility (`true` = visible, `false` = hidden). Pass this to `show` prop of modals.
- **`show`** (`Function`): Callback to open the modal: `() => setOpen(true)`.
- **`hide`** (`Function`): Callback to close the modal: `() => setOpen(false)`. Pass this to `onHide` prop of modals.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useModal } from '@/hooks/useModalView';
import CreateDepartmentModal from './modals/CreateDepartmentModal';

export default function DepartmentManagement() {
  const createModal = useModal();

  return (
    <div>
      <button className="btn btn-primary btn-sm" onClick={createModal.show}>
        + New Department
      </button>

      <CreateDepartmentModal
        show={createModal.open}
        onHide={createModal.hide}
      />
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`CrudModal`](../components/CrudModal.md)
- [`AppModal`](../components/AppModal.md)
- [`useActionConfirm`](useActionConfirm.md)
