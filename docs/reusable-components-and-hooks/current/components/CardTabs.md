# `CardTabs`

> **File Path:** [`src/components/ui/CardTabs.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/CardTabs.jsx)  
> **Type:** React UI / Navigation Component  
> **Role:** Card-Styled Tab Header with Badge Counts & Icons

---

## 📌 Overview

`CardTabs` provides a high-density, card-styled tab navigation bar. It is styled with active pill tabs, icons, and counter badges (e.g. showing number of pending records or lines).

Pairs seamlessly with [`useTabState`](../hooks/useTabState.md) to synchronize active tab selection with the URL query parameters.

---

## 📥 Import

```javascript
import CardTabs from '@/components/ui/CardTabs';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `tabs` | `Array<object>` | `[]` | **Yes** | Tab descriptors array: `[{ eventKey, label, icon, badge, visible }]`. |
| `activeKey` | `string` | — | **Yes** | Current active tab key. |
| `onSelect` | `Function` | — | **Yes** | Tab selection callback: `(eventKey) => void`. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import CardTabs from '@/components/ui/CardTabs';
import useTabState from '@/hooks/useTabState';

export default function LoanTabsOverview({ pendingCount, approvedCount }) {
  const [activeTab, setActiveTab] = useTabState('tab', 'pending');

  const tabs = [
    {
      eventKey: 'pending',
      label: 'Pending Requests',
      icon: 'solar:clock-circle-broken',
      badge: pendingCount,
    },
    {
      eventKey: 'approved',
      label: 'Approved Loans',
      icon: 'solar:check-circle-broken',
      badge: approvedCount,
    },
    {
      eventKey: 'rejected',
      label: 'Rejected',
      icon: 'solar:close-circle-broken',
    },
  ];

  return <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />;
}
```

---

## 🔗 Related Components & Hooks
- [`useTabState`](../hooks/useTabState.md)
