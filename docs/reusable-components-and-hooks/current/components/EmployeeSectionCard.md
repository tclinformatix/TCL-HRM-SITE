# `EmployeeSectionCard`

> **File Path:** [`src/components/details/EmployeeSectionCard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/details/EmployeeSectionCard.jsx)  
> **Type:** React UI / Layout Component  
> **Role:** Unified Employee Profile Overview Card for Details Views

---

## 📌 Overview

`EmployeeSectionCard` provides a standardized presentation of an employee's key profile information (avatar photo, full name, employee ID, designation, department, branch, and contact email/phone).

It eliminates repetitive copy-pasting of employee profile cards across HR modules (e.g., Leave details, Loan applications, Salary Appraisals, Resignations, Investments).

---

## 📥 Import

```javascript
import EmployeeSectionCard from '@/components/details/EmployeeSectionCard';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `employee` | `object` | `{}` | **Yes** | Employee object containing `full_name`, `employee_id`, `designation`, `department`, `picture`, `email`, `phone`. |
| `title` | `string` | `'Employee Information'` | No | Header title. |
| `icon` | `string` | `'solar:user-broken'` | No | Header icon. |
| `extraFields` | `Array<object>`| `[]` | No | Additional custom metadata fields to render in the card grid. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import EmployeeSectionCard from '@/components/details/EmployeeSectionCard';

export default function LoanApplicantOverview({ record }) {
  return (
    <EmployeeSectionCard
      employee={record?.employee_details}
      title="Applicant Information"
      extraFields={[
        { label: 'Date of Joining', value: record?.employee_details?.joining_date },
        { label: 'Gross Salary', value: record?.employee_details?.gross_salary, type: 'currency' },
      ]}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`DetailsCard`](DetailsCard.md)
- [`useCurrentEmployee`](../hooks/useCurrentEmployee.md)
