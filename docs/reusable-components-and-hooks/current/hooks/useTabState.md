# `useTabState`

> **File Path:** [`src/hooks/useTabState.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useTabState.js)  
> **Type:** React Custom Hook  
> **Role:** URL Query Synchronized Tab State Controller

---

## 📌 Overview

`useTabState` synchronizes tab selection with the browser URL query parameter (e.g. `?tab=schedule`).

### Key Benefits:
1. **Browser Navigation**: Browser Back and Forward buttons navigate between tabs naturally.
2. **Sharable URLs**: Sharing a link opens the exact tab directly.
3. **Typo Resilience (`validTabs`)**: If a user enters an invalid tab key in the URL, the hook falls back gracefully to `defaultTab` instead of rendering a blank view.
4. **Preserved Parameters**: Preserves critical scope parameters (e.g., `company_id`) during tab switching.

---

## 📥 Import

```javascript
import useTabState from '@/hooks/useTabState';
```

---

## ⚙️ Parameters API

```typescript
useTabState(paramName?: string, defaultTab?: string, options?: object): [string, (tab: string) => void]
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `paramName` | `string` | `'tab'` | No | The query parameter key in the URL (e.g. `'tab'`, `'sub_tab'`). |
| `defaultTab` | `string` | `''` | No | Fallback tab key if the URL does not contain `paramName`. |
| `options.validTabs` | `Array<string>` | — | No | Whitelist of recognized tab identifiers to guard against typos. |
| `options.preserveParams` | `Array<string>` | `['company_id', 'company']` | No | List of URL search parameter keys to keep intact during tab changes. |

---

## 📤 Return Value

Returns a tuple: `[activeTab, setTab]`
- **`activeTab`** (`string`): The currently active tab identifier.
- **`setTab`** (`Function`): Callback to change the active tab: `(tabName) => void`. Updates local state immediately and updates the URL asynchronously.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';

const TABS = [
  { eventKey: 'overview', label: 'Overview', icon: 'solar:notes-broken' },
  { eventKey: 'installments', label: 'Installments Schedule', icon: 'solar:calendar-broken' },
  { eventKey: 'history', label: 'Audit History', icon: 'solar:history-broken' },
];

export default function TabbedLoanDetails({ record }) {
  const [activeTab, setActiveTab] = useTabState('tab', 'overview', {
    validTabs: ['overview', 'installments', 'history'],
  });

  return (
    <div>
      <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />

      <div className="mt-3">
        {activeTab === 'overview' && <OverviewPanel record={record} />}
        {activeTab === 'installments' && <InstallmentsPanel record={record} />}
        {activeTab === 'history' && <HistoryPanel record={record} />}
      </div>
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`CardTabs`](../components/CardTabs.md)
