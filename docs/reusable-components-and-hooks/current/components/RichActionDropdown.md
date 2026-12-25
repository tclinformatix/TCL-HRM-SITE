# `RichActionDropdown`

> **File Path:** [`src/components/ui/RichActionDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/RichActionDropdown.jsx)  
> **Type:** React UI / Dropdown Menu Component  
> **Role:** Three-Dot Row Action Menu with Permissions, Icons, and Variant Badges

---

## 📌 Overview

`RichActionDropdown` is the kebab/three-dot action menu (`⋮`) used across table rows and card headers.

### Features:
1. **Rich & Simple Layouts**: Supports rich layouts with subtitles, descriptions, and circular icon badges, as well as compact list layouts.
2. **Built-in Dark Mode**: Automatically adapts colors based on theme context.
3. **Disabled & Spinner States**: Disables individual action items or displays spinners for pending asynchronous actions.

---

## 📥 Import

```javascript
import RichActionDropdown from '@/components/ui/RichActionDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `items` | `Array<object>` | `[]` | **Yes** | Array of action items: `[{ label, icon, onClick, variant, disabled, hidden }]`. |
| `trigger` | `ReactNode` | — | No | Custom trigger button (defaults to three-dot icon). |
| `align` | `'start'\|'end'` | `'end'` | No | Menu alignment. |

---

## 💡 Real-World Usage Example

```jsx
<RichActionDropdown
  items={[
    {
      label: 'View Details',
      icon: 'solar:eye-broken',
      variant: 'primary',
      onClick: () => handleView(record),
    },
    {
      label: 'Approve Application',
      icon: 'solar:check-circle-broken',
      variant: 'success',
      hidden: record.status !== 'PENDING',
      onClick: () => handleApprove(record),
    },
    {
      label: 'Delete Record',
      icon: 'solar:trash-bin-trash-broken',
      variant: 'danger',
      onClick: () => handleDelete(record),
    },
  ]}
/>
```

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](SmartTableSection.md)
- [`DetailsHeader`](DetailsHeader.md)
