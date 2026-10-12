# `useDebounceSearchSync`

> **File Path:** [`src/hooks/useDebounceSearchSync.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useDebounceSearchSync.js)  
> **Type:** React Custom Hook  
> **Role:** Debounced Search Input Synchronization with URL

---

## 📌 Overview

`useDebounceSearchSync` handles the synchronization between an immediate local search text input and debounced updates written to URL search params.

Typing in a search box should feel instant (no input lag), but sending network requests or modifying browser history on every keystroke causes stuttering and excessive queries. This hook debounces changes (default: 400ms) and resets the page number to `1` upon search query updates.

---

## 📥 Import

```javascript
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
```

---

## ⚙️ Parameters API

```typescript
useDebounceSearchSync(options?: object): { searchText: string, setSearchText: Function }
```

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `options.paramKey` | `string` | `'search'` | Query string key in the URL. |
| `options.delay` | `number` | `400` | Debounce delay in milliseconds. |
| `options.onDebouncedChange`| `Function` | — | Callback fired after debounce window: `(term) => void`. |

---

## 📤 Return Value

- **`searchText`** (`string`): The immediate, live text value for binding to the `<input>` element.
- **`setSearchText`** (`Function`): Input change event handler: `(newVal) => void`.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';

export default function CustomSearchBox() {
  const { searchText, setSearchText } = useDebounceSearchSync({
    paramKey: 'search',
    delay: 350,
  });

  return (
    <input
      type="text"
      className="form-control form-control-sm"
      placeholder="Type to search..."
      value={searchText}
      onChange={(e) => setSearchText(e.target.value)}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](../components/SmartTableSection.md)
- [`useCrudList`](useCrudList.md)
