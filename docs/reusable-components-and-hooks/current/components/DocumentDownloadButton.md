# `DocumentDownloadButton`

> **File Path:** [`src/components/ui/DocumentDownloadButton.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/DocumentDownloadButton.jsx)  
> **Type:** React UI / Action Button  
> **Role:** Authenticated File Download Button with Blob Streaming & Toast Feedback

---

## 📌 Overview

`DocumentDownloadButton` replaces raw `<a href="..." download>` or `<a target="_blank">` links with a secure, authenticated download mechanism.

### Key Capabilities:
1. **Blob Conversion**: Fetches the file at `fileUrl`, streams the response into a blob, and triggers browser save dialog without opening blank tabs.
2. **Error Handling**: Displays an informative warning toast if the file is missing (404) or failed.
3. **Spinner Feedback**: Disables button and displays a spinner while the file is downloading.
4. **Content-Disposition Parsing**: Extracts the exact filename sent by the server or falls back to `fileName`.

---

## 📥 Import

```javascript
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `fileUrl` | `string` | — | **Yes** | Remote URL of the file to download. Returns `null` if empty. |
| `fileName` | `string` | `''` | No | Fallback filename (e.g. `'investment_proof.pdf'`). |
| `label` | `string` | `'Download Document'` | No | Button label text. |
| `icon` | `string` | `'solar:file-download-broken'`| No | Icon name. |
| `variant` | `string` | `'soft-primary'` | No | Button visual variant. |
| `size` | `'sm'\|'md'\|'lg'`| `'sm'` | No | Button size. |

---

## 💡 Real-World Usage Example

```jsx
<DocumentDownloadButton
  fileUrl={record?.attachment_url}
  fileName={`medical_certificate_${record?.employee_id}.pdf`}
  label="Download Certificate"
  variant="soft-info"
/>
```

---

## 🔗 Related Components & Hooks
- [`DetailsField`](DetailsCard.md)
- [`FileUploadComponent`](FileUploadComponent.md)
