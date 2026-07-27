# `useDependencyDropdowns` Hook Reference

The `useDependencyDropdowns` hook provides a declarative schema for orchestrating dependent (cascading) dropdown selectors. It handles async lookup fetching, server-side search querying, infinite scroll pagination, URL synchronization, and recursive dependent state cleanup (e.g., clearing the selected project when the company changes).

---

## 1. API Signature & Structure

```javascript
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const {
  options,            // Map of option arrays for each field key { [fieldKey]: Array }
  fetchers,           // Search & pagination handlers for each field
  loading,            // Boolean indicating in-flight fetches
  appliedFilters,     // Active badges to display: [{ key, value, label }]
  fields,             // Compiled configurations consumable by UniversalSearchableDropdown
  handleFilterChange, // Change handler that cleans dependents recursively
  handleClearFilters, // Resets all values except root company
  searchText,         // Text-search state
  setSearchText,      // Text-search state setter
  pageNo,             // Active page number
  pageSize,           // Active page size
  activeFilters,      // Key-value query parameters map
  activeFilterCount,  // Count of active filters (excluding root company)
  patchUrl,           // URL param syncing utility
} = useDependencyDropdowns(apiUtilsFn, config, options);
```

### Parameters
* **`apiUtilsFn`** `(Function)`: API endpoint wrapper function, typically returning lookup dictionaries (e.g. `loanApi.getUtils`). Called with `{ static: 'true', key1: 'value1', ... }`.
* **`config`** `(Object)`: Declarative dependency layout mapping.
* **`options`** `(Object, Optional)`:
  - `defaultPageSize` `(number)`: Default list pagination size. Defaults to `10`.
  - `syncUrl` `(boolean)`: Synchronizes selectors with browser query parameters. Defaults to `true`.

---

## 2. Configuration Schema for Fields

Each key in the `config` object represents a form field or selector. The structure supports the following options:

| Key | Type | Description |
| :--- | :--- | :--- |
| `dependsOn` | `string` | The parent field key this lookup depends on. Trigger-loaded when parent updates. |
| `optionalDependsOn`| `string \| Array` | Parent fields that, if set, are appended to the API query payload. |
| `apiKey` | `string` | API query parameter key requested by the utility endpoint to fetch this option. |
| `queryParamKey` | `string` | Query parameter key representing this field's selected value in the URL or payload. |
| `responseKey` | `string` | The key in the JSON response payload enclosing this option array. |
| `searchParam` | `string` | Optional query parameter key for remote text searches (enables auto-complete). |
| `pageParam` | `string` | Optional query parameter key for page indexes (enables infinite scroll). |
| `label` | `string` | Text label of the input. |
| `valueKey` | `string \| Function`| Object attribute containing the unique value (default: `'value'` / `'id'`). |
| `labelKey` | `string \| Function`| Object attribute or callback formatting the label. |
| `staticOptions` | `Array` | Static list of options `{ value, label }` bypassing API triggers. |
| `value` | `any` | Local state override value (used in modals). |

---

## 3. Variations & Usage Patterns

### Variation A: URL-Synced Filter Panels
Used on primary list registry pages to bind filter selections bidirectionally with the browser address bar.

```jsx
// 1. Define fields schema
const dropdownFields = useMemo(() => ({
    employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        searchParam: 'employee_search',
        pageParam: 'employees_page',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) => `${emp.employee_first_name} (${emp.employee_id})`,
    },
    loan_type: {
        dependsOn: 'company',
        apiKey: 'loan_type',
        queryParamKey: 'loan_type_id',
        responseKey: 'loan_types',
        label: 'Loan Type',
        valueKey: 'id',
        labelKey: 'loan_name',
    }
}), []);

// 2. Instantiate hook
const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    activeFilters,
} = useDependencyDropdowns(loanApi.getUtils, {
    company: { value: companyId, queryParamKey: 'company_id' },
    employee: dropdownFields.employee,
    loan_type: dropdownFields.loan_type,
});

// 3. Render fields dynamically inside the filters component
{fields.map((field) => (
    <Col key={field.queryParamKey}>
        <UniversalSearchableDropdown
            label={field.label}
            options={field.options}
            fetchOptions={field.fetchOptions}
            value={field.value}
            onChange={(e, payload) => handleFilterChange(field.queryParamKey, e.target.value, payload)}
            placeholder={`All ${field.label}`}
            hasMore={field.hasMore}
            nextUrl={field.nextUrl}
        />
    </Col>
))}
```

### Variation B: Local Modal / Form Mode (No URL Synchronization)
Used inside modal dialogs or standard creation forms. We bind fields directly to local state and prevent URL updates.

> [!WARNING]
> **Correct Property Name**: Use `syncUrl: false` in the options block to disable URL parameters synchronization.
> Legacy codebase files sometimes contain a typo: `syncToUrl: false`. Make sure to avoid `syncToUrl` and always use `syncUrl: false`.

```jsx
const CreateLoanModal = ({ show, onSubmit }) => {
  const [formData, setFormData] = useState({ company: '', employee: '', remarks: '' });

  const { fields, handleFilterChange } = useDependencyDropdowns(
    loanApi.getUtils,
    {
      company: {
        value: formData.company,
        queryParamKey: 'company_id',
      },
      employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        value: formData.employee, // Bind local value override
        label: 'Employee',
      }
    },
    {
      syncUrl: false, // Prevents pollution of url queries during form edits
      autoFetch: show, // Only fetch when modal opens
    }
  );

  const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

  const onValueChange = (key, val) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'company') next.employee = ''; // Reset dependent manually in parent state if needed
      return next;
    });
  };

  return (
    <Modal show={show}>
      <Form>
        {employeeField && (
          <UniversalSearchableDropdown
            label={employeeField.label}
            options={employeeField.options}
            fetchOptions={employeeField.fetchOptions}
            value={formData.employee}
            onChange={(e) => onValueChange('employee', e.target.value)}
            hasMore={employeeField.hasMore}
          />
        )}
      </Form>
    </Modal>
  );
};
```

---

## 4. How the Recursive Dependent Cleansing Works
When you invoke `handleFilterChange(parentKey, parentValue)`:
1. The hook resolves the value of the target key.
2. It looks up the dependency tree defined in the configuration.
3. If a field's `dependsOn` matches `parentKey`, the hook automatically clears that child's active selection (both in URL search-params and local option hooks).
4. This traversal cascades recursively downward (e.g., changing `company` clears `department`, which in turn clears `employee`).
5. Options of child dropdowns are cleared and set to `[]` until new valid parent parameters are supplied.
