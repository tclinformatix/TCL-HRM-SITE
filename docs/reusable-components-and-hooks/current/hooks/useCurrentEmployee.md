# `useCurrentEmployee`

> **File Path:** [`src/hooks/useCurrentEmployee.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useCurrentEmployee.js)  
> **Type:** React Custom Hook  
> **Role:** Authenticated Employee Profile & Company Context Provider

---

## 📌 Overview

`useCurrentEmployee` provides the authenticated user's profile information and linked company context. It uses TanStack Query with a 10-minute stale cache (`staleTime: 10 * 60 * 1000`) so that employee details are fetched only once across page navigations.

This hook is essential for all **Employee Self-Service ("My ...") modules**, such as:
- *My Investment Requests*
- *My Loans*
- *My Resignation Requests*
- *My Profile*
- *My Leaves & Attendance*

---

## 📥 Import

```javascript
import { useCurrentEmployee } from '@/hooks/useCurrentEmployee';
// or
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
```

---

## ⚙️ Parameters API

The hook takes no parameters:

```typescript
useCurrentEmployee(): UseCurrentEmployeeReturn
```

---

## 📤 Return Value

- **`profile`** (`object|null`): Full employee profile object returned by `/api/system_manager/common-properties/my-profile/`.
- **`companyId`** (`string`): ID of the employee's assigned company.
- **`company`** (`object|null`): Company object `{ id, company_name, ... }`.
- **`employeeId`** (`string`): Official employee code / identifier (e.g. `'EMP-0042'`).
- **`fullName`** (`string`): Employee's full name.
- **`department`** (`object|null`): Employee's department.
- **`designation`** (`object|null`): Employee's job title.
- **`isSuperuser`** (`boolean`): Whether current user has administrative superuser access.
- **`isEmployee`** (`boolean`): Whether user is an employee.
- **`isLoading`** (`boolean`): Initial load state.
- **`refetch`** (`Function`): Triggers a background refresh of the profile.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useCurrentEmployee } from '@/hooks/useCurrentEmployee';
import { useCrudList } from '@/hooks/useCrudList';
import SmartTableSection from '@/components/table/SmartTableSection';
import myLoansApi from './utils/myLoansApi';
import { MY_LOANS_CONFIG } from './config/module.config';

export default function MyLoansPage() {
  const { profile, companyId, isLoading: profileLoading } = useCurrentEmployee();

  // Scope listing query to current employee's company
  const { tableProps } = useCrudList(MY_LOANS_CONFIG, myLoansApi, {
    autoCompany: false, // company is fixed to the employee's assigned company
  });

  if (profileLoading) {
    return <div>Loading employee profile...</div>;
  }

  return (
    <div>
      <div className="mb-3">
        <h5>My Loan Applications</h5>
        <p className="text-muted fs-13">Welcome, {profile?.full_name}</p>
      </div>

      <SmartTableSection {...tableProps} />
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`EmployeeSectionCard`](../components/EmployeeSectionCard.md)
- [`useCrudList`](useCrudList.md)
