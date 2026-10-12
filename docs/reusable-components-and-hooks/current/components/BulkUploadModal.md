# `BulkUploadModal`

> **File Path:** [`src/components/ui/BulkUploadModal.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/BulkUploadModal.jsx)  
> **Type:** React UI / Modal Component  
> **Role:** Two-Step Excel Bulk Import Dialog with Template Download

---

## 📌 Overview

`BulkUploadModal` provides a standardized 2-step modal for importing bulk spreadsheets into the ERP:
- **Step 1: Download Template**: Button to download the clean, pre-formatted `.xlsx` template.
- **Step 2: Upload Filled Template**: Drag-and-drop file upload zone with file size check and extension validation (`.xlsx`, `.xls`).

---

## 📥 Import

```javascript
import BulkUploadModal from '@/components/ui/BulkUploadModal';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `show` | `boolean` | `false` | **Yes** | Visibility state. |
| `onHide` | `Function` | — | **Yes** | Close callback. |
| `onDownloadTemplate`| `Function` | — | **Yes** | Handler to download Excel sample template. |
| `onUpload` | `Function` | — | **Yes** | Callback receiving chosen `File`: `(file) => Promise<void>`. |
| `title` | `string` | `'Bulk Upload'`| No | Modal title. |
| `submitting` | `boolean` | `false` | No | Upload in-progress spinner state. |
| `downloading` | `boolean` | `false` | No | Template download in-progress state. |
| `maxSizeMB` | `number` | `10` | No | Maximum file size in megabytes. |

---

## 💡 Real-World Usage Example

```jsx
<BulkUploadModal
  show={showBulkUpload}
  onHide={() => setShowBulkUpload(false)}
  title="Bulk Employee Investment Import"
  onDownloadTemplate={handleDownloadSample}
  onUpload={handleProcessExcel}
  submitting={isImporting}
/>
```

---

## 🔗 Related Components & Hooks
- [`useBulkUploadJob`](../hooks/useBulkUploadJob.md)
- [`FileUploadComponent`](FileUploadComponent.md)
