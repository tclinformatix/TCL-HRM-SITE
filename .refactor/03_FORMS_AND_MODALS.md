# 03. Forms & Modals Architecture (with TanStack Query Mutations)

## 1. Problem Statement

In the current codebase, modal forms are burdened with:
* Manual loading states: `submitting`, `setSubmitting`, `loadingCurrentSalary`.
* Prop drilling callbacks: parent pages passing `fetchList()` down to modals to manually trigger full-page reloads after actions.
* Raw imperative validation and state duplication between Create and Edit modals.

---

## 2. The Architectural Solution with TanStack Query

By introducing **TanStack Query mutations**, we decouple modals from parent page components completely:

```mermaid
graph LR
    Modal[Create / Edit Modal] -->|useMutation| API[Backend Mutation API]
    API -->|Success Response| Invalidation[queryClient.invalidateQueries]
    Invalidation -->|Auto-refetch| Table[Listing Table Page]
```

### Key Advantages:
1. **Zero Prop-Drilling:** Modals do **not** need `fetchList` or `refreshData` props. They simply invalidate the module's list query key.
2. **Built-in Lifecycle:** `mutation.isPending`, `mutation.error`, and `mutation.isSuccess` replace manual state flags.
3. **Optimistic Updates:** Highly interactive actions (e.g. status toggles, cancels) can update the UI instantly before the server even responds.

---

## 3. The Universal Form Engine (`CrudFormModal` & `CrudFormCard`)

Instead of writing separate, repetitive `Create[X]Modal.jsx` and `Edit[X]Modal.jsx` files for every module, we introduce the **Universal Form Engine**:
* **`CrudFormModal`**: Automatically renders an interactive create/edit modal dialog with header, body grid, footer buttons, and mutation lifecycle.
* **`CrudFormCard`**: Automatically renders an embedded card-based form (for full-page or tab-based forms).
* **`FormFieldRenderer`**: Dynamically maps field definitions (`type: 'text' | 'number' | 'currency' | 'select' | 'date' | 'textarea' | 'switch'`) to our standardized RHF primitives.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        config/form.config.js                           │
│  - schema (Zod validation for Create)                                  │
│  - editSchema (Optional specialized Zod validation for Edit)           │
│  - sections: [{ title, columns: 1|2|3|4, fields: [...] }]             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│             Universal Form Engine (`CrudFormModal` / `Card`)           │
│  - Auto-wires React Hook Form + Zod resolver                           │
│  - Auto-handles TanStack Query mutations & invalidations               │
│  - Auto-maps backend 400 validation error responses to form fields     │
│  - Dynamic options resolution via backend utils / custom resolvers     │
│  - Conditional field visibility (hideWhen, disableWhen)                │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Declarative Form Specification (`config/form.config.js`)

All form layouts, input types, and validation schemas live in `config/form.config.js`:

```javascript
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/config/form.config.js
import { z } from 'zod';

export const salaryIncrementSchema = z.object({
  employee: z.coerce.string().min(1, 'Employee selection is required.'),
  final_amount: z.coerce.number().min(1, 'Amount must be greater than zero.'),
  final_designation: z.coerce.string().min(1, 'Designation is required.'),
  final_working_location: z.coerce.string().min(1, 'Working location is required.'),
  final_department: z.coerce.string().min(1, 'Department is required.'),
  effective_from: z.string().min(1, 'Effective date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const editSalaryIncrementSchema = salaryIncrementSchema.extend({
  employee: z.coerce.string().optional().or(z.literal('')),
});

export const salaryIncrementFormConfig = {
  schema: salaryIncrementSchema,
  editSchema: editSalaryIncrementSchema,
  sections: [
    {
      title: 'Increment & Placement Details',
      columns: 2, // 2-column responsive grid layout
      fields: [
        {
          name: 'employee',
          label: 'Employee',
          type: 'select',
          required: true,
          colSpan: 2,
          optionsResolver: (utils) => utils?.employee || [],
          disableWhen: ({ isEdit }) => isEdit, // Immutable in edit mode
        },
        {
          name: 'final_amount',
          label: 'Final Amount',
          type: 'currency',
          required: true,
        },
        {
          name: 'final_designation',
          label: 'Final Designation',
          type: 'select',
          required: true,
          optionsResolver: (utils) => utils?.designation || [],
        },
        {
          name: 'final_working_location',
          label: 'Working Location',
          type: 'select',
          required: true,
          optionsResolver: (utils) => utils?.location || [],
        },
        {
          name: 'final_department',
          label: 'Department',
          type: 'select',
          required: true,
          optionsResolver: (utils) => utils?.department || [],
        },
        {
          name: 'effective_from',
          label: 'Effective From',
          type: 'date',
          required: true,
        },
        {
          name: 'remarks',
          label: 'Remarks',
          type: 'textarea',
          colSpan: 2,
        },
      ],
    },
  ],
};

export default salaryIncrementFormConfig;
```

### Zero-Boilerplate Modal Rendering:
When using `CrudListPage` or `CrudDetailsPage`, passing `formConfig` **automatically wires the Create and Edit modals with zero JSX boilerplate**:

```jsx
// Handled automatically inside CrudListPage / CrudDetailsPage:
<CrudFormModal
  show={modal.isOpen}
  onHide={modal.close}
  formConfig={formConfig}
  record={modal.data} // Passing a record automatically switches to Edit mode!
  api={api}
  companyId={companyId}
  onSuccess={refetch}
/>
```

---

## 5. Standard Workflow Decision Modals (`<ApproveModal />` & `<RejectModal />`)

In addition to entity CRUD modals, ERP/HRM workflows require approval, rejection, and verification decision prompts. 

**Rule:** Never write raw Bootstrap `<Modal>` blocks for approvals and rejections. Always import standard modals from `@/components/modals`:

```jsx
import { ApproveModal, RejectModal } from '@/components/modals';

// 1. Positive Action (Approval / Verification / Mark as Paid)
<ApproveModal
  show={showApproveModal}
  onHide={() => setShowApproveModal(false)}
  onConfirm={async (remarks) => {
    await api.approve(id, remarks);
    showToast('Approved successfully.', 'success');
  }}
  title="Approve Record"
  message="Are you sure you want to approve this item?"
  submitting={submitting}
/>

// 2. Negative Action (Rejection / Return / Disapproval)
<RejectModal
  show={showRejectModal}
  onHide={() => setShowRejectModal(false)}
  onConfirm={async (remarks) => {
    await api.reject(id, remarks);
    showToast('Rejected successfully.', 'success');
  }}
  title="Reject Record"
  message="You are about to reject this item."
  submitting={submitting}
/>

// 3. Simple Positive Action without remarks (e.g. Mark as Paid)
<ApproveModal
  show={showPaidModal}
  onHide={() => setShowPaidModal(false)}
  onConfirm={handleMarkAsPaid}
  title="Mark as Paid"
  icon="solar:wallet-money-broken"
  confirmLabel="Confirm Mark as Paid"
  showRemarks={false}
  submitting={submitting}
  message="Are you sure you want to mark this item as Paid?"
/>
```

### Key Contract Rules:
* `<ApproveModal>`: Preconfigured with `success` variant, `solar:shield-check-bold` icon, and optional remarks.
* `<RejectModal>`: Preconfigured with `danger` variant, `solar:close-circle-broken` icon, and **mandatory** rejection reason (`*`) with submit-guard validation.
* Remarks are managed internally by the modal and delivered cleanly to `onConfirm(remarks)`, eliminating page-level `actionRemarks` state.

---

## 6. The Zero `<Controller>` Standard & Unified RHF Primitives

### Why Manual `<Controller>` is Prohibited:
Writing raw `<Controller>` instances inside modals creates severe boilerplate:
- Every field requires `control={control}`, `render={({ field }) => ...}` callbacks.
- Manual extraction of `field.value`, handling `event.target.value`, and manual `field.onChange` wiring.
- Repetitive `isInvalid={Boolean(errors.my_field)}` and manual `<Form.Control.Feedback>` markup.

### The Canonical Standard:
All input components in [`src/components/form/rhf/`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf) internally consume `useFormContext()` from React Hook Form. Because `<CrudModal form={form}>` automatically wraps the form body in a `<FormProvider {...form}>`, **zero manual `control` props or `<Controller>` wrappers are permitted in form modals**:

```jsx
// ❌ FORBIDDEN: 25 lines of Controller ceremony
<Controller
  name="lock_day_of_month"
  control={control}
  render={({ field }) => (
    <Form.Group className="mb-3">
      <Form.Label>Lock Day of Month</Form.Label>
      <Form.Control
        type="number"
        value={field.value ?? 5}
        onChange={(e) => field.onChange(parseInt(e.target.value) || '')}
        isInvalid={Boolean(errors.lock_day_of_month)}
      />
      <Form.Control.Feedback type="invalid">
        {errors.lock_day_of_month?.message}
      </Form.Control.Feedback>
    </Form.Group>
  )}
/>

// ✅ THE CANONICAL WAY: 1 declarative line with RHFNumberInput
<RHFNumberInput
  name="lock_day_of_month"
  label="Lock Day of Month"
  min={1}
  max={31}
  required
/>
```

### Complete 16-Component Unified RHF Suite:
1. `<RHFTextInput />`: Text, email, codes, passwords with prefix/suffix adornments.
2. `<RHFNumberInput />`: Numbers with wheel-scroll guard and integer/float casting.
3. `<RHFCurrencyInput />`: Money values with currency prefix (`৳` / `$`).
4. `<RHFPercentInput />`: Rates and increments with `%` suffix addon.
5. `<RHFTextarea />`: Multi-line text with character counter.
6. `<RHFSwitch />`: Toggle switches for boolean options.
7. `<RHFCheckbox />`: Single square boolean checkbox.
8. `<RHFCheckboxGroup />`: Scrollable checkbox group for array fields (`working_days`, `tracking_methods`).
9. `<RHFRadioGroup />`: Single-selection radio buttons (stacked or inline).
10. `<RHFSearchableDropdown />`: Searchable single select wrapper.
11. `<RHFMultiSelectDropdown />`: Multi-select dropdown with dismissible badge pills.
12. `<RHFDropdown />`: Global dropdown registry integration.
13. `<RHFDatePicker />`: Date and range selector with ISO-8601 formatting.
14. `<RHFTimePicker />`: Time input (`HH:MM`) with clock icon.
15. `<RHFFileInput />`: File uploads with badge preview and clear button.
16. `<RHFCompanyFilter />`: Pre-wired company selector with single-company auto-propagation and auto-hide.

---

## 7. Resilient 404 & Empty-State Mutation Handling

In configuration and settings modules (e.g. `attendance-settings`), records are scoped per company:
- When a company has no settings created yet, the backend returns a `404 Not Found` (e.g. `{"detail": "Attendance settings not found for this company"}`).
- **Anti-Pattern:** Attempting to render an "Edit" modal or allowing an update mutation to fire against a non-existent record ID, resulting in silent failures or 404 alert popups.
- **Architectural Solution:** 
  1. The API and queries catch 404 status codes and set state to `null` instead of throwing an unhandled exception.
  2. The page renders an informative empty state banner (`EmptyAttendanceSettings`) prompting the user to create settings.
  3. The toolbar dynamically changes primary actions: rendering a green **"Create Settings"** button when no record exists, and switching to **"Edit Settings"** / **"Reset Settings"** once settings are persisted.

---

## 8. Key Metrics
* Lines of code in modal reduced from **~650 lines** to **~75 lines**.
* Manual `<Controller>` instances eliminated **100% across all refactored modals**.
* Workflow decision boilerplate reduced by **~90%** (from 150 lines of raw JSX to 10 lines).
* Zero prop drilling for re-fetching.
* Automatic dirty checks, schema validation, and error feedback.


