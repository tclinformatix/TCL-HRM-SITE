# `TableColumns` (Global Column Factories)

> **File Path:** [`src/components/table/columns/`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/columns/index.js)  
> **Type:** Global Table Column Factory Suite  
> **Role:** Single Source of Truth for Recurring Table Column Design, Alignment, and Formatting

---

## 📌 Overview

Instead of hand-rolling inline JSX inside every `*TableConfig.js` hook, use the global `make*Column` factories exported from `@/core`. Each factory returns a standard plain column descriptor (`{ key, label, align, headerClassName, className, render, ... }`), so it works identically across `TableView` / `SmartTableSection`, `CrudSubTable`, `SubTable`, and `TreeTableView`.

### Key Architectural Benefits
1. **Unified Visual Design:** One place controls typography, dark-mode contrast (`text-body-emphasis`), monospace tabular numerals, and badge styling across all modules.
2. **Cross-Engine Alignment:** Normalizes `'left' | 'right' | 'start' | 'center' | 'end'` into Bootstrap 5 logical alignment props (`align`, `headerClassName`, `className`).
3. **Flexible Data Extraction:** Every factory supports `getValue(row, rawValue)` (or domain-specific extractors like `getEmployee`) to adapt to differing API payload shapes without rewriting JSX.
4. **Full Escape Hatch:** Every factory accepts standard column overrides (`width`, `minWidth`, `underlineOnHover`, `copyable`, `render`, etc.) as trailing keys.

---

## 📥 Import

```javascript
import {
  defineColumn,
  makeSelectionColumn,
  makeEmployeeColumn,
  makeStatusColumn,
  makeDateColumn,
  makeCurrencyColumn,
  makeQuantityColumn,
  makePercentColumn,
  makeCodeColumn,
  makeBadgeColumn,
  makeEntityLinkColumn,
  makeTextMetaColumn,
} from '@/core';
```

---

## ⚙️ Factory Reference

### 1. `defineColumn(config, colOverrides)`
Base builder powering all global and module-local column factories.
- Normalizes `align` (`'start' | 'center' | 'end'`).
- Applies optional `getValue(row, rawValue)` before calling `render(resolvedValue, row, rawValue, idx)`.
- Preserves explicit `colOverrides.render` when a table needs a full custom override.

### 2. `makeEmployeeColumn(options)`
Canonical Employee identity column built on [`EmployeeCell`](EmployeeCell.md) (`Name (EMP-ID)` + `Department • Designation` below).

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `key` | `string` | `'employee'` | Column key |
| `label` | `string` | `'Employee'` | Header label |
| `getEmployee` | `(row, val) => object` | `undefined` | Explicit employee object extractor |
| `basePath` | `string` | `undefined` | Links cell via `TableLink` to `${basePath}/${id}` |
| `companyId` | `string\|number` | `undefined` | Optional `?company_id=` query parameter appended to `basePath` link |
| `getHref` | `(row) => string` | `undefined` | Custom link URL builder |
| `getId` | `(row) => string\|number` | `row => row?.id` | Record ID extractor for `basePath` |
| `showId` | `boolean` | `true` | Show `(EMP-ID)` badge |
| `showMeta` | `boolean` | `true` | Show `Department • Designation` subtitle |
| `showStatus` | `boolean` | `false` | Show inline `StatusBadge` next to name |
| `showAvatar` | `boolean` | `false` | Show circular employee avatar |
| `subText` | `ReactNode \| fn` | `undefined` | Override subtitle text |

### 3. `makeStatusColumn(options)`
Centered `StatusBadge` column with automatic `status_display` mapping.
- Defaults: `key = 'status'`, `label = 'Status'`, `align = 'center'`, `displayKey = 'status_display'`.
- Options: `defaultValue`, `variant`, `emptyText = '—'`, `getValue`.

### 4. `makeDateColumn(options)`
Tabular monospace date column using `formatDateText`.
- Defaults: `key = 'created_at'`, `label = 'Date'`, `align = 'start'`, `variant = 'text'`.
- Options:
  - `variant: 'text' | 'badge'` — defaults to crisp monospace text (`'badge'` renders [`DateBadge`](DateBadge.md)).
  - `endKey` — renders date range `${start} → ${end}` (`rangeLayout: 'inline'`, collapses same-day ranges) or two-line `From: ... / To: ...` (`rangeLayout: 'stacked'`, customizable via `rangePrefixes`).
  - `byKey` — dot-path or function for audit creator subline (`by <name>`).
  - `tone: 'muted' | 'default' | 'emphasis'`.

### 5. `makeCurrencyColumn(options)`
Right-aligned 2-decimal monetary column.
- Defaults: `key = 'amount'`, `label = 'Amount'`, `align = 'end'`, `symbol = '৳'`, `allowNegative = false`, `nullDisplay = '—'`.
- Options: `currencyKey` (e.g. `'currency_code'` for multi-currency rows), `allowNegative` (for accounting credits/debits), `suffix` (e.g. `' / hr'`), `tone` (`'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'muted'`), `weight` (`'normal' | 'medium' | 'semibold' | 'bold'`), `size` (`'12' | '13'`).

### 6. `makeQuantityColumn(options)`
Right-aligned numeric/quantity column (`decimals = 3` for ERP part-units, `decimals = 0` for whole counts, optional `maxDecimals` for fractional days/hours).
- Options: `unit` (string or `(num, row) => string`), `unitKey`, `asBadge = false`, `badgeVariant` (string or `(num, row) => string`), `badgeSize = 'sm'`, `icon`, `tone`.

### 7. `makePercentColumn(options)`
Centered monospace percentage column (`decimals = 2`).
- Options: `showPlus = false`, `asBadge = false`, `badgeVariant = 'primary'`, `badgeSize = 'sm'`.

### 8. `makeCodeColumn(options)`
Monospace identifier column with `copyable: true` enabled by default.
- Options: `asBadge = true` (`CodeBadge` vs plain bold monospace), `copyable = true`, `basePath`, `companyId`, `getHref`.

### 9. `makeBadgeColumn(options)`
Categorical `AppBadge` pill column (`Type`, `Origin`, `Category`, `Priority`).
- Options: `variant`, `variantMap`, `labelMap`, `displayKey`, `size = 'sm'`, `pill = false`, `dot = false`, `icon`.

### 10. `makeEntityLinkColumn(options)`
Navigable `TableLink` column with optional truncated subtitle (`subTextKey` / `getSubText`).

### 11. `makeTextMetaColumn(options)`
Two-line stacked non-link metadata column (`getPrimary` + `getSecondary` / `secondaryKey`).

---

## 💡 Real-World Usage Example

```javascript
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/hooks/useSalaryIncrementManagementTableConfig.js
import { useMemo } from 'react';
import {
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makePercentColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';

export const useSalaryIncrementManagementTableConfig = () => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({ underlineOnHover: true, showMeta: false, showStatus: true }),
      makeTextMetaColumn({
        key: 'designation_department',
        label: 'Designation & Department',
        getPrimary: (row) => row?.employee_details?.employee_designation_name,
        getSecondary: (row) => row?.employee_details?.employee_department_name,
      }),
      makeCurrencyColumn({ key: 'current_salary', label: 'Current Salary', weight: 'medium', size: '12' }),
      makePercentColumn({ key: 'increment_percentage', label: 'Increment %', showPlus: true, asBadge: true }),
      makeCurrencyColumn({ key: 'final_salary', label: 'Final Salary', tone: 'success', weight: 'bold' }),
      makeDateColumn({ key: 'effective_from', label: 'Effective Date' }),
      makeStatusColumn({
        key: 'is_applied',
        label: 'Applied',
        getValue: (row, val) => (val ? 'applied' : 'pending_application'),
      }),
      makeStatusColumn(),
    ],
    []
  );

  return { columns };
};
```

---

## 🧭 When to Use a Factory vs. Custom `render` (Rule of 3)

| Scenario | Recommended Approach |
| :--- | :--- |
| Standard identity, status, date, currency, quantity, %, code, badge, entity link, or 2-line metadata | **Use a Tier 1 global factory** (`make*Column`) directly. |
| Custom domain widget (progress bars, multi-action inline cells, complex attendance check-in/out blocks) | **Use `defineColumn`** with a custom `render` so alignment and overrides stay consistent. |
| New domain column repeated across **3+ tables in one module** | Create a **module-local `shared/columns.jsx`** composed from `@/core` primitives. |
| New domain column repeated across **3+ tables across multiple modules** | **Promote** to a new file in `src/components/table/columns/` and export from `@/core`. |

> [!IMPORTANT]
> Never add domain column presets directly inside `TableView.jsx` or `CrudSubTable.jsx`. Keep table engines presentation-only and compose new column presets via `defineColumn`.

---

## 🔗 Related Components
- [`EmployeeCell`](EmployeeCell.md)
- [`StatusBadge`](StatusBadge.md)
- [`DateBadge`](DateBadge.md)
- [`TableLink`](TableLink.md)
- [`SmartTableSection`](SmartTableSection.md)
