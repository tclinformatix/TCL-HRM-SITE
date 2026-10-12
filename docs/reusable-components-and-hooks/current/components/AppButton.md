# `AppButton`

> **File Path:** [`src/components/ui/AppButton.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/AppButton.jsx)  
> **Type:** React UI / Button Component  
> **Role:** Unified Action Button with Loading Spinners, Icons, and Theming

---

## 📌 Overview

`AppButton` is the standardized button component across the application. It wraps React-Bootstrap's `Button` with:
- **Automatic Loading Spinner**: When `loading={true}` or clicked with `loadOnClick`, it swaps the icon for a clean spinner without collapsing button dimensions.
- **Iconify Integration**: Pass an icon string like `icon="solar:add-circle-broken"` to render an aligned icon.
- **Soft Variants**: Fully supports the ERP theme variants (`'soft-primary'`, `'soft-danger'`, `'soft-success'`, `'outline-secondary'`, etc.).

---

## 📥 Import

```javascript
import AppButton from '@/components/ui/AppButton';
```

---

## ⚙️ Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `variant` | `string` | `'primary'` | Visual theme (`'primary'`, `'outline-secondary'`, `'soft-primary'`, `'danger'`). |
| `size` | `'sm'\|'md'\|'lg'` | `'sm'` | Button size. |
| `icon` | `string` | — | Iconify icon name. |
| `loading` | `boolean` | `false` | Replaces icon with spinner and disables button. |
| `disabled` | `boolean` | `false` | Standard HTML disabled state. |
| `pill` | `boolean` | `false` | Fully rounded pill style. |
| `children` | `ReactNode` | — | Button label. |

---

## 💡 Real-World Usage Example

```jsx
<AppButton
  variant="soft-primary"
  icon="solar:printer-broken"
  loading={isPrinting}
  onClick={handlePrint}
>
  Print Voucher
</AppButton>
```

---

## 🔗 Related Components & Hooks
- [`DocumentDownloadButton`](DocumentDownloadButton.md)
