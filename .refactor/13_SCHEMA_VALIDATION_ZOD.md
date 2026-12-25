# 13. Schema Validation Architecture: Why We Should Use Zod

## 1. The Verdict: YES, Adopt Zod

We should **100% standardize on Zod** (`zod` + `@hookform/resolvers/zod`) for all form validation and payload serialization across the ERP.

### The Current Horror: Manual `if (!val) showToast()` Soup
In modals like [CreateSalaryIncrementModal.jsx](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/salary-appraisal/employee-salary-increment-management/modals/CreateSalaryIncrementModal.jsx#L205-L243), developers currently write 40+ lines of imperative `if` statements:
```javascript
// ❌ CURRENT REALITY: 40 lines of manual toast soup!
const validate = () => {
  if (!formData.employee) {
    showToast('Please select an employee', 'warning');
    return false;
  }
  if (!formData.final_amount || parseFloat(formData.final_amount) <= 0) {
    showToast('Please enter a valid final amount', 'warning');
    return false;
  }
  if (baseSalary > 0 && parseFloat(formData.final_amount) <= baseSalary) {
    showToast(`Final amount must be greater than current base salary (${formatCurrency(baseSalary)})`, 'warning');
    return false;
  }
  if (!formData.final_designation) {
    showToast('Please select a designation', 'warning');
    return false;
  }
  // ... 8 more if statements!
  return true;
};
```

### Why this is terrible for users and developers:
1. **The "Whack-a-Mole" User Experience:** When a user submits an incomplete form, it shows only **one** toast ("Please select an employee"). They fix it, click submit again, and get a second toast ("Please enter final amount"). They fix it, click again, and get a third toast. It is infuriating.
2. **Zero Inline Feedback:** There are no red border rings or inline error messages under the offending inputs.
3. **No Validation on Blur/Change:** Inputs don't validate as the user types or leaves a field.
4. **Manual Type Casting Boilerplate:** Developers have to manually call `Number(formData.final_designation)`, `parseFloat(formData.final_amount)`, etc. before sending payloads to the backend.

---

## 2. Head-to-Head Comparison: Manual vs Yup vs Zod

| Feature | Manual `if() + showToast` | Yup (`yup`) | Zod (`zod`) |
| :--- | :--- | :--- | :--- |
| **Inline Input Error Messages** | ❌ None (only toasts) | ✅ Yes | ✅ **Yes** |
| **All Errors Shown at Once** | ❌ No (stops at 1st error) | ✅ Yes | ✅ **Yes** |
| **TypeScript Type Inference** | ❌ None | ⚠️ Clunky / Loose | 🌟 **Flawless (`z.infer`)** |
| **HTML Input Coercion (`z.coerce`)** | ❌ Manual `parseFloat` | ⚠️ Requires `.transform()` | 🌟 **Built-in (`z.coerce.number()`)** |
| **Cross-Field Refinements** | ⚠️ Spaghetti `if` checks | ⚠️ Verbose `.test()` | 🌟 **Declarative `.refine()`** |
| **Payload Transformations** | ❌ Done in submit handler | ⚠️ Verbose | 🌟 **Built-in `.transform()`** |
| **Ecosystem Standard** | Legacy | Older (2018–2021) | 🌟 **Modern Next.js Gold Standard** |

---

## 3. Zod's 4 Superpowers in this ERP

### Superpower 1: Automatic HTML Value Coercion (`z.coerce`)
In web browsers, HTML inputs, URL params, and select dropdowns frequently emit strings (`"15000"`, `"true"`, `"2026-10-08"`). 
With Zod, coercion is automatic and safe:
```javascript
const schema = z.object({
  amount: z.coerce.number().positive("Must be greater than 0"),
  is_active: z.coerce.boolean(),
  effective_date: z.coerce.date(),
});
```

### Superpower 2: Declarative Cross-Field Business Logic (`.refine`)
In ERP forms, fields depend heavily on each other (e.g. *Proposed salary must exceed current base salary*, *End date must be after start date*).
Zod handles this cleanly and points the red error directly to the offending input:

```javascript
export const salaryIncrementSchema = z.object({
  employee_id: z.coerce.number({ required_error: 'Please select an employee' }).min(1),
  current_salary: z.coerce.number(),
  final_amount: z.coerce.number().positive('Final amount must be greater than 0'),
  effective_from: z.string().min(1, 'Please select effective start date'),
  remarks: z.string().optional(),
})
.refine((data) => data.final_amount > data.current_salary, {
  message: 'Final amount must be greater than current base salary',
  path: ['final_amount'], // <-- Pins the error message right under the final_amount input!
});
```

### Superpower 3: TypeScript Type Inference (`z.infer`)
You never write a separate TypeScript interface for form data again:
```typescript
export type SalaryIncrementFormData = z.infer<typeof salaryIncrementSchema>;
// Automatically typed:
// {
//   employee_id: number;
//   current_salary: number;
//   final_amount: number;
//   effective_from: string;
//   remarks?: string;
// }
```

### Superpower 4: Automatic Payload Formatting on Submit (`.transform`)
If the backend requires `increment_percentage` formatted to 2 decimals or IDs converted to integers:
```javascript
const schema = z.object({
  increment_percentage: z.coerce.number().transform((val) => val.toFixed(2)),
});
```

---

## 4. How Zod Integrates with Our RHF Form System

Because `@hookform/resolvers` is **already installed** in our `package.json`, adopting Zod requires zero infrastructure changes:

```jsx
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/modals/CreateSalaryIncrementModal.jsx
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import CrudModal from '@/components/crud/CrudModal';
import { RHFTextInput, RHFCurrencyInput, GlobalDropdown, RHFDatePicker } from '@/components/form/rhf';
import { salaryIncrementSchema } from '../schemas/salaryIncrementSchema';

export default function CreateSalaryIncrementModal({ show, onHide, onSubmit }) {
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(salaryIncrementSchema),
    defaultValues: {
      employee: '',
      current_salary: 0,
      final_amount: '',
      effective_from: '',
      remarks: '',
    },
    mode: 'onBlur', // Validates instantly when user leaves each field!
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Increment"
      onSubmit={handleSubmit(onSubmit)}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <GlobalDropdown
            name="employee"
            source="employees"
            label="Employee"
            required
          />
        </Col>

        <Col md={6}>
          {/* Automatically shows red border & "Final amount must be greater than current base salary" */}
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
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
      </Row>
    </CrudModal>
  );
}
```

---

## 5. Migration Strategy

1. **Install Zod:**
   ```bash
   npm install zod
   ```
   *Note:* `@hookform/resolvers` (`^3.3.4`) is already installed in `package.json`, which includes built-in support for `import { zodResolver } from '@hookform/resolvers/zod'`.
2. **Standard File Structure:**
   Every module keeps its schemas organized in a dedicated directory:
   ```
   src/app/(admin)/[feature-group]/[feature-name]/
   ├── schemas/
   │   └── [feature]Schema.js   <-- Export Zod schemas here
   ```
3. **Phased Rollout:**
   - Existing auth pages using Yup remain untouched (Yup and Zod coexist seamlessly).
   - All newly refactored CRUD modals (starting with the pilot module `employee-salary-increment-management`) use Zod.
   - Older modules migrate to Zod when their modals are refactored.
