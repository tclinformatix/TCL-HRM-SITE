# Global Hooks Relationship & Orchestration Guide

This document explains how the Nexora ERP global custom hooks relate to one another, when to use each, and how to orchestrate them in different contexts (like list registry views vs. modal forms).

---

## 1. Collaboration Flow (How Hooks Work Together)

When building a standard registry page, the hooks form a pipeline from access control down to list querying and CRUD operations. 

```mermaid
flowchart TD
    A[Page Access Gating] --> B[Root Context Sourcing]
    B --> C[Option & Filter Synced State]
    C --> D[List Data Fetching]
    D --> E[Row Actions & Modal Triggers]

    subgraph Access & Guards
        A1["useModulePermissions()"]
    end

    subgraph Root Selection
        B1["useCompanyFilter()"]
    end

    subgraph Filters & Search URL Sync
        C1["useDependencyDropdowns()"]
        C2["useModuleFilters()"]
    end

    subgraph Network Fetching
        D1["useFetchList()"]
    end

    subgraph Modal & Action Controls
        E1["useRecordActions()"]
        E2["useModal()"]
    end

    A --> A1
    B --> B1
    C --> C1
    C --> C2
    D --> D1
    E --> E1
    E --> E2
```

---

## 2. Categorization: When to Use Which Hook?

| Category | Hook | Primary Responsibility | Best Used For |
| :--- | :--- | :--- | :--- |
| **Permissions** | [`useModulePermissions`](useModulePermissions.md) | Maps security privileges to camelCase boolean flags. | Gating buttons, tabs, grids, or views. |
| **Root Context**| [`useCompanyFilter`](useCompanyFilter.md) | Fetches and auto-selects the initial company context. | Setting the baseline scope of the current page. |
| **Filters** | [`useDependencyDropdowns`](useDependencyDropdowns.md) | Declaratively sets up dependent selectors with recursive cleanup and page filter states. | Standard filters or cascading selector form inputs. |
| | [`useModuleFilters`](useModuleFilters.md) | Syncs inputs and pagination with the URL string. | Legacy/flat search list configurations. |
| **Utilities** | [`useModuleUtils`](useModuleUtils.md) | Fetches and groups lazy option lists based on deps. | Sourcing simple static/dependent options lists. |
| **Data Fetching**| [`useFetchList`](useFetchList.md) | Fetches paginated records and exposes status states. | Syncing table lists with active page and filter states. |
| **Interactions** | [`useRecordActions`](useRecordActions.md) | Handles detail routing, deletes, and audit logs. | Table actions columns and mounting companion modals. |
| | [`useModal`](useModalView.md) | Controls simple open/close visibility boolean states. | Toggling Create, Edit, or Detail modal containers. |

---

## 3. Comparison & Design Deciders

### A. `useDependencyDropdowns` vs. `useModuleFilters` + `useModuleUtils`
* **Use `useDependencyDropdowns` (Recommended)**:
  - When you have dropdown options that depend on other selectors (e.g. `project` depends on `company`, `employee` depends on `project`).
  - When dropdown search lists are large and require **server-side searching** (`searchParam`) or **infinite-scroll pagination** (`pageParam`).
  - It combines filter state sync and option fetching into a single unified hook.
* **Use `useModuleFilters` + `useModuleUtils`**:
  - When the page filters are completely flat with no parent-child dependencies.
  - When lookups are small, static, or fetched all at once on page load without pagination needs.

### B. List Views vs. Modals (URL Sync vs. Local State)
* **On Registry Pages**: 
  - Sync selections to the address bar.
  - Set `syncUrl: true` (default) on `useDependencyDropdowns` or use `useModuleFilters`.
  - This allows copy-pasting the URL to another developer while keeping the exact same filters active.
* **In Modal Forms**: 
  - Prevent editing of the browser's address bar.
  - Set `syncUrl: false` on `useDependencyDropdowns` and bind the fields to local form states instead of URL parameters.

---

## 4. Architectural Boilerplates

### Orchestration A: List Registry Page
This demonstrates how page-level hooks feed their state values to the next hooks in the chain:

```jsx
// 1. Gating & RBAC
const { can } = useModulePermissions('loan-management');

// 2. Base company scope
const { companies, companyId, handleCompanyChange } = useCompanyFilter(api.getCompanies);

// 3. Sync filters to URL (companyId feeds into selectors configuration)
const { activeFilters, fields, pageNo, pageSize } = useDependencyDropdowns(api.getUtils, {
  company: { value: companyId, queryParamKey: 'company_id' },
  employee: { dependsOn: 'company', responseKey: 'employees', queryParamKey: 'employee_id' }
});

// 4. Data query (companyId, page, pageSize, and activeFilters feed into fetcher)
const { dataList, pagination, loading } = useFetchList(api.getList, {
  companyId,
  page: pageNo,
  pageSize,
  filters: activeFilters,
});

// 5. Grid Row operations (companyId and delete callbacks feed into actions)
const recordActions = useRecordActions({
  modelName: 'Loan',
  basePath: '/loan/loan-management',
  selectedCompany: companyId,
  deleteApiFn: api.delete,
  onDeleteSuccess: () => fetchLoans(),
});
```

### Orchestration B: Modal Form Dialog
This demonstrates how to structure modal operations internally. Notice that `syncUrl` is set to `false`, and `useModal` coordinates the mounting.

```jsx
const CreateLoanModal = ({ show, onHide, onSuccess, companyId }) => {
  const [formData, setFormData] = useState({ employee: '', amount: '' });

  // 1. Dependency options bound to local state overrides instead of URL parameters
  const { fields, handleFilterChange } = useDependencyDropdowns(api.getUtils, {
    company: { value: companyId, queryParamKey: 'company_id' },
    employee: { dependsOn: 'company', responseKey: 'employees', value: formData.employee }
  }, {
    syncUrl: false, // Don't sync modal inputs to URL
    autoFetch: show // Only fetch if modal is visible
  });

  const handleSubmit = async () => {
    await api.create({ company: companyId, employee: formData.employee, amount: formData.amount });
    onSuccess();
    onHide();
  };
  // ...
};
```
