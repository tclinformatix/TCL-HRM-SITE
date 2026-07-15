# Nexora ERP - Global Components Developer Guide

This document provides documentation and usage patterns for the primary global components in the Nexora ERP. Developers must use these global components to ensure design uniformity, built-in access controls, high-density aesthetics, and optimal page performance.

---

## 1. `SmartTableSection` (Unified Table & Pagination Wrapper)

The `SmartTableSection` (located in `src/components/table/SmartTableSection.jsx`) is the standard container for rendering list registries, grids, and tables. It wraps the internal stateless table rendering (`TableView.jsx`) and integrates pagination controls, debounced search, collapsible options, and row action mappings automatically.

### Key Features
* **Built-in Debounced Search**: Automatically hides/shows the search box based on company selection, and supports custom debouncing.
* **Unified Pagination Bar**: Automatically renders items-per-page dropdowns and page navigation buttons.
* **Row Actions Mapping**: Adapts standard action triggers (`edit`, `delete`, `view`, `history`, `submit`, `resolve`, etc.) to soft-styled buttons with built-in permission validation.
* **Title Badging & Icons**: Standardizes placement for count indicators, state badges, and header button actions.
* **Collapsible Layout**: Supports collapsing the table panel to save screen space on complex views.

### Component Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `data` | `Array<Object>` | `[]` | The array of records to render as rows. |
| `columns` | `Array<Object>` | `[]` | List of column structure declarations. |
| `actions` | `Array<Object>` | `[]` | The list of action button definitions rendered at the end of each row. |
| `tableLoading` | `boolean` | `false` | When true, renders a loading spinner instead of table body content. |
| `pagination` | `Object` | `{ currentPage: 1, totalPage: 1, totalRecords: 0 }` | Pagination status object returned by the API list fetcher. |
| `company` | `string` | `""` | The active selected company ID. If falsy, displays a helpful instruction prompt. |
| `onRowClick` | `Function` | `() => {}` | Callback fired when a table row is clicked: `(record, event) => void`. |
| `showSerial` | `boolean` | `true` | When true, prepends a sequence numbers column (`#`) at index 0. |
| `emptyText` | `string` | `"No records found."` | Text shown when data is empty and company is selected. |
| `selectCompanyText`| `string` | `"Select a company to load records."` | Prompt shown before a company context is active. |
| `can` | `Object` | `null` | The permissions object returned by `useModulePermissions` for gating buttons. |
| `headerActions` | `ReactNode` | `null` | Custom actions (like Export/Print) rendered in the top header card bar. |
| `collapsible` | `boolean` | `false` | When true, the table body can be expanded/collapsed. |

### Configuration of Row Actions
Within your `use*TableConfig.js` hook, you define the row-level action objects. Each action supports conditional visibility, disabled states, and per-row loaders:

* **`visible`**: `(record) => boolean` | Global or row-level permission/condition to render.
* **`visibleWhen`**: `(record) => boolean` | Row-level evaluation to render for that specific row.
* **`disabled`**: `boolean | ((record) => boolean)` | Disables row action button.
* **`loading`**: `boolean | ((record) => boolean)` | Renders a loading spinner on the action button.

```javascript
// Example Action configuration
const actions = [
  {
    key: 'view', // standard key: automatically resolves icon, label, and variant
    onClick: onView,
  },
  {
    key: 'submit',
    visibleWhen: (record) => record.status === 'draft', // row level check
    onClick: onSubmit,
  },
  {
    key: 'delete',
    visible: () => can.delete, // permission check
    disabled: (record) => record.is_locked, // disabled check
    onClick: onDelete,
  }
];
```

---

## 2. `UniversalSearchableDropdown` (Searchable Select & Autocomplete)

The `UniversalSearchableDropdown` (located in `src/components/form/UniversalSearchableDropdown.jsx`) is the standard component for selecting option lookups. It supports local data lists, dynamic server-side autocomplete searching, and scroll-to-load pagination.

### Key Features
* **Dynamic Autocomplete**: Lazy loads search suggestions as the user types (receives search keyword and page indexes).
* **Scroll Pagination ("Load More")**: Automatically handles appending paginated result chunks when scroll limits are reached.
* **Bracket Formatting**: Allows complex label definitions like `"{employee_full_name} ({employee_id})"` directly in the props.
* **Mount Caching Integration**: Integrates with cascading schemas to copy static/pre-loaded options on click, preventing duplicate API fetches.

### Component Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label` | `string` | `""` | Text label displayed above the selector. |
| `options` | `Array<Object>` | `[]` | Static/preloaded items array. Format: `{ value, label }` or raw model objects. |
| `value` | `any` | `""` | The active selected option value. |
| `onChange` | `Function` | `required` | Event trigger when selection updates: `(e) => void`. |
| `fetchOptions` | `Function` | `null` | Async callback to trigger server searching: `(search, page) => Promise<{results, next}>`. |
| `valueKey` | `string` | `"value"` | The object field mapped as selection values. |
| `labelKey` | `string \| Function` | `"label"` | The object field mapped as labels, bracket layout string, or mapping callback. |
| `hasMore` | `boolean` | `false` | Informs the dropdown if additional paginated items exist on the server. |
| `disabled` | `boolean` | `false` | Disables selector interaction. |
| `isClearable` | `boolean` | `true` | Allows clearing selection. |

```jsx
// Autocomplete select for project manager
<UniversalSearchableDropdown
  label="Manager"
  value={managerId}
  onChange={(e) => setManagerId(e.target.value)}
  fetchOptions={fetchManagers}
  valueKey="employee_id"
  labelKey="{employee_full_name} ({employee_id})" // Formatting helper
  placeholder="Select manager..."
  showIcon={false}
  hasMore={hasMoreManagers}
/>
```

---

## 3. `AppButton` (Standardized Action Button)

The `AppButton` (located in `src/components/ui/AppButton.jsx`) replaces legacy Bootstrap buttons. It guarantees a standard height of `32px` for data density and natively handles centering, loading indicators, and icon spacing.

### Key Features
* **Standardized Heights**: Restricts sizes to match system input fields (height: `32px` by default).
* **Automatic Loader Spinnings**: Passing `loading={true}` automatically disables the button and renders a spinner replacing the icon.
* **Simplified Icon Injections**: Pass the `solar` collection name as an `icon` prop, which renders standard icons automatically.

```jsx
import AppButton from '@/components/ui/AppButton'

// Submit Action button with automatic loading spinner
<AppButton
  variant="soft-success"
  icon="solar:diskette-broken"
  loading={isSaving}
>
  Save Changes
</AppButton>
```

---

## 4. `FilterContainer` & `FilterActionButtons` (Unified Filter Panels)

Filter sections must use the pair of `FilterContainer` (outer shell) and `FilterActionButtons` (bottom control buttons) to preserve high density and responsiveness.

### Key Features
* **Sticky Header Alignment**: Automatically pins the filter panel right below the navigation bar (`top: 90px`).
* **Scrolling Collapser & Badging**: Automatically collapses the panel when scrolling, displaying active selections as removable inline badges.
* **Standard Actions Layout**: Standardizes button locations, soft-colors, and icons for Resets, Audits, and document Creation.

```jsx
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

<FilterContainer
  activeFilterCount={activeCount}
  appliedFilters={badges}
  onRemoveFilter={handleRemove}
>
  <Row className="align-items-end g-2">
    <Col xs={12} md={3}>
      {/* Dropdown 1 */}
    </Col>
    <Col xs={12} md={3}>
      {/* Dropdown 2 */}
    </Col>
  </Row>

  <Row className="mt-2">
    <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
      <FilterActionButtons
        showReset={true}
        onReset={handleReset}
        showCreate={can.create}
        onCreate={handleCreate}
      />
    </Col>
  </Row>
</FilterContainer>
```
