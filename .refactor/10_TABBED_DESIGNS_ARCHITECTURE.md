# 10. Tabbed Designs Architecture: Declarative, Guarded & Lazy-Loaded

## 1. Problem Statement: The Tab Fragmentation in the ERP

Tabbed navigation is ubiquitous across this ERP:
1. **Details Page Sub-Tabs:** e.g., Vendor Details (`Types`, `Capabilities`), Loan Details (`Repayment Schedule`, `Loan History`, `Amortization`), Payroll Run (`Summary`, `Employees`, `Payslips`, `Vouchers`).
2. **Listing Status Filter Tabs:** e.g., My Loans / Attendance (`All`, `Active`, `Pending`, `Closed`), where clicking a tab changes the filter and refreshes the data grid.
3. **Multi-Section Form / Modal Tabs:** Complex forms split into sections (`Basic Info`, `Financial Details`, `Statutory Settings`, `Documents`).
4. **Configuration / Settings Tabs:** Module settings with 5–8 distinct panels.

### The Current Architectural Problems:
1. **Imperative JSX Ternary Soup:**
   Every single tabbed details page manually writes:
   ```jsx
   // Boilerplate repeated in dozens of pages:
   const [activeTab, setActiveTab] = useTabState('tab', 'current');
   <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
   <CardBody>
     {activeTab === 'amortization' ? (
       <AmortizationTab data={data} />
     ) : activeTab === 'current' ? (
       <RepaymentScheduleTab ... />
     ) : (
       <EmployeeHistoryTab ... />
     )}
   </CardBody>
   ```
2. **Eager Data Fetching (Network Waste):**
   Pages often fire 4 to 6 separate API calls in `useEffect` on mount for all tabs simultaneously, even if the user only looks at the first tab and leaves!
3. **Unprotected Tabs & Blank Screen Bugs:**
   If a user visits `?tab=secret_history` or types a typo `?tab=wrong`, the ternary chain evaluates to `null` or crashes, displaying an empty white box with no tabs highlighted and no way to navigate back.
4. **Ad-Hoc Permission Filtering:**
   Tabs requiring specific permissions (e.g., `auditView`, `disburse`, `salary_view`) must be manually checked in every page:
   `[can.auditView && { eventKey: 'history', ... }].filter(Boolean)`. If someone navigates via URL to `?tab=history`, the tab content isn't guarded at the tab router level.
5. **No Form Validation Awareness in Modal Tabs:**
   In multi-tab forms, when a user clicks "Save", if an invalid input lives on Tab 3 while the user is looking at Tab 1, nothing happens visually. The user has no idea why the form didn't submit!

---

## 2. The Generalization Solution: 3 Specialized Tab Paradigms

We unify all tabbed designs into **three declarative patterns** sharing a common core:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Universal Tab Descriptor                        │
│   { key, label, icon, badge, permission, visible, component, props }   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                          ▼
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│ Pattern A:       │       │ Pattern B:       │       │ Pattern C:       │
│ Details Sub-Tabs │       │ Listing Filter   │       │ Form / Modal     │
│ (<CardTabsView>) │       │ (<FilterTabs>)   │       │ (<FormTabs>)     │
│ - Lazy rendering │       │ - Syncs with URL │       │ - RHF error badge│
│ - RBAC guarded   │       │ - Auto table     │       │ - Jump to first  │
│ - URL deep-link  │       │   invalidation   │       │   invalid tab    │
└──────────────────┘       └──────────────────┘       └──────────────────┘
```

---

## 3. The Universal Tab Descriptor Schema

Every tab across the entire ERP is defined using a standard descriptor object:

```typescript
interface TabDefinition {
  key: string;                                   // Unique tab key (e.g. 'schedule', 'history')
  label: string;                                 // Display title
  icon?: string;                                 // Iconify icon name
  badge?: number | string | (() => number);      // Count badge (e.g. 12 line items)
  badgeVariant?: 'primary' | 'danger' | 'info';  // Badge style (defaults to primary)
  permission?: string;                           // RBAC action (e.g. 'auditView', 'view')
  visible?: boolean | ((context: any) => boolean);// Pure visibility condition
  component: React.ComponentType<any>;           // Tab body component (rendered only when active)
  props?: Record<string, any>;                   // Static props passed to component
  keepMounted?: boolean;                         // If true, preserves DOM state when switching tabs
}
```

---

## 4. Pattern A: Universal Details & Layout Tabs (`<CrudTabs />` & `useTabNavigation`)

For details pages, sub-tables, and settings screens, `<CrudTabs />` and `useTabNavigation` completely eliminate ternary soup, enforce autonomous RBAC, guarantee non-destructive URL parameter preservation, and enable lazy data mounting.

### Architecture & Capabilities:
1. **Non-Destructive URL Preservation (`preserveQuery: true`):**
   When switching between tabs, existing URL query parameters (e.g. `?search=doe&company=1&exempt_page=2`) are strictly preserved. Only the target `tab` parameter is modified.
2. **Autonomous RBAC Validation & Auto-Redirect:**
   If a user visits a tab without appropriate permission (e.g. `permission: 'auditView'`) or types an invalid tab key in the URL, `useTabNavigation` automatically intercepts it and redirects the URL to the first authorized tab.
3. **Dynamic Badge Evaluator:**
   Badges can be static values or dynamic functions: `badge: (record) => record?.assigned_employees?.length`.
4. **Per-Tab Header Actions (`headerActions` Slot):**
   Tabs can declare CTAs (e.g. `+ Assign Employees`, `Export Tab PDF`) rendered directly in the right corner of the tab bar.
5. **Standard Directory Convention (`tabs/[tabKey]/`):**
   Complex tabs are organized into dedicated subfolders with archetype hooks:
   ```text
   tabs/
   ├── overview/
   │   └── OverviewView.jsx
   └── employees/
       ├── useAssignedEmployeesTableConfig.js  # Dedicated sub-table column config
       ├── useAssignedEmployeesData.js         # Tab query/mutation hooks
       └── AssignedEmployeesView.jsx           # Clean tab view (< 60 lines)
   ```

### Implementation & Hook API:
```jsx
// src/core/components/tabs/CrudTabs.jsx
import React from 'react';
import CardTabs from '@/components/ui/CardTabs';
import useTabNavigation from '../../hooks/useTabNavigation';

export default function CrudTabs({
  tabs = [],
  record = null,
  companyId = null,
  refetch = null,
  defaultTabKey = null,
  tabParamKey = 'tab',
  preserveQuery = true,
  checkTabPermission = null,
  className = 'mb-3',
}) {
  const {
    activeTabKey,
    setActiveTabKey,
    authorizedTabs,
    activeTab,
  } = useTabNavigation({
    tabs,
    defaultTabKey,
    tabParamKey,
    preserveQuery,
    checkTabPermission,
    record,
  });

  if (!authorizedTabs.length) return null;

  const ActiveComponent = activeTab?.component;

  return (
    <div className={className}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <CardTabs
          tabs={authorizedTabs.map(t => ({
            eventKey: t.key,
            label: t.label,
            icon: t.icon,
            badge: typeof t.badge === 'function' ? t.badge(record) : t.badge,
            variant: t.badgeVariant || 'primary',
          }))}
          activeKey={activeTabKey}
          onSelect={setActiveTabKey}
        />
        {activeTab?.headerActions && (
          <div className="tab-header-actions ms-auto">
            {typeof activeTab.headerActions === 'function'
              ? activeTab.headerActions({ record, companyId, refetch })
              : activeTab.headerActions}
          </div>
        )}
      </div>

      <div className="tab-content-area">
        {ActiveComponent && (
          <ActiveComponent
            record={record}
            companyId={companyId}
            refetch={refetch}
            {...activeTab.props}
          />
        )}
      </div>
    </div>
  );
}
```

### Usage with `CrudDetailsPage`:
```jsx
// src/app/(admin)/loans/[id]/page.jsx
import { CrudDetailsPage, CrudTabs } from '@/core';
import { LOAN_CONFIG } from '../config/module.config';
import { loanDetailConfig } from '../config/detail.config';
import { loanTabs } from '../config/tabs.config';
import { loanApi } from '../utils/loanApi';

export default function LoanDetailsPage() {
  return (
    <CrudDetailsPage
      config={LOAN_CONFIG}
      detailConfig={loanDetailConfig}
      api={loanApi}
    >
      {({ record, companyId, refetch }) => (
        <CrudTabs
          tabs={loanTabs}
          record={record}
          companyId={companyId}
          refetch={refetch}
        />
      )}
    </CrudDetailsPage>
  );
}
```

---

## 5. Pattern B: Listing Status Filter Tabs (`<FilterTabs />`)

On listing pages, tabs often represent status filters (`All`, `Pending`, `Approved`, `Rejected`). Switching tabs updates URL query params and filters the TanStack Query data table with **zero flicker**.

### Implementation:
```jsx
// src/components/tabs/FilterTabs.jsx
'use client';

import React from 'react';
import CardTabs from '@/components/ui/CardTabs';
import useTabState from '@/hooks/useTabState';

export default function FilterTabs({
  tabs = [],
  filterKey = 'status',
  defaultKey = 'ALL',
  onFilterChange,
}) {
  const validKeys = tabs.map(t => t.key);
  const [activeKey, setActiveKey] = useTabState(filterKey, defaultKey, {
    validTabs: validKeys,
  });

  const handleSelect = (key) => {
    setActiveKey(key);
    onFilterChange?.(key === defaultKey ? undefined : key);
  };

  const formattedTabs = tabs.map(t => ({
    eventKey: t.key,
    label: t.label,
    icon: t.icon,
    badge: t.count !== undefined ? t.count : t.badge,
  }));

  return (
    <div className="card-tabs-filter-wrapper mb-3">
      <CardTabs
        tabs={formattedTabs}
        activeKey={activeKey}
        onSelect={handleSelect}
      />
    </div>
  );
}
```

### Usage with TanStack Query in Listing Page:
```jsx
// page.jsx
const STATUS_TABS = [
  { key: 'ALL', label: 'All Requests' },
  { key: 'DRAFT', label: 'Draft', badge: counts?.draft },
  { key: 'PENDING', label: 'Pending Approval', badge: counts?.pending },
  { key: 'APPROVED', label: 'Approved', badge: counts?.approved },
];

export default function LeaveRequestsPage() {
  const { filters, setFilter } = useFilters();
  
  return (
    <>
      <FilterTabs
        tabs={STATUS_TABS}
        filterKey="status"
        defaultKey="ALL"
        onFilterChange={(status) => setFilter('status', status)}
      />

      <CrudFilterBar ... />
      <DataTable ... />
    </>
  );
}
```

---

## 6. Pattern C: Multi-Step / Wizard Form Tabs (`<FormTabs />`)

For complex modals and multi-section forms (e.g. Employee Creation, Company Setup, Complex Payroll Config), forms are divided into sections. 

### Key Requirement: Form Validation Awareness
When a user clicks "Submit", `react-hook-form` generates errors. If an error is on an inactive tab:
1. `<FormTabs />` detects errors per tab and **renders a red badge with the error count** on that specific tab header.
2. If submission fails, `<FormTabs />` **automatically switches to the first tab containing an error**!

### Implementation:
```jsx
// src/components/tabs/FormTabs.jsx
'use client';

import React, { useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import CardTabs from '@/components/ui/CardTabs';

export default function FormTabs({
  tabs = [], // Array of { key, label, icon, fieldNames: ['email', 'phone', ...], component: Step1 }
  defaultTab,
}) {
  const { formState: { errors, submitCount } } = useFormContext();
  const [activeKey, setActiveKey] = useState(defaultTab || tabs[0]?.key);

  // 1. Calculate errors per tab dynamically
  const tabsWithValidation = tabs.map((tab) => {
    const errorCount = (tab.fieldNames || []).reduce((count, field) => {
      return errors[field] ? count + 1 : count;
    }, 0);

    return {
      eventKey: tab.key,
      label: tab.label,
      icon: tab.icon,
      badge: errorCount > 0 ? errorCount : undefined,
      badgeVariant: errorCount > 0 ? 'danger' : undefined,
      hasError: errorCount > 0,
    };
  });

  // 2. Auto-jump to the first invalid tab when form submission fails
  useEffect(() => {
    if (submitCount > 0 && Object.keys(errors).length > 0) {
      const firstInvalidTab = tabs.find((tab) =>
        (tab.fieldNames || []).some((field) => Boolean(errors[field]))
      );
      if (firstInvalidTab && firstInvalidTab.key !== activeKey) {
        setActiveKey(firstInvalidTab.key);
      }
    }
  }, [submitCount, errors]);

  const activeTabConfig = tabs.find((t) => t.key === activeKey) || tabs[0];
  const StepComponent = activeTabConfig?.component;

  return (
    <div className="form-tabs-container">
      <CardTabs
        tabs={tabsWithValidation}
        activeKey={activeKey}
        onSelect={setActiveKey}
      />
      <div className="p-3">
        {StepComponent && <StepComponent />}
      </div>
    </div>
  );
}
```

---

## 7. Lazy Data Loading & TanStack Query Best Practices

In tabbed designs, tabs should **never** trigger unnecessary API calls until clicked:

1. **Self-Contained Tab Components:**
   Each tab owns its data hook:
   ```jsx
   // RepaymentScheduleTab.jsx
   export default function RepaymentScheduleTab({ loanId }) {
     // This query ONLY executes when RepaymentScheduleTab mounts!
     const { data, isLoading } = useQuery({
       queryKey: ['loan-schedule', loanId],
       queryFn: () => loanApi.getSchedule(loanId),
       staleTime: 5 * 60 * 1000, // Cached for 5 minutes
     });

     if (isLoading) return <TabSkeleton />;
     return <ScheduleTable data={data} />;
   }
   ```
2. **Resulting Performance Gain:**
   - On initial page load: only Tab 1's query fires (1 request).
   - If the user never clicks Tab 2 or Tab 3: zero network requests wasted.
   - If the user clicks Tab 2, then Tab 1, then Tab 2 again: TanStack Query serves Tab 2 instantly from cache with zero refetch!

---

## 8. Summary of Architectural Advantages

| Metric | Legacy Imperative Tabs | New Declarative System (`<CardTabsView />`) |
| :--- | :--- | :--- |
| **Boilerplate per Page** | 50–70 lines of `useTabState`, `activeTab === '...' ?` ternaries | 10–15 lines of declarative descriptor configuration |
| **Network Efficiency** | 4–6 API requests fired eagerly on mount in `useEffect` | Strict lazy fetching: only active tab queries execute |
| **RBAC Security** | Manually filtering tab arrays; URL bypasses possible | Tab-level RBAC enforcement; URL tampering auto-redirects |
| **Error / Edge Case Handling**| Typos in `?tab=xyz` render blank white screens | Fallback validation guarantees valid tab rendering |
| **Form Wizard Integration** | Inactive tab errors invisible to user | Automatic red error badges + auto-jump to invalid tab |

---

## 9. Modal Tab Layout Standard & Gutter Cancellation Rules

In modal dialogs containing tab strips (such as [`CreateAttendanceSettingsModal`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/attendance/attendance-settings/modals/CreateAttendanceSettingsModal.jsx) and [`EditAttendanceSettingsModal`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/attendance/attendance-settings/modals/EditAttendanceSettingsModal.jsx)), excessive vertical whitespace (up to 56px) often appears between the tab bar and the top input fields.

### The Anatomy of the 56px Spacing Bug:
```
┌────────────────────────────────────────────────────────────────────────┐
│ <Tabs className="mb-3">                     --> +16px margin-bottom    │
├────────────────────────────────────────────────────────────────────────┤
│ .tab-content (from global _nav.scss)        --> +20px padding-top      │
├────────────────────────────────────────────────────────────────────────┤
│ <Row className="g-3 mt-1">                                             │
│   - Normal .row.g-3 negative margin         --> -16px margin-top       │
│   - mt-1 overrides negative margin to +4px  --> +20px net shift down!  │
├────────────────────────────────────────────────────────────────────────┤
│ TOTAL GAP TO FIRST FORM FIELD:              --> 56px (excessive!)      │
└────────────────────────────────────────────────────────────────────────┘
```

### The 3 Rules for Clean 8–12px Modal Tab Spacing:

1. **Reduce Tab Strip Bottom Margin:**
   Use `<Tabs className="mb-2">` (8px) instead of `mb-3` (16px).

2. **Preserve Bootstrap Gutter Cancellation (Never use `mt-*` on `<Row className="g-*">`):**
   Bootstrap `.row.g-3` relies on `margin-top: calc(-1 * var(--bs-gutter-y))` (-16px) to cleanly neutralize the `margin-top: 1rem` (+16px) assigned to its immediate child columns (`> *`).
   - ❌ **Forbidden:** `<Row className="g-3 mt-1">` (destroys negative margin cancellation).
   - ✅ **Correct:** `<Row className="g-3">` (allows natural gutter cancellation).

3. **Reset Scoped Tab-Content Padding:**
   Provide a scoped CSS rule to neutralize the global 20px padding on the modal tab pane:
   ```css
   .attendance-modal-tabs .tab-content,
   .modal-tab-content-compact .tab-content {
     padding: 0 !important;
     margin: 0 !important;
   }
   ```

### Result:
Eliminates all compounding margins, locking the distance between the tab strip and form fields to an intentional, pixel-perfect **8–12px**.

