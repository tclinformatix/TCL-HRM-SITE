# `useModal` Hook Reference

The `useModal` hook (exported from `src/hooks/useModalView.js`) is a lightweight state controller for managing modal dialog open and closed states.

---

## 1. API Signature

```javascript
import { useModal } from '@/hooks/useModalView';

const modal = useModal(initialState);
```

### Parameters
* **`initialState`** `(boolean, Optional)`: Initial visibility state. Defaults to `false`.

### Returns
An object with the following properties:
* **`open`** `(boolean)`: State variable indicating whether the modal is visible.
* **`show`** `(Function)`: Callback function to open the modal (`setOpen(true)`). Memoized to maintain a stable reference.
* **`hide`** `(Function)`: Callback function to close the modal (`setOpen(false)`). Memoized to maintain a stable reference.

---

## 2. Usage Example

```jsx
import React from 'react';
import { useModal } from '@/hooks/useModalView';
import CreateRecordModal from './modals/CreateRecordModal';

const Page = () => {
  const createModal = useModal();

  return (
    <div>
      <button onClick={createModal.show}>Open Form</button>

      <CreateRecordModal
        show={createModal.open}
        onHide={createModal.hide}
      />
    </div>
  );
};
```
---

## 3. Best Practices

* **Orchestrating Multiple Modals**: For pages containing multiple action dialogs (e.g. Create, Edit, Delete, History), declare independent hook references to isolate visibility state:
  ```javascript
  const createModal = useModal();
  const editModal = useModal();
  const deleteModal = useModal();
  ```
* **Performance Optimization**: Because `show` and `hide` use `useCallback` with empty dependency arrays, their function references never change. This prevents unnecessary re-renders of the child modal components when they are passed down as props.
