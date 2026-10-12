# `DetailsCard` & `DetailsField`

> **File Path:** [`src/components/details/DetailsCard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/details/DetailsCard.jsx)  
> **Type:** React UI / Layout Component  
> **Role:** Standardized Section Card Container and Auto-Formatting Field Display

---

## 📌 Overview

`DetailsCard` (also aliased as `DetailsSection`) standardizes the display of metadata sections on detail pages.

Paired with `DetailsField`, it features:
1. **Consistent Design**: Card styling with icon headers, theme border-radius, and optional edit-mode triggers.
2. **Auto-Formatting Engine**: `DetailsField` automatically formats values based on `type`:
   - `'currency'`: Formats numbers with Bangladeshi Taka symbol (৳) and comma separators (via `formatCurrency`).
   - `'date'`: Formats timestamps via `formatDateText`.
   - `'status'`: Renders a standardized [`StatusBadge`](StatusBadge.md).
   - `'download'`: Renders an interactive [`DocumentDownloadButton`](DocumentDownloadButton.md).
   - `'code'`: Displays monospace typography for account codes/IDs.
   - `'badge'`: Renders soft pill badge.

---

## 📥 Import

```javascript
import { DetailsCard, DetailsField } from '@/components/details/DetailsCard';
```

---

## ⚙️ `DetailsField` Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label` | `string` | — | Metadata label. |
| `value` | `any` | — | Raw value to display. If falsy, displays `'—'`. |
| `type` | `'date'\|'currency'\|'status'\|'download'\|'code'\|'badge'` | — | Auto-formatter engine selector. |
| `xl`, `lg`, `md`, `sm`| `number` | `3`, `4`, `—`, `6` | Bootstrap grid column width span. |
| `fontMonospace` | `boolean` | `false` | Apply monospace font styling. |
| `placeholder` | `string` | `'—'` | Custom placeholder when value is empty. |

---

## ⚙️ `DetailsCard` Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | — | Section card header title. |
| `titleIcon` | `string` | — | Iconify icon name (e.g. `'solar:wallet-money-broken'`). |
| `titleTrailing` | `ReactNode` | `null` | Trailing element (e.g. status badge or edit button) in card header. |
| `children` | `ReactNode` | — | Card content (usually a `<Row className="g-3">` of `DetailsField`s). |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { Row } from 'react-bootstrap';
import { DetailsCard, DetailsField } from '@/components/details/DetailsCard';

export default function InvestmentDetailsSection({ record }) {
  return (
    <DetailsCard
      title="Investment Details"
      titleIcon="solar:wallet-money-broken"
    >
      <Row className="g-3">
        <DetailsField
          label="Investment Type"
          value={record?.investment_type_name}
        />
        <DetailsField
          label="Approved Amount"
          value={record?.amount}
          type="currency"
        />
        <DetailsField
          label="Submission Date"
          value={record?.created_at}
          type="date"
        />
        <DetailsField
          label="Approval Status"
          value={record?.status}
          type="status"
        />
        <DetailsField
          label="Proof Document"
          value={record?.document_url}
          type="download"
          fileName="investment_proof.pdf"
        />
      </Row>
    </DetailsCard>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`DetailsHeader`](DetailsHeader.md)
- [`EmployeeSectionCard`](EmployeeSectionCard.md)
- [`DocumentDownloadButton`](DocumentDownloadButton.md)
- [`StatusBadge`](StatusBadge.md)
