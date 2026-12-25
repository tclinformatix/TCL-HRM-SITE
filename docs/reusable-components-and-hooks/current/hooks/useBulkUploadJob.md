# `useBulkUploadJob`

> **File Path:** [`src/hooks/useBulkUploadJob.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useBulkUploadJob.js)  
> **Type:** React Custom Hook  
> **Role:** Asynchronous Excel Import Polling Engine & State Machine

---

## 📌 Overview

`useBulkUploadJob` drives the entire lifecycle of an asynchronous bulk import job (from file upload, parsing, and validation to commit/discard).

Because bulk Excel imports can take time for large datasets (e.g., 5,000 employees or attendance logs), the backend immediately returns a `202 Accepted` with a Job ID. This hook:
1. Automatically polls the job status (`PARSING` -> `VALIDATING` -> `VALIDATED` -> `COMMITTING` -> `COMPLETED`).
2. Implements backoff polling (switches from fast 1.5s intervals to 5s intervals after 30 seconds to avoid flooding the server).
3. Safely cleans up timers on unmount so navigating away never leaks memory or intervals.
4. Exposes declarative stages (`STAGE.CHOOSE`, `STAGE.WORKING`, `STAGE.REVIEW`, `STAGE.DONE`, `STAGE.FAILED`) for modal rendering.

---

## 📥 Import

```javascript
import { useBulkUploadJob, STAGE } from '@/hooks/useBulkUploadJob';
```

---

## ⚙️ Parameters API

```typescript
useBulkUploadJob(api: object, options?: object): UseBulkUploadJobReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `api` | `object` | — | **Yes** | Bulk API client created via `createBulkApi(featureKey)`. |
| `options.companyId` | `string` | — | No | Active company ID to scope the job. |
| `options.onCompleted`| `Function` | — | No | Callback fired when the job finishes importing successfully. |

---

## 📤 Return Value

- **`stage`** (`string`): One of `STAGE.CHOOSE`, `STAGE.WORKING`, `STAGE.REVIEW`, `STAGE.DONE`, `STAGE.FAILED`.
- **`job`** (`object|null`): Current job data, including total rows, error count, and progress percentages.
- **`uploadFile(file)`**: Handler to initiate the upload.
- **`commitImport()`**: Handler to commit validated rows into the database.
- **`discardJob()`**: Handler to cancel/discard the staged upload.
- **`resetJob()`**: Resets the state machine back to `STAGE.CHOOSE`.
- **`busyAction`** (`string|null`): Name of the action in-flight (so only the clicked button shows a spinner).
- **`error`** (`string`): Error message if the upload or validation failed.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useBulkUploadJob, STAGE } from '@/hooks/useBulkUploadJob';
import AppModal from '@/components/ui/AppModal';
import employeeBulkApi from './utils/employeeBulkApi';

export default function BulkEmployeeImportModal({ show, onHide, companyId, onSuccess }) {
  const {
    stage,
    job,
    uploadFile,
    commitImport,
    discardJob,
    busyAction,
  } = useBulkUploadJob(employeeBulkApi, { companyId, onCompleted: onSuccess });

  return (
    <AppModal show={show} onHide={onHide} title="Bulk Employee Import">
      {stage === STAGE.CHOOSE && (
        <input type="file" onChange={(e) => uploadFile(e.target.files[0])} />
      )}

      {stage === STAGE.WORKING && (
        <div className="text-center py-4">
          <p>Processing Excel file ({job?.status})...</p>
          <div className="progress">
            <div className="progress-bar progress-bar-striped progress-bar-animated" style={{ width: '70%' }} />
          </div>
        </div>
      )}

      {stage === STAGE.REVIEW && (
        <div>
          <p>Validated {job?.valid_rows} rows successfully. {job?.error_rows} errors found.</p>
          <div className="d-flex justify-content-end gap-2">
            <button className="btn btn-outline-danger" onClick={discardJob} disabled={busyAction === 'discard'}>
              Discard
            </button>
            <button className="btn btn-primary" onClick={commitImport} disabled={busyAction === 'commit'}>
              Confirm Import
            </button>
          </div>
        </div>
      )}
    </AppModal>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`BulkUploadModal`](../components/BulkUploadModal.md)
- [`FileUploadComponent`](../components/FileUploadComponent.md)
