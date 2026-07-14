# Standardized Details Page Architecture

This document establishes the official project-wide standard for structuring Details, CRUD, and Workflow-driven pages across all inventory and procurement modules.

> [!NOTE]
> For standardizing list views, search panels, and paginated data grids, refer to the [List Page Architecture](ListPageArchitecture.md) guide.

---

## 🏗️ Core Architecture Blueprint

```mermaid
graph TD
    Page[Page Component] --> Header[DetailsPageHeader]
    Page --> Content[DetailsCard]
    
    Header --> Renderer[DetailsActionsRenderer]
    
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
The `DetailsPageHeader` component handles standard page metadata, back navigation, status badges, edit-mode toggle, custom actions, and delegates standard buttons rendering to `DetailsActionsRenderer` automatically.

#### Proptypes & Signature:
```javascript
import DetailsPageHeader from '@/components/details/DetailsPageHeader'

<DetailsPageHeader
  record={details}              // The detail record object (contains name, status, code, etc.)
  can={can}                    // The permission context object (read, update, delete, etc.)
  api={itemCategoryApi}        // The API module wrapper (auto-resolves delete/getHistory/workflow)
  modelName="Item Category"    // Singular model name (for toasts, confirmation messages)
  onBack={handleBack}          // Back navigation handler
  isEditing={isEditing}        // Boolean indicating edit mode
  setIsEditing={setIsEditing}  // Setter to toggle edit mode
  submitting={submitting}      // Boolean indicating saving/update loading state
  onSubmitEdit={handleSubmit}  // Save/Submit changes edit handler
  onCancelEdit={handleCancel}  // Cancel edit handler
  onDeleteSuccess={onDelete}   // Delete callback after API deletion resolves
  extraActions={customButtons} // Page-specific actions (rendered first, leftmost in layout)
/>
```

#### API & Permission Auto-Resolution:
When `record`, `can`, and `api` are provided to `DetailsPageHeader`, it delegates the core button logic to `DetailsActionsRenderer`:
- **Workflow / Submit & Reverse**: If `onWorkflowSuccess` callback is passed (or `enableWorkflow` is set to `true`), the system automatically resolves permissions and record status to render **Submit**, **Resubmit**, or **Reverse** buttons.
- **Edit/Update**: Automatically resolves permission checks via `can.update` (or custom overrides) and maps saving inline.
- **Delete**: Automatically locates and resolves standard CRUD methods like `api.delete` or model-specific variants (`api.deleteCategory`, etc.), executing with a standard prompt modal and triggering `onDeleteSuccess` when completed.
- **History**: Automatically resolves log fetching methods like `api.getHistory` or `api.getHistoryList`, mounting and rendering the status history modal dynamically.

---

## 🚦 Business Logic & Button Gating (`DetailsActionsRenderer`)

The `DetailsActionsRenderer` serves as the centralized orchestrator for action permissions and visibility. It enforces the following rules for Edit/Delete buttons:

1. **Explicit Disable Overrides**: If `canUpdate` or `canDelete` props are explicitly passed as `false` from a parent page, those actions are unconditionally hidden.
2. **Status Gating (Draft Only)**: If the record has a status field (checking standard fields like `status`, `comparison_status`, and `requisition_status` automatically):
   - The **Edit** and **Delete** buttons are conditionally rendered **only** when the status is `'DRAFT'` (case-insensitive).
   - Once a document is submitted, approved, or cancelled, edit/delete actions are hidden automatically.
3. **Master Data Handling**: If no status field exists (such as on master data detail pages like Warehouse, Unit of Measurement, or Bin Location), the Edit/Delete actions default to showing, gated only by the standard user permissions (`can.update`/`can.delete`).
4. **Button Ordering**: Page-specific actions passed via `extraActions` render first (leftmost in the action panel layout), followed by standard system actions (Delete, History) on the right.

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

<DetailsCard title="Category Specifications" isEditing={isEditing} editContent={
  <Form onSubmit={handleSubmitEdit}>
    <Row className="g-3">
      {/* Standard Form Control */}
      <DetailsFormField
        label="Category Name"
        required
        type="text"
        value={formData.name}
        onChange={(e) => handleFormChange('name', e.target.value)}
      />

      {/* Custom Nested Wrapper Form Control */}
      <DetailsFormField label="Parent Category">
        <UniversalSearchableDropdown
          options={parentOptions}
          value={formData.parent}
          onChange={(e) => handleFormChange('parent', e.target.value)}
          placeholder="Select parent category (optional)..."
          showIcon={false}
        />
      </DetailsFormField>
    </Row>
  </Form>
}>
  {/* View Mode Fields */}
  <DetailsField label="Category Code" value={details?.code} fontMonospace />
  <DetailsField label="Category Name" value={details?.name} />
</DetailsCard>
```

---

## 💎 Design System & UX Standards

1. **Alignment**: Keep text metadata left-aligned, status badges at the right, numeric amounts/metrics right-aligned.
2. **Empty States**: If a field has no value, fallback to `—` automatically (handled by `DetailsField` defaults).
3. **Save Confirmations**: Ensure details update actions are double-gated with confirmation alerts/modals (handled inside `DetailsPageHeader` defaults).
4. **AppButton with Icons & Loading**: Always use `<AppButton>` (never default HTML/Bootstrap buttons) and pass icons via the `icon` string prop (e.g. `icon="solar:check-circle-broken"`) and loading status via `loading={submitting}` to guarantee uniform spacing, vertical text alignment, and automatic disabled spinner states. Avoid manual `<IconifyIcon>` and `<Spinner>` children nesting.

