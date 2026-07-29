# `useCompanyFilter` Hook Reference

The `useCompanyFilter` hook encapsulates a standard and repeated pattern across Nexora ERP pages: fetching the list of authorized companies, auto-selecting the first available company by default, and synchronizing the selection state bidirectionally with URL parameters.

---

## 1. API Signature

```javascript
import useCompanyFilter from '@/hooks/useCompanyFilter';

const {
  companies,           // Array of company objects fetched from API
  companyId,           // Active selected company ID (defaults to first company or URL value)
  selectedCompany,     // The full active company object (or null)
  loading,             // Loading status while fetching companies list
  handleCompanyChange, // State updater + URL parameters synchronization method
} = useCompanyFilter(fetchFn, options);
```

### Parameters
* **`fetchFn`** `(Async Function)`: The API caller function retrieving the company list. Must return a promise resolving to an array of company items (e.g. `() => api.getUtils().then(r => r.companies)`).
* **`options`** `(Object, Optional)`:
  - `urlKey` `(string)`: The query string parameter name stored in the address bar. Defaults to `'company'`.
  - `onCompanySelected` `(Function)`: Lifecycle callback executed when a company is loaded or changed: `(companyId, companyObj) => void`.
  - `onError` `(Function)`: Callback triggered upon fetch failures.

---

## 2. Standard Usage Pattern

```jsx
import useCompanyFilter from '@/hooks/useCompanyFilter';
import { loanApi } from './utils/loanApi';

const LoanManagementPage = () => {
  // Setup company context and synchronize with '?company_id=' in URL query string
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(
    () => loanApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
    { urlKey: 'company_id' }
  );

  return (
    <div>
      <CompanyFilter
        options={companies}
        value={company}
        onChange={(e) => handleCompanyChange(e.target.value)}
        valueKey="id"
        labelKey="name"
        disabled={initLoading}
      />
    </div>
  );
};
```

---

## 3. Best Practices & Behaviors

* **URL Sync and Navigation Cleanup**: When a user selects a different company via `handleCompanyChange(id)`, the hook updates the URL parameter, resets the page count (sets `page=1`), and drops other module-specific filters (e.g. `employee_id`) to avoid cross-company state leaks.
* **Auto-Fallback to First Record**: If no company key is active in the URL query string when the page mounts, `useCompanyFilter` automatically identifies the first item returned by `fetchFn`, selects it, and redirects the URL query parameters to reflect the choice.
* **Caching Response**: To prevent duplicate network requests, ensure `fetchFn` references a memoized api configuration or leverages static utility contexts where appropriate.
