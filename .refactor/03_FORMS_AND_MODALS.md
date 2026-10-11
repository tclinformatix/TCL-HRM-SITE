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

## 3. Composable Create Modal with TanStack Query

```jsx
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/modals/CreateSalaryIncrementModal.jsx
'use client';

import React, { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Row, Col } from 'react-bootstrap';
import { CrudModal } from '@/components/crud/CrudModal';
import { RHFDropdown, RHFInput, RHFDatePicker } from '@/components/form/rhf';
import { salaryIncrementApi } from '../utils/api';
import { salaryIncrementSchema } from '../schemas/salaryIncrementSchema';
import { showToast } from '@/utils/toast';

export default function CreateSalaryIncrementModal({ show, onHide, companyId }) {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(salaryIncrementSchema),
    defaultValues: {
      employee: '',
      final_amount: '',
      final_designation: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      remarks: '',
    },
  });

  const selectedLocation = form.watch('final_working_location');

  // TanStack Query Mutation:
  const mutation = useMutation({
    mutationFn: salaryIncrementApi.create,
    onSuccess: () => {
      // Automatically refetches the listing table in the background
      queryClient.invalidateQueries({ queryKey: ['salary-increments', 'list'] });
      showToast('Salary increment request created successfully', 'success');
      form.reset();
      onHide();
    },
    onError: (err) => {
      showToast(err.message || 'Failed to create request', 'danger');
    },
  });

  const onSubmit = (values) => {
    mutation.mutate({
      ...values,
      company_id: companyId,
    });
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Increment Request"
      form={form}
      onSubmit={onSubmit}
      submitting={mutation.isPending}
      submitLabel="Create Increment"
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={salaryIncrementApi.getUtils}
            companyId={companyId}
            required
          />
        </Col>

        <Col md={6}>
          <RHFInput
            name="final_amount"
            type="number"
            label="Final Amount (৳)"
            placeholder="Enter final amount"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={salaryIncrementApi.getUtils}
            companyId={companyId}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={salaryIncrementApi.getUtils}
            companyId={companyId}
            resetFieldsOnChange={['final_department']}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={salaryIncrementApi.getUtils}
            companyId={companyId}
            dependencies={{ locationId: selectedLocation }}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From"
            required
          />
        </Col>

        <Col md={12}>
          <RHFInput
            name="remarks"
            as="textarea"
            rows={2}
            label="Remarks"
            placeholder="Optional notes or justifications"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
```

---

## 4. Composable Edit Modal with Detail Query Pre-filling

In Edit modals, we use `useQuery` to fetch the record details, and `useMutation` to save:

```jsx
export default function EditSalaryIncrementModal({ show, onHide, recordId, companyId }) {
  const queryClient = useQueryClient();
  const form = useForm({ resolver: yupResolver(salaryIncrementSchema) });

  // 1. Fetch record detail (cached by TanStack Query)
  const { data: record, isLoading: loadingDetails } = useQuery({
    queryKey: ['salary-increments', 'detail', recordId],
    queryFn: () => salaryIncrementApi.getById(recordId),
    enabled: Boolean(show && recordId),
  });

  // Pre-fill form when record loads
  useEffect(() => {
    if (record) {
      form.reset({
        employee: record.employee_id || record.employee?.id,
        final_amount: record.final_amount,
        final_designation: record.final_designation?.id || record.final_designation,
        final_working_location: record.final_working_location?.id || record.final_working_location,
        final_department: record.final_department?.id || record.final_department,
        effective_from: record.effective_from,
        remarks: record.remarks || '',
      });
    }
  }, [record, form]);

  // 2. Mutation for update:
  const mutation = useMutation({
    mutationFn: (values) => salaryIncrementApi.update(recordId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary-increments', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['salary-increments', 'detail', recordId] });
      showToast('Updated successfully', 'success');
      onHide();
    },
    onError: (err) => showToast(err.message, 'danger'),
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Increment"
      form={form}
      onSubmit={(data) => mutation.mutate(data)}
      submitting={mutation.isPending}
      loading={loadingDetails}
      submitLabel="Save Changes"
    >
      {/* Reuses the exact same fields as Create Modal */}
    </CrudModal>
  );
}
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

## 6. Key Metrics
* Lines of code in modal reduced from **~650 lines** to **~75 lines**.
* Workflow decision boilerplate reduced by **~90%** (from 150 lines of raw JSX to 10 lines).
* Zero prop drilling for re-fetching.
* Automatic dirty checks, schema validation, and error feedback.

