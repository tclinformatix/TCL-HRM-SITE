# `useModuleUtils` Hook Reference

The `useModuleUtils` hook provides a declarative option lookup caching system. It handles loading static lists (e.g., status maps) on mount, fetching dependent lists (e.g., warehouses, item categories) when dependencies change (like active company ID updates), and resolving autocomplete fetchers for comboboxes.

---

## 1. API Signature & Configuration

```javascript
import useModuleUtils from '@/hooks/useModuleUtils';

const {
  initLoading,          // True during first-load and auto-selection of company
  selectedCompany,      // Current company ID state (managed locally or synced)
  setSelectedCompany,  // State updater for the company context
  refetch,              // Manual fetch refresh trigger
  ...dropdownOptionLists // Dynamic option lists unpacked matching config keys
} = useModuleUtils(fetchUtilsFn, config, options);
```

### Parameters
* **`fetchUtilsFn`** `(Function)`: The utility API client function (e.g. `stockTransferApi.getUtils`).
* **`config`** `(Object)`: Declarative lookup mapping configuration.
* **`options`** `(Object, Optional)`:
  - `skipMount` `(boolean)`: Skips initial mount lookup fetching. Defaults to `false`.
  - `urlKey` `(string)`: The URL parameter read for the initial company. Defaults to `'company'`.
  - `errorMessage` `(string)`: Toast message displayed on API failure. Defaults to `'Failed to load options'`.

---

## 2. Configuration Schema (`config` object)

Each key maps to a state property returned by the hook. Configuration can be defined either as a static default value, or as a query specification object:

| Option Attribute | Type | Description |
| :--- | :--- | :--- |
| `default` | `any` | Initial value fallback (e.g., `[]`). |
| `key` | `string` | Payload key in the JSON response containing the options array. Defaults to the key name. |
| `deps` | `Array` | Parameter array passed to the endpoint when fetching. If empty or omitted, it loads once on mount. |
| `paginated` | `boolean` | When true, marks the selector as autocomplete-driven and returns a dynamic search handler. |

---

## 3. Usage Examples

### A. General Lookup Configuration
Used inside lists or creation page wrappers to retrieve dropdown options:

```jsx
const utilsConfig = {
  // Loaded once on initial page mount (deps is empty)
  companies: [],
  transfer_types: [],

  // Re-loaded automatically when companyId changes (deps includes companyId)
  warehouses: { default: [], deps: [companyId], key: 'warehouses' },
  items: { default: [], deps: [companyId], key: 'items' },
};

const {
  initLoading,
  companies,
  transfer_types,
  warehouses,
  items,
} = useModuleUtils(stockTransferApi.getUtils, utilsConfig, { companyId, setCompanyId });
```

### B. Dynamic Autocomplete Fetchers
If a field is marked as `paginated: true`, `useModuleUtils` automatically compiles and returns an async fetcher method matching the pattern `fetch[FieldName]`:

```javascript
const utilsConfig = {
  companies: [],
  // Marks manager option as dynamically queryable (autocomplete)
  managers: { default: [], deps: [companyId], paginated: true }
};

const {
  companies,
  fetchManagers // Dynamically generated fetcher method: (search, page) => Promise
} = useModuleUtils(employeeApi.getUtils, utilsConfig);

// Directly pass to dropdown:
<UniversalSearchableDropdown
  label="Project Manager"
  fetchOptions={fetchManagers}
  hasMore={hasMore}
/>
```

---

## 4. Key Behaviors

1. **Auto-Select First Company**: If `skipMount` is `false`, the hook inspects the API return list `companies`. If the URL doesn't specify an ID, the hook auto-selects the first company and triggers dependent lookups automatically.
2. **Batching Shared Dependencies**: Fields sharing the exact same dependencies (e.g. `warehouses` and `items` both depending on `[companyId]`) are grouped into a single network request to prevent duplicate API invocations.
