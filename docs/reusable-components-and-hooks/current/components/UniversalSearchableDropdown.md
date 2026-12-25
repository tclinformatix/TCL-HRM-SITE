# `UniversalSearchableDropdown`

> **File Path:** [`src/components/form/UniversalSearchableDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/UniversalSearchableDropdown.jsx)  
> **Type:** React UI / Input Component  
> **Role:** Enterprise Searchable Select with Async Autocomplete and Infinite Scroll

---

## 📌 Overview

`UniversalSearchableDropdown` is the standard custom select component in Nexora ERP.

### Key Features:
1. **Dynamic Server Autocomplete (`serverSearch`)**: Searches records over HTTP as the user types (with debouncing), perfect for large databases of thousands of employees or items.
2. **Infinite Scroll Pagination (`hasMore`, `onLoadMore`)**: Loads additional pages of options when the dropdown menu is scrolled to the bottom.
3. **Portal Rendering (`renderInPortal`)**: Renders the dropdown menu in a React Portal so table row overflow and modal boundaries never clip or hide the dropdown menu.
4. **Custom Label Formatting**: Supports label template strings like `"{employee_full_name} ({employee_id})"`.

---

## 📥 Import

```javascript
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `options` | `Array<object>` | `[]` | No | Options list `[{ value, label }, ...]`. |
| `value` | `string\|number`| `null` | **Yes** | Selected option value. |
| `onChange` | `Function` | — | **Yes** | Selection callback: `(e) => void`. |
| `placeholder` | `string` | `'Select...'` | No | Placeholder prompt text. |
| `label` | `string` | `null` | No | Optional floating or top label. |
| `searchable` | `boolean` | `true` | No | Show search filter box inside menu. |
| `serverSearch` | `boolean` | `false` | No | Enable server-side async search. |
| `onSearchChange`| `Function` | `null` | No | Callback when user types in search box. |
| `hasMore` | `boolean` | `false` | No | Indicates more options available for infinite scroll. |
| `onLoadMore` | `Function` | `null` | No | Callback fired on scroll to bottom. |
| `isClearable` | `boolean` | `true` | No | Show clear (x) button. |
| `disabled` | `boolean` | `false` | No | Disables selector. |

---

## 💡 Real-World Usage Example

```jsx
<UniversalSearchableDropdown
  label="Select Employee"
  options={employeeOptions}
  value={selectedEmployeeId}
  onChange={(e) => setSelectedEmployeeId(e.target.value)}
  placeholder="Search by name or ID..."
  serverSearch
  onSearchChange={(query) => handleEmployeeSearch(query)}
  hasMore={hasMoreEmployees}
  onLoadMore={loadMoreEmployees}
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFDropdown`](RHFDropdown.md)
- [`useDependencyDropdowns`](../hooks/useDependencyDropdowns.md)
- [`UniversalMultiSelectDropdown`](UniversalMultiSelectDropdown.md)
