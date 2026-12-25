# Legacy Hand-Crafted Filter Panels (`*Filters.jsx`)

> **File Pattern:** `src/app/(admin)/[category]/[module]/components/*Filters.jsx`  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`CrudFilterBar`](../../current/components/CrudFilterBar.md) + `filterKeys` in [`module.config.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/.refactor/01_DROPDOWN_AND_UTILS_SYSTEM.md)

---

## ⚠️ Architectural Deprecation Notice

In the legacy architecture, every module created its own custom `components/*Filters.jsx` file (e.g. `EmployeeResignationFilters.jsx`, `LoanManagementFilters.jsx`, `SalaryIncrementFilters.jsx`). Each file typically contained 300 to 500 lines of repetitive markup:
- Manually mapping `<Col md={3}><Form.Group><SearchableDropdown ... /></Form.Group></Col>` for every single dropdown.
- Manually syncing filter inputs with URL parameters.
- Manually managing active filter count badges and reset buttons.

---

## 🔄 Migration Path

### ❌ Before (Legacy Architecture - 400 lines of code in a custom file):
```jsx
// ❌ Legacy components/ResignationFilters.jsx
export default function ResignationFilters({ company, onCompanyChange, filters, onFilterChange }) {
  return (
    <FilterContainer>
      <Row>
        <Col md={3}>
          <SearchableDropdown label="Employee" value={filters.employee} onChange={...} />
        </Col>
        <Col md={3}>
          <SearchableDropdown label="Status" value={filters.status} onChange={...} />
        </Col>
        <Col md={3}>
          <SearchableDropdown label="Department" value={filters.department} onChange={...} />
        </Col>
      </Row>
    </FilterContainer>
  );
}
```

### 🌟 After (Current Architecture - Zero custom filter files needed):
1. **Declare filter keys in `module.config.js`:**
   ```javascript
   export const RESIGNATION_CONFIG = defineModuleConfig(FEATURE_KEYS.EMPLOYEE_RESIGNATION, {
     filterKeys: ['employee', 'status', 'department'],
   });
   ```

2. **Render `<CrudFilterBar>` on the page:**
   ```jsx
   const { filterProps } = useCrudList(RESIGNATION_CONFIG, resignationApi);

   <CrudFilterBar {...filterProps} canCreate={can.create} />
   ```
   * That's it! `CrudFilterBar` auto-renders the dropdowns, caches options, tracks active filter count, and binds the Reset button automatically.
