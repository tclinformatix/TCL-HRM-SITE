# 01. Dropdown & Backend Utils System Architecture (with TanStack Query)

## 1. Context: Backend Utils Protocol & Dynamic Endpoints

In this ERP, backend endpoints provide a `/utils/` route per module that accepts query parameters:

1. **Global Static Data:**
   * Contains non-company metadata (e.g. `status: { draft: "Draft", approved: "Approved" }`, `appraisal_types`, `companies`).
   * Queried via `?static=true`.
   * **With TanStack Query:** Cached globally with `staleTime: Infinity` (or 24 hours). Re-requested **zero times** during the entire user session.

2. **Company-Scoped Dynamic Lookups:**
   * Scoped to `company_id`.
   * Requested via boolean flags: `?employee=true`, `?location=true`, `?designation=true`.
   * **Paginated & Server-Searchable:** Because datasets can have thousands of records, frontend filtering is impossible. Server search (`?employee_search=term`) and pagination (`?employees_page=2`) are required.
   * **Optional Dependencies:** E.g., `department` options are filtered if `?location_id=X` is passed.

---

## 2. The Architectural Solution with TanStack Query

Instead of manual `useState`, `useEffect`, and custom cache stores, **TanStack Query v5** handles the caching, deduplication, and infinite scroll logic natively:

```mermaid
graph TD
    A[Global Dropdown Registry] -->|Configuration Schema| B[useDropdownSource Hook]
    B -->|useQuery / useInfiniteQuery| C[TanStack Query Cache]
    C <-->|Network & Deduplication| D[Backend /utils/ Endpoint]
    B -->|Props| E[<GlobalDropdown />]
    B -->|Props| F[<RHFDropdown />]
```

### 1. Global Dropdown Registry (`src/config/dropdownRegistry.js`)
Remains the **single source of truth** for field mappings, query param keys, and label/value formatting:

```javascript
export const DROPDOWN_REGISTRY = {
  // --- Static Lookups ---
  status: {
    isStatic: true,
    responseKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    queryParamKey: 'status',
  },
  company: {
    isStatic: true,
    responseKey: 'companies',
    valueKey: 'id',
    labelKey: 'name',
    label: 'Company',
    placeholder: 'Select Company...',
    queryParamKey: 'company_id',
  },

  // --- Dynamic Company Lookups ---
  employee: {
    apiKey: 'employee',
    responseKey: 'employees',
    queryParamKey: 'employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    requiresCompany: true,
    valueKey: 'employee_id',
    labelKey: (emp) => {
      const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean).join(' ') || emp.full_name || '';
      const id = emp.employee_id ? ` (${emp.employee_id})` : '';
      const desig = emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : '';
      return `${name}${id}${desig}`.trim();
    },
    label: 'Employee',
    placeholder: 'Select Employee...',
  },

  designation: {
    apiKey: 'designation',
    responseKey: 'designations',
    queryParamKey: 'final_designation',
    searchParam: 'designation_search',
    pageParam: 'designations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (d) => `${d.title || d.name}${d.designation_code ? ` (${d.designation_code})` : ''}`,
    label: 'Designation',
    placeholder: 'Select Designation...',
  },

  location: {
    apiKey: 'location',
    responseKey: 'locations',
    queryParamKey: 'location_id',
    searchParam: 'location_search',
    pageParam: 'locations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (l) => `${l.name}${l.location_code ? ` (${l.location_code})` : ''}`,
    label: 'Working Location',
    placeholder: 'Select Working Location...',
  },

  department: {
    apiKey: 'department',
    responseKey: 'departments',
    queryParamKey: 'department_id',
    searchParam: 'department_search',
    pageParam: 'departments_page',
    requiresCompany: true,
    optionalDependencies: {
      locationId: 'location_id', // Appends ?location_id=val if present
    },
    valueKey: 'id',
    labelKey: (d) => `${d.name}${d.location__name ? ` • ${d.location__name}` : ''}`,
    label: 'Department',
    placeholder: 'Select Department...',
  },
};
```

---

### 2. TanStack-Powered Dropdown Hook (`useDropdownSource`)

Because TanStack Query manages query keys and cache lifecycles:

1. **Static Data Caching:**
   ```javascript
   const { data: staticData } = useQuery({
     queryKey: ['utils', moduleKey, 'static'],
     queryFn: () => utilsApi({ static: 'true' }),
     staleTime: Infinity, // Never refetched within the user session
     enabled: Boolean(config.isStatic),
   });
   ```
2. **Server Search & Dependencies via Query Keys:**
   ```javascript
   const queryKey = [
     'utils',
     moduleKey,
     type,
     companyId,
     dependencies,
     debouncedSearchTerm
   ];
   ```
   * When `companyId` or `locationId` (dependencies) change, TanStack Query automatically triggers the refetch and caches the result for that combination.
   * Typing in the search box automatically debounces and fetches matching results without race conditions.

---

### 3. Declarative Component Usage (Zero Boilerplate)

Developers still interact with simple, clean components:

```jsx
// 1. Employee Dropdown (auto search, auto company-disabled)
<RHFDropdown
  name="employee"
  type="employee"
  utilsApi={salaryIncrementApi.getUtils}
  companyId={companyId}
  required
/>

// 2. Working Location (resets department on change)
<RHFDropdown
  name="final_working_location"
  type="location"
  utilsApi={salaryIncrementApi.getUtils}
  companyId={companyId}
  resetFieldsOnChange={['final_department']}
  required
/>

// 3. Department (automatically filtered by locationId!)
<RHFDropdown
  name="final_department"
  type="department"
  utilsApi={salaryIncrementApi.getUtils}
  companyId={companyId}
  dependencies={{ locationId: watchedLocation }}
  required
/>
```

---

## 3. Advantages of Combining the Registry with TanStack Query

1. **No Manual Cache Invalidation:** TanStack Query handles caching, deduplication, and memory garbage collection out of the box.
2. **Offline & Fast Browsing:** Dropdown options already visited load instantly from cache without loading spinners.
3. **Resilient to Endpoint Quirkiness:** The `utilsApi` function is just a caller passed into the hook; whether an endpoint is `/utils/` or `/custom-lookups/`, it works uniformly.

---

## 4. Self-Service "My" Modules & Identity Resolution (`useCurrentEmployee`)

In administrative modules, users select companies via a global company filter (`useCompanyFilter`). However, in **employee self-service ("My") portals** (e.g. *My Loans*, *My Advances*, *My Resignations*, *My Investment Requests*), the user is the authenticated employee applying on their own behalf.

### The Problem:
Relying on domain endpoints (such as `loan/employee/my-portfolio/`) to determine the user's company is brittle:
* An employee with zero prior records has an empty portfolio.
* Some backend serializers do not include `employee.company_id`.
* Every module would reinvent its own fragile resolution logic.

### The Solution: `useCurrentEmployee` Hook (`src/hooks/useCurrentEmployee.js`)
We query the canonical profile endpoint:
```http
GET /api/system_manager/common-properties/my-profile/
```
Wrapped with TanStack Query (`queryKey: ['my-profile']`, `staleTime: 10 * 60 * 1000`):

```javascript
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

export default function MyLoansPage() {
  // Canonical company ID and employee identity for self-service portals
  const { companyId, employeeId, fullName } = useCurrentEmployee();
  ...
}
```

### Overriding `requiresCompany` on Self-Service Modals:
When a dropdown in `dropdownRegistry.js` defines `requiresCompany: true` (e.g. `loan_type`), `<GlobalDropdown>` supports an explicit `requiresCompany={false}` override for self-service contexts where backend endpoints automatically scope to the authenticated user's organization:

```jsx
<GlobalDropdown
  type="loan_type"
  utilsApi={myLoanApi.getUtils}
  companyId={companyId}
  requiresCompany={false} // Prevents blocking dropdown fetch if companyId is resolving
  value={watchedLoanType}
  onChange={handleLoanTypeChange}
/>
```

