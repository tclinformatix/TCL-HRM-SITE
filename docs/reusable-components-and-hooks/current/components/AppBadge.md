# `AppBadge`

> **File Path:** [`src/components/ui/AppBadge.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/AppBadge.jsx)  
> **Type:** React UI / Base Badge Component  
> **Role:** Universal Theme-Aware Badge Primitive for Light and Dark Modes

---

## 📌 Overview

`AppBadge` is the foundational badge primitive across the entire ERP design system. It solves the critical theme-drift problem where badges look good in Light Mode but become unreadable or harsh in Dark Mode (e.g., light text over light backgrounds, or unreadable washed-out contrast).

### Key Architectural Features:
1. **Bimodal Contrast Guarantee**:
   - **Light Mode:** Deep, high-contrast text on subtle pastel backgrounds + tinted border.
   - **Dark Mode:** Bright, luminous, high-contrast text on dark translucent backgrounds + tinted border.
2. **Subtle Micro-Spacing**: Built-in subtle `2px` gap between icon/dot and text label (`lineHeight: 1`, perfect vertical alignment with `align-items-center`).
3. **Flexible Visual Features**: Supports status dots, iconify icons, pill shapes, standard ERP sizes (`sm`, `md`, `lg`), and optional click handling.
4. **Base Foundation**: Powers higher-level domain badges including [`StatusBadge`](StatusBadge.md), [`DateBadge`](DateBadge.md), and [`CountBadge`](CountBadge.md).

---

## 📥 Import

```javascript
import AppBadge from '@/components/ui/AppBadge';
// or named import
import { AppBadge } from '@/components/ui/AppBadge';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `value` / `children` | `any` | — | **Yes** | Content or label to render inside the badge. |
| `variant` | `'primary'\|'secondary'\|'success'\|'danger'\|'warning'\|'info'\|'dark'\|'light'\|'purple'` | `'primary'` | No | Color theme variant. |
| `size` | `'sm'\|'md'\|'lg'` | `'md'` | No | Standard ERP size: `sm` (11px), `md` (12px), `lg` (13px). |
| `pill` | `boolean` | `false` | No | If `true`, applies rounded-pill geometry (`rounded-pill`). |
| `dot` | `boolean` | `false` | No | If `true`, renders a colored status indicator dot before content. |
| `gap` | `string\|number` | `'2px'` | No | Subtle gap between icon/dot and text label. |
| `icon` | `string\|ReactNode` | — | No | Icon name (Iconify key, e.g. `'solar:check-circle-broken'`) or React node. |
| `className` | `string` | `''` | No | Additional CSS classes. |
| `style` | `object` | — | No | Inline style overrides. |
| `onClick` | `Function` | — | No | Optional click handler. Adds `cursor-pointer` class when provided. |

---

## 💡 Real-World Usage Examples

### 1. Basic Status & Role Badges
```jsx
<AppBadge variant="success" dot>Active</AppBadge>
<AppBadge variant="warning" dot>Pending Review</AppBadge>
<AppBadge variant="danger" dot>Terminated</AppBadge>
<AppBadge variant="secondary" pill>Draft</AppBadge>
```

### 2. Badge with Icon
```jsx
<AppBadge 
  variant="primary" 
  size="sm" 
  icon="solar:user-id-broken"
>
  Admin
</AppBadge>
```

### 3. Clickable Navigation Badge
```jsx
<AppBadge
  variant="info"
  size="sm"
  pill
  onClick={() => router.push(`/employee/${row.id}`)}
>
  View Profile
</AppBadge>
```

---

## 🔗 Related Components
- [`StatusBadge`](StatusBadge.md)
- [`DateBadge`](DateBadge.md)
- [`CountBadge`](CountBadge.md)
