# `CrudModal`

> **File Path:** [`src/components/crud/CrudModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/crud/CrudModal.jsx)  
> **Type:** React UI / Form Modal Container  
> **Role:** Universal Create & Edit Modal Wrapper with React Hook Form Integration

---

## 📌 Overview

`CrudModal` is the standard modal dialog wrapper for Create and Edit forms. Built directly upon [`AppModal`](AppModal.md), it features:
1. **React Hook Form Integration**: Wraps its body in `<FormProvider {...form}>`, allowing nested RHF inputs ([`RHFTextInput`](RHFTextInput.md), [`RHFDropdown`](RHFDropdown.md), etc.) to read the form context without prop drilling.
2. **Auto-Toast on Validation Failure**: When the user clicks Save and form validation fails, it automatically finds the first invalid field's error message and displays it via a danger toast.
3. **Sticky Header and Footer**: Keeps Save/Cancel buttons visible even with long, multi-field scrollable form contents.
4. **Submission In-Flight State**: Renders spinners on the submit button and prevents duplicate accidental clicks.

---

## 📥 Import

```javascript
import { CrudModal } from '@/components/crud/CrudModal';
// or
import CrudModal from '@/components/crud/CrudModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `title` | `string` | — | **Yes** | Modal title (e.g. `'Create Investment Request'`). |
| `form` | `object` | — | **Yes** | Form instance returned by `useForm()`. |
| `onSubmit` | `Function` | — | **Yes** | Callback receiving validated form values: `(values) => Promise<any>`. |
| `submitting` | `boolean` | `false` | No | Submission pending state (shows button spinner). |
| `size` | `'sm'\|'md'\|'lg'\|'xl'` | `'lg'` | No | Modal width size. |
| `submitLabel` | `string` | `'Save'` | No | Text on primary submit button. |
| `cancelLabel` | `string` | `'Cancel'` | No | Text on secondary cancel button. |
| `submitDisabled`| `boolean` | `false` | No | Disable submit button. |
| `children` | `ReactNode` | — | **Yes** | Form inputs rendered in the modal body. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import { RHFTextInput, RHFDropdown, RHFCurrencyInput } from '@/components/form/rhf';
import { employeeInvestmentSchema } from '../schemas/employeeInvestmentSchema';
import employeeInvestmentApi from '../utils/employeeInvestmentApi';

export default function CreateInvestmentModal({ show, onHide, onSuccess, companyId }) {
  const form = useForm({
    resolver: zodResolver(employeeInvestmentSchema),
    defaultValues: {
      employee: '',
      investment_type: '',
      amount: '',
    },
  });

  const handleSubmit = async (values) => {
    await employeeInvestmentApi.create({ ...values, company_id: companyId });
    onHide();
    onSuccess?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Employee Investment Request"
      form={form}
      onSubmit={handleSubmit}
      submitting={form.formState.isSubmitting}
      size="lg"
    >
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            companyId={companyId}
            required
          />
        </div>

        <div className="col-12 col-md-6">
          <RHFDropdown
            name="investment_type"
            type="investment_type"
            label="Investment Type"
            required
          />
        </div>

        <div className="col-12">
          <RHFCurrencyInput
            name="amount"
            label="Investment Amount"
            required
          />
        </div>
      </div>
    </CrudModal>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`AppModal`](AppModal.md)
- [`RHFTextInput`](RHFTextInput.md)
- [`RHFDropdown`](RHFDropdown.md)
- [`RHFCurrencyInput`](RHFCurrencyInput.md)
- [`useModalView`](../hooks/useModalView.md)
