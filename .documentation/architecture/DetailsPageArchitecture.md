# Standardized Details Page Architecture

This document establishes the official project-wide standard for structuring Details, CRUD, Overview, and Workflow-driven pages across all modules in the application.

> [!NOTE]
> For standardizing list views, search panels, and paginated data grids, refer to the [List Page Architecture](ListPageArchitecture.md) guide.

---

## 🏗️ Core Architecture Blueprint

```mermaid
graph TD
    Page[Page Component] --> Header[DetailsPageHeader]
    Page --> Content[DetailsCard]
    
    Header --> Nav[BackButton & History Context]
    Header --> Actions[Actions Dropdown / DetailsActionsRenderer]
    
    Content --> ViewMode[DetailsField]
    Content --> EditMode[DetailsFormField]
```

### 1. Permissions Integration (`useModulePermissions`)

To enforce consistent permission structures across all details views, every details page must initialize permissions using the unified `useModulePermissions` hook. This ensures permission actions map directly to camelCase boolean flags.

```javascript
import useModulePermissions from '@/hooks/useModulePermissions'

const { loading: permissionsLoading, can } = useModulePermissions('feature-name', [
  'view',
  'create',
  'update',
  'delete',
  'audit-view',
])
```

The resulting `can` object must be passed directly into standard components:
- Pass `can={can}` to `<DetailsPageHeader />` to automatically handle edit, delete, workflow states, and audit history button visibility.

---

### 2. Header & Navigation (`DetailsPageHeader`)

The `DetailsPageHeader` component handles page metadata, history-aware back navigation, status badges, edit-mode toggle (inline or modal), action dropdowns, workflow triggers, signatory approvals, and audit history.

#### Proptypes & Signature:
```javascript
import DetailsPageHeader from '@/components/details/DetailsPageHeader'

<DetailsPageHeader
  record={details}                     // The detail record object (contains name, status, code, etc.)
  can={can}                           // The permission context object (read, update, delete, etc.)
  api={companyApi}                    // The API module wrapper (auto-resolves delete/getHistory/workflow)
  modelName="Company"                 // Singular model name (for toasts, confirmation messages)
  fallbackUrl="/business-company/company" // Optional: Fallback URL if history is empty (auto-resolved if omitted)
  setIsEditing={editModal.show}       // Setter to open edit modal (or toggle inline edit mode)
  onDeleteSuccess={handleDelete}      // Delete callback after API deletion resolves
  historyFetchData={() => api.getHistory(id)} // History fetcher for audit modal
  asDropdown={true}                   // Consolidates actions into a clean 'Actions' dropdown (default: true)
  standaloneActions={null}            // High-priority actions rendered outside the dropdown
  extraActions={customButtons}        // Page-specific actions (consolidated into Actions dropdown)
  postActions={null}                  // Actions rendered between primary buttons and Actions dropdown
/>
```

#### 🧭 Smart Back Navigation & History Stack:
- **Do NOT hardcode `onBack={() => router.push('/...')}`**:
  Hardcoding `onBack` breaks browser history and prevents users from returning to their origin page (e.g. returning to *Company Group Details* when drilling into an *Affiliated Company*).
- **History-Aware Navigation**:
  `DetailsPageHeader` integrates directly with `NavigationHistoryContext` and `<BackButton />`. When a user navigates to the details page from anywhere (tables, search, related entity pages, dashboards), clicking **← Back** returns them directly to their previous origin page.
- **Automatic `fallbackUrl` Resolution**:
  If `fallbackUrl` is not provided, `DetailsPageHeader` automatically resolves the parent route from the current URL path (e.g. `/business-company/company/3` automatically resolves fallback to `/business-company/company` instead of root `/`).
- **Hiding Back Button**:
  Pass `onBack={false}` to explicitly hide the back button if not required.

#### API & Action Auto-Resolution:
When `record`, `can`, and `api` are provided to `DetailsPageHeader`, it delegates core button logic to `DetailsActionsRenderer`:
- **Workflow / Submit & Reverse**: If `onWorkflowSuccess` callback is passed (or `enableWorkflow` is set to `true`), the system automatically resolves permissions and record status to render **Submit**, **Resubmit**, or **Reverse** buttons.
- **Signatory Approvals**: If `signatory_details` or `signatoryTaskId` are provided, approval actions are automatically mounted inside the Actions menu.
- **Edit/Update**: Automatically resolves permission checks via `can.update` (or custom overrides) and maps saving inline or via modal.
- **Delete**: Automatically locates and resolves standard CRUD methods like `api.delete` or model-specific variants, executing with a standard prompt modal and triggering `onDeleteSuccess` when completed.
- **Audit History**: Automatically resolves log fetching methods like `api.getHistory`, mounting and rendering the status history modal dynamically.

---

## 🚦 Business Logic & Button Gating (`DetailsActionsRenderer`)

The `DetailsActionsRenderer` serves as the centralized orchestrator for action permissions and visibility. It enforces the following rules for Edit/Delete buttons:

1. **Explicit Disable Overrides**: If `canUpdate` or `canDelete` props are explicitly passed as `false` from a parent page, those actions are unconditionally hidden.
2. **Status Gating (Draft Only)**: If the record has a status field (checking standard fields like `status`, `comparison_status`, and `requisition_status` automatically):
   - The **Edit** and **Delete** buttons are conditionally rendered **only** when the status is `'DRAFT'` (case-insensitive).
   - Once a document is submitted, approved, or cancelled, edit/delete actions are hidden automatically.
3. **Master Data Handling**: If no status field exists (such as on master data detail pages like Company, Warehouse, Unit of Measurement, or Bin Location), the Edit/Delete actions default to showing, gated only by standard user permissions (`can.update`/`can.delete`).
4. **Dropdown Consolidation (`asDropdown`)**: By default, secondary actions, audit history, and custom `extraActions` are consolidated into a clean, unified `Actions` dropdown to maintain clean, responsive headers on all screen sizes.

---

## 🎨 Layout Specs (`DetailsCard`, `DetailsField`, `DetailsFormField`)

These three layout components structure all specification/details layouts cleanly:

### 1. `DetailsCard`
Serves as the structural wrapper card that automatically alternates between grid-based reading mode (children) and editing form mode (`editContent`).

### 2. `DetailsField` (View Mode)
Defines a read-only metadata field.

### 3. `DetailsFormField` (Edit Mode)
Defines an input field in the editing form, grouping grid layout, labels, and required indicators automatically. Any responsive column sizing props (`xl`, `lg`, `md`, `sm`, `xs`) passed to it are safely directed to the wrapper `<Col>` element, preventing parameter leakage into the inputs.

```javascript
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

<DetailsCard title="Company Specifications" isEditing={isEditing} editContent={
  <Form onSubmit={handleSubmitEdit}>
    <Row className="g-3">
      {/* Standard Form Control */}
      <DetailsFormField
        label="Company Name"
        required
        type="text"
        value={formData.name}
        onChange={(e) => handleFormChange('name', e.target.value)}
      />

      {/* Custom Nested Wrapper Form Control */}
      <DetailsFormField label="Company Group">
        <UniversalSearchableDropdown
          options={groupOptions}
          value={formData.company_group}
          onChange={(e) => handleFormChange('company_group', e.target.value)}
          placeholder="Select company group (optional)..."
          showIcon={false}
        />
      </DetailsFormField>
    </Row>
  </Form>
}>
  {/* View Mode Fields */}
  <DetailsField label="Short Name" value={details?.short_name} fontMonospace />
  <DetailsField label="Company Name" value={details?.name} />
</DetailsCard>
```

---

## 🧩 Modular Details Sub-Cards & Domain Components

When a details page includes complex sub-sections (e.g., breakdown cards, assigned entity tables, formula calculators):
1. **Never Inline Heavy JSX in `[id]/page.jsx`**:
   - Inlining 150–300 lines of sub-cards, modals, or tables makes the page controller unreadable, hard to test, and prone to merge conflicts.
2. **Dedicated Component per Logical Card**:
   - Create focused components inside the module's `components/` directory (e.g., `SalaryStructureComponentsCard.jsx`, `SalaryStructureAssignedEmployeesCard.jsx`).
   - Each sub-card should encapsulate its own layout, badges, collapse animations, and empty states, while accepting data, callbacks, and permission flags (`can`) as props.
3. **Declarative Page Assembly**:
   - The root `[id]/page.jsx` should read like a clean, high-level manifest:
   ```jsx
   <Row className="g-3">
     <Col xl={12}><DetailsGrid sections={sections} /></Col>
     <SalaryStructureComponentsCard
       allowances={resolvedAllowances}
       deductions={resolvedDeductions}
       canUpdate={can.update}
       onAddAllowances={manageAllowancesModal.show}
       onAddDeductions={manageDeductionsModal.show}
       onRemoveAllowance={promptRemoveAllowance}
       onRemoveDeduction={promptRemoveDeduction}
     />
     <SalaryStructureAssignedEmployeesCard
       employees={effectiveEmployeesList}
       columns={employeeTableColumns}
       loading={employeesLoading}
       pagination={empPagination}
       can={can}
       onSearchChange={handleSearchChange}
       onAssignEmployees={assignModal.show}
       onRemoveSelected={handleRemoveSelected}
     />
   </Row>
   ```

---

## 🖼️ Brand & Visual Assets Standards

When designing logo and visual asset upload/preview components:

1. **Modal Form Uploads (`BrandAssetUploadGrid` / `CompanyBrandAssetGrid`)**:
   - Assets must be arranged in a **single-row horizontal tile grid** (`Col xs={6} sm={3}` or `row-cols-md-5`) rather than heavy multi-row boxed cards.
   - Title and dimensions (`1080×1080`) must be vertically stacked above the upload box to prevent text truncation/collisions.
   - Preview boxes must use theme-native backgrounds (`var(--bs-tertiary-bg)`) with a subtle dot-pattern transparency texture (`radial-gradient`) so both light and dark transparent PNG/SVGs remain clearly visible.
   - Replace actions must use smooth dark hover overlays (`rgba(0, 0, 0, 0.7)`) with `#ffffff` text/icons, avoiding permanent obstructive bottom bars.
2. **Details Page Previews (`LogoAssetCard`)**:
   - Preview containers must use `var(--bs-tertiary-bg)` and `var(--bs-border-color)`. Never hardcode `#ffffff` backgrounds or `#f8fafc` patterns that produce harsh white boxes in dark mode.

---

## 💎 Design System & UX Standards

1. **Alignment**: Keep text metadata left-aligned, status badges at the right, numeric amounts/metrics right-aligned.
2. **Empty States**: If a field has no value, fallback to `—` automatically (handled by `DetailsField` defaults).
3. **Save Confirmations**: Ensure details update actions are double-gated with confirmation alerts/modals (handled inside `DetailsPageHeader` defaults).
4. **AppButton with Icons & Loading**: Always use `<AppButton>` (never default HTML/Bootstrap buttons) and pass icons via the `icon` string prop (e.g. `icon="solar:check-circle-broken"`) and loading status via `loading={submitting}` to guarantee uniform spacing, vertical text alignment, and automatic disabled spinner states.


