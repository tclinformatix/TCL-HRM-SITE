# 12. Design System & Theme Standards Architecture

## 1. Vision: Zero Theme Drift Across Modules

In a large ERP with dozens of distinct modules (HRM, Payroll, Attendance, Inventory, Procurement, Accounting, Planning), the greatest design risk is **theme drift**:
* Developer A uses `style={{ background: '#f8f9fa' }}` with raw hex codes.
* Developer B creates cards with `shadow-lg` and custom 12px borders.
* Developer C invents a new status badge color that turns unreadable in Dark Mode.
* Developer D places modal buttons in reverse order (`Submit` on left, `Cancel` on right).

**The Architectural Goal:** 
When any developer builds a new module, it must automatically look and feel identical to the rest of the ERP in **both Light and Dark modes**, with zero guesswork, by composing standardized **Design System Tokens** and **Pre-built Layout Components**.

---

## 2. Core Theme Tokens & CSS Variables

The application is built on **Bootstrap 5 + Custom SCSS Design Tokens** with first-class Dark Mode support (`html[data-bs-theme="dark"]`).

### The Cardinal Rule: ZERO Hardcoded Hex Colors or Backgrounds
Never use inline hex colors (`#ffffff`, `#1C252E`, `#dee2e6`). Always use CSS theme variables or semantic utility classes:

```css
/* ✅ CORRECT: Fully reactive to Light & Dark mode */
background-color: var(--bs-card-bg);
border-color: var(--bs-border-color);
color: var(--bs-body-color);

/* ❌ FORBIDDEN: Breaks in Dark Mode! */
background-color: #ffffff;
border: 1px solid #dee2e6;
color: #333333;
```

### Semantic Color Palette:
| Semantic Role | SCSS Token | Base Hex | Soft Background Class | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Primary** | `$primary` | `#604ae3` (Indigo) | `bg-primary-subtle text-primary` | Main actions, active links, brand accents |
| **Secondary** | `$secondary` | `#9035e3` (Purple) | `bg-secondary-subtle text-secondary` | Audit logs, secondary tags, history |
| **Success** | `$success` | `#2d8e57` (Emerald)| `bg-success-subtle text-success` | Approved, active, verified, submit buttons |
| **Warning** | `$warning` | `#c67c25` (Amber) | `bg-warning-subtle text-warning` | Pending, draft, warnings, edit buttons |
| **Danger** | `$danger` | `#bd3535` (Crimson)| `bg-danger-subtle text-danger` | Rejected, cancelled, delete buttons, errors |
| **Info** | `$info` | `#1592a0` (Cyan) | `bg-info-subtle text-info` | Neutral metadata, processing, notices |

---

## 3. Typography & Sizing Standards

The system uses **Figtree** & **Outfit** with strict hierarchy:

| UI Element | Class Name | Weight | Purpose |
| :--- | :--- | :--- | :--- |
| **Page Title** | `fs-18 fw-semibold` | 600 | Top of listing or details page |
| **Card Header Title** | `fs-14 fw-semibold` | 600 | Title of each section card |
| **Body / Table Text** | `fs-13 fw-normal` | 400 | Standard table cells, paragraphs |
| **Field Labels** | `fs-12 text-muted fw-medium` | 500 | Form labels, detail field headers |
| **Badges / Helper Text**| `fs-11 fw-medium` | 500 | Pill badges, character counters, captions |
| **Codes / IDs / Amounts**| `font-monospace fw-semibold` | 600 | Employee IDs (`EMP-001`), PO numbers, currency |

---

## 4. The 5 Canonical Layout Components

Any new module must be assembled exclusively using these 5 canonical layout components:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Header Layer: <PageHeader /> or <DetailsHeader />                   │
│    Standard page title, breadcrumb, status badge, action buttons       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 2. Navigation / Tabs: <CardTabsView /> or <FilterTabs />               │
│    Guaranteed URL synchronization, RBAC guards, and lazy loading       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 3. Filter Bar: <CrudFilterBar />                                       │
│    Standard search input, date range, company selector, status filters │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 4. Content Area: <SubTable /> or <DetailsCard />                       │
│    Flicker-free tables, uniform borders, 2-4 column details layout     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 5. Mutation Layer: <CrudModal /> + <RHFInputSuite />                   │
│    Uniform modal widths, submit spinners, standardized action buttons  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Standard Component Patterns

### A. Details Cards (`<DetailsCard />` & `<DetailsField />`)
Detail views must group information into rounded cards with a consistent header icon:

```jsx
<DetailsCard title="Personal Information" icon="solar:user-id-broken">
  <DetailsField label="Full Name" value={employee.name} />
  <DetailsField label="Employee ID" value={employee.code} fontMonospace />
  <DetailsField label="Monthly Salary" value={employee.salary} format="currency" />
  <DetailsField label="Status">
    <StatusBadge status={employee.status} />
  </DetailsField>
</DetailsCard>
```
* **Card Border:** `border shadow-sm` (never `shadow-lg`).
* **Card Radius:** Standardized `border-radius: 8px`.
* **Card Header:** Light, subtle border bottom with icon (`text-primary fs-18`).

---

### B. Standardized Form Modals (`<CrudModal />`)
Every create/edit modal in a new module must use `<CrudModal />`:

```jsx
<CrudModal
  show={isOpen}
  onHide={onClose}
  title={isEdit ? "Edit Salary Increment" : "Create Salary Increment"}
  subTitle="Appraisal and compensation adjustment"
  icon="solar:wallet-money-broken"
  size="lg" // 'sm' | 'md' | 'lg' | 'xl'
  submitting={isSubmitting}
  onSubmit={handleSubmit(onSubmit)}
  submitLabel={isEdit ? "Update Increment" : "Create Increment"}
>
  <Row className="g-3">
    <Col md={6}><RHFTextInput name="employee_name" label="Employee Name" disabled /></Col>
    <Col md={6}><RHFCurrencyInput name="increment_amount" label="Increment Amount" required /></Col>
    <Col md={12}><RHFTextarea name="reason" label="Justification" rows={3} /></Col>
  </Row>
</CrudModal>
```
* **Modal Structure:**
  - Header: Left-aligned title + icon + close button.
  - Body: Uniform `padding: 1rem 1.25rem`.
  - Footer: **Cancel button on left** (`variant="outline-secondary"`), **Submit button on right** (`variant="primary"` with loading spinner).

---

### C. Standardized Badge Suite (`<AppBadge />`, `<StatusBadge />`, `<DateBadge />`, `<CountBadge />`)
Never invent ad-hoc badge colors or write raw HTML badges. Use the standardized, theme-aware badge suite built on `AppBadge`:

1. **Optimal Bimodal Contrast:**
   - **Light Mode:** Deep, high-contrast text on subtle pastel backgrounds + tinted border.
   - **Dark Mode:** Luminous, high-contrast text on dark translucent backgrounds + tinted border.
2. **Subtle Spacing & Centering:** Built-in `align-items-center` and subtle `2px` gap between icons/dots and text labels (`lineHeight: 1`).

#### Canonical Badge Components:

* **`<StatusBadge value={record.status} status_display={record.status_display} />`**  
  Single source of truth for ERP statuses. Automatically normalizes snake_case strings and booleans (`true` ➔ Active, `false` ➔ Inactive):
  - `DRAFT` ➔ Soft Warning (`bg-warning-subtle text-warning`)
  - `SUBMITTED` / `PENDING` ➔ Soft Primary (`bg-primary-subtle text-primary`)
  - `APPROVED` / `ACTIVE` ➔ Soft Success (`bg-success-subtle text-success`)
  - `REJECTED` / `CANCELLED` ➔ Soft Danger (`bg-danger-subtle text-danger`)
  - `INACTIVE` / `CLOSED` ➔ Soft Secondary (`bg-secondary-subtle text-secondary`)

* **`<DateBadge value={record.created_at} format />`**  
  Standardized date badge with monospace tabular numerals and calendar icon (`solar:calendar-date-broken`).

* **`<CountBadge count={row.total_items} onClick={handleNavigate} />`**  
  Standardized numeric pill badge with monospace font and optional click navigation.

* **`<AppBadge variant="purple" icon="solar:shield-star-broken">Manager</AppBadge>`**  
  Foundational primitive for roles, tags, and category chips.

---

## 6. Standard Module Directory Structure

Every new module should follow this exact boilerplate:

```
src/app/(admin)/[feature-group]/[feature-name]/
├── config/
│   └── module.config.js          <-- Canonical Feature Key, Actions, URLs, Search Keys
├── utils/
│   └── [feature]Api.js           <-- Unopinionated httpClient endpoints
├── hooks/
│   └── use[Feature]TableConfig.js<-- Column definitions & renderers
├── modals/
│   ├── Create[Feature]Modal.jsx  <-- CrudModal + RHF inputs
│   └── Edit[Feature]Modal.jsx
├── [id]/                         <-- Details Page (if applicable)
│   └── page.jsx                  <-- DetailsHeader + DetailsCard + SubTable
└── page.jsx                      <-- Listing Page (PageHeader + FilterTabs + CrudFilterBar + DataTable)
```

---

## 7. New Module Theme Compliance Checklist

Before approving any new module, verify against this 6-point checklist:

- [ ] **1. Dark Mode Check:** Toggle dark mode in the top navigation. Verify there are zero white rectangles, unreadable text, or jarring borders.
- [ ] **2. Zero Raw Hex Colors:** Ensure no inline `style={{ color: '#...', background: '#...' }}`.
- [ ] **3. Inputs via RHF Suite:** Ensure all form controls use `RHFTextInput`, `RHFCurrencyInput`, `GlobalDropdown`, etc.
- [ ] **4. Modals via `<CrudModal />`:** Modal headers, footers, and submit buttons use the standard design.
- [ ] **5. Monetary & Date Formatting:** All numbers use `formatCurrency()`, all dates use `formatDateText()`, and all codes use `font-monospace`.
- [ ] **6. Statuses via `<StatusBadge />`:** All statuses use the canonical badge renderer.
