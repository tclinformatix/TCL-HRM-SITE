# `useUrlParamSync` (`useUrlFilter`)

> **File Path:** [`src/hooks/useUrlParamSync.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useUrlParamSync.js) & [`src/hooks/useUrlFilter.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useUrlFilter.js)  
> **Type:** React Custom Hook  
> **Role:** Reactive URL Query String Serializer & Patcher

---

## 📌 Overview

`useUrlFilter` / `useUrlParamSync` provides a simple, bulletproof function to patch the current URL's query parameters without reloading the page or wiping out existing query parameters.

Passing a key with a value (e.g., `{ status: 'approved' }`) sets or updates `?status=approved`. Passing `undefined` or `''` removes the parameter from the URL cleanly.

---

## 📥 Import

```javascript
import useUrlFilter from '@/hooks/useUrlFilter';
```

---

## ⚙️ Parameters API

Takes no parameters on initialization:

```typescript
useUrlFilter(): (patch: Record<string, string | number | undefined | null>, options?: object) => void
```

---

## 📤 Return Value

Returns a single function: `patchUrl(patchObject, options)`

- **`patchObject`** (`Record<string, any>`): Key-value pairs to set or remove. Setting a key to `undefined` deletes it from the query string.
- **`options.replace`** (`boolean`, default: `true`): If `true`, replaces the current history entry; if `false`, pushes a new entry onto the browser history stack.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useUrlFilter from '@/hooks/useUrlFilter';

export default function StatusFilterButtons() {
  const patchUrl = useUrlFilter();

  return (
    <div className="btn-group btn-group-sm">
      {/* Set status to approved and reset page */}
      <button
        className="btn btn-outline-success"
        onClick={() => patchUrl({ status: 'approved', page: '1' })}
      >
        Approved
      </button>

      {/* Clear status filter */}
      <button
        className="btn btn-outline-secondary"
        onClick={() => patchUrl({ status: undefined, page: '1' })}
      >
        All
      </button>
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useCrudList`](useCrudList.md)
- [`useTabState`](useTabState.md)
