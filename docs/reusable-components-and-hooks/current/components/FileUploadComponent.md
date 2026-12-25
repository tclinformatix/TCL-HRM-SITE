# `FileUploadComponent`

> **File Path:** [`src/components/form/FileUploadComponent.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/FileUploadComponent.jsx)  
> **Type:** React UI / Upload Component  
> **Role:** Drag-and-Drop File Uploader with Previews and Size Validation

---

## 📌 Overview

`FileUploadComponent` manages client-side file selection, including:
1. **Drag-and-Drop Zone**: Highlighted drop area with browse button.
2. **Client Validation**: Enforces maximum file count (`maxFiles`) and 5MB per-file size limits.
3. **Thumbnail Previews**: Auto-generates local preview thumbnails for images, and file badges for PDFs/DOCs.
4. **Simulated Progress**: Visual upload progress feedback.

---

## 📥 Import

```javascript
import FileUploadComponent from '@/components/form/FileUploadComponent';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `onFilesChange`| `Function` | — | **Yes** | Callback receiving array of raw File objects: `(files) => void`. |
| `maxFiles` | `number` | `5` | No | Maximum number of attachments allowed. |
| `allowedTypes` | `Array<string>` | `['image/*', 'application/pdf', '.doc', '.docx']` | No | File MIME types or extensions accepted. |

---

## 💡 Real-World Usage Example

```jsx
<FileUploadComponent
  onFilesChange={(files) => setAttachedFiles(files)}
  maxFiles={3}
  allowedTypes={['application/pdf', 'image/png', 'image/jpeg']}
/>
```

---

## 🔗 Related Components & Hooks
- [`DocumentDownloadButton`](DocumentDownloadButton.md)
- [`BulkUploadModal`](BulkUploadModal.md)
