# `StatusBadge`

> **File Path:** [`src/components/ui/StatusBadge.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/StatusBadge.jsx)  
> **Type:** React UI / Badge Component  
> **Role:** Single Source of Truth for Status Badges & Color Palette

---

## 📌 Overview

`StatusBadge` is the single authoritative source of truth for status badge styling across the entire ERP. Built on top of [`AppBadge`](AppBadge.md), it guarantees optimal contrast and readability in both Light and Dark modes.

### Key Features:
1. **Universal Status Normalization**: Automatically normalizes any backend string (e.g. `'approved'`, `'APPROVED'`, `'Approve'`, `'completed'`, `'draft'`, `'pending_approval'`, `'rejected'`, `'paid'`, `'frozen'`) to the correct soft color variant, border, and colored indicator dot.
2. **Boolean Auto-Mapping**: Automatically maps boolean values (`true` ➔ `Active` / `success`, `false` ➔ `Inactive` / `secondary`), including string booleans (`'true'`, `'false'`).
3. **Prettified Display Text**: Converts snake_case keys (e.g. `'pending_approval'`) into human-readable text (`Pending Approval`) unless `status_display` is explicitly provided.
4. **Theme Resilience**: Uses [`AppBadge`](AppBadge.md) under the hood with a subtle 2px gap between the status dot and text label, eliminating light-on-light or dark-on-dark contrast failures.
5. **Consistency**: Developers should never invent ad-hoc `badge-success` or inline colors for statuses. Always use `StatusBadge`.

---

## 📥 Import

```javascript
import StatusBadge, { getStatusVariant } from '@/components/ui/StatusBadge';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `value` | `string` | — | **Yes** | Raw backend status string (e.g. `'submitted'`, `'approved'`). |
| `status_display`| `string` | — | No | Custom human label to override the default prettified string. |
| `variant` | `string` | — | No | Force a specific variant (overrides auto-mapping). |
| `className` | `string` | `''` | No | Additional CSS classes. |

---

## 🎨 Status Variant Palette Mapping

| Status Group | Examples | Variant | Visual Style |
| :--- | :--- | :--- | :--- |
| **Not Started / Neutral** | `draft`, `identified`, `new`, `open`, `dismissed` | `secondary` / `success` | Soft grey or soft green badge |
| **In Progress** | `in_progress`, `running`, `validating`, `under_review` | `primary` | Soft blue badge with blue dot |
| **Awaiting Action** | `pending`, `pending_approval`, `unpaid`, `to_be_paid` | `warning` | Soft amber/orange badge with warning dot |
| **Approved / Success** | `approved`, `completed`, `paid`, `resolved`, `active` | `success` | Soft emerald green badge with green dot |
| **Rejected / Critical** | `rejected`, `declined`, `failed`, `cancelled`, `overdue`| `danger` | Soft crimson red badge with red dot |

---

## 💡 Real-World Usage Example

```jsx
// In Table column cell:
{
  header: 'Status',
  accessor: 'status',
  cell: (row) => <StatusBadge value={row.status} status_display={row.status_display} />,
}

// In Details Header:
<DetailsHeader
  title="Loan Application"
  status={record?.status} // DetailsHeader automatically renders StatusBadge
/>
```

---

## 🔗 Related Components & Hooks
- [`DetailsHeader`](DetailsHeader.md)
- [`DetailsField`](DetailsCard.md)
- [`SmartTableSection`](SmartTableSection.md)
