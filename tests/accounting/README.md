# Accounting Module Responsiveness & E2E Test Suite Documentation

> **Project:** Nexora HRM Frontend (`TCL-HRM-SITE`)  
> **Base URL:** `http://localhost:3000`  
> **Target Module:** `/accounting/*`  
> **Framework:** Playwright Test  
> **Test Status:** 109 / 109 Tests Passed ✅

---

## 1. Overview & Objectives

This test suite performs end-to-end navigation and visual responsiveness testing across all pages, sub-tabs, and detail routes within the **Accounting** module of Nexora HRM.

### Core Goals:
1. **Automated Authentication**: Authenticate via `/auth/sign-in` once using `TCL10001` and persist the storage state across all tests.
2. **Comprehensive Route Coverage**: Test all 15 feature modules, sub-tabs, dynamic detail views, and wizards without skipping any endpoint.
3. **Multi-Viewport Responsiveness**: Test and capture full-page screenshots at 6 distinct viewport resolutions (from Full HD Desktop to Mobile).
4. **Structured Screenshot Cataloging**: Automatically organize and name screenshots in `test-screenshots/accounting/<feature-name>/`.

---

## 2. Directory & File Structure Created

```
TCL-HRM-SITE/
├── playwright.config.js                                 # Playwright configuration with 6 viewport projects & auth setup
├── package.json                                         # Contains test scripts: npm run test:accounting
│
├── tests/
│   ├── auth/
│   │   └── auth.setup.js                               # Global setup: Logs in & saves session to .auth/user.json
│   ├── utils/
│   │   └── screenshot-helper.js                        # Utility for waiting on loaders and capturing fullpage screenshots
│   └── accounting/
│       ├── README.md                                   # This comprehensive documentation file
│       ├── accounting-configuration.spec.js            # Configuration wizard & setup steps
│       ├── accounting-reports.spec.js                  # Financial Reports (Account Movement) & General Ledger detail
│       ├── bank-management.spec.js                     # Banks tab & Bank Accounts tab
│       ├── bank-reconciliation.spec.js                 # Bank reconciliation overview & views
│       ├── cash-management.spec.js                     # Cash position & management register
│       ├── chart-of-accounts.spec.js                   # Account tree & hierarchy views
│       ├── cheque-management.spec.js                   # Cheque Register, PDC, Books, Deposit Slips
│       ├── electronic-banking.spec.js                  # EFT Instructions & electronic banking
│       ├── payables-reports.spec.js                    # AP Aging, GR-IR, Input VAT, AIT Withheld tabs
│       ├── payment-management.spec.js                  # Payment register & Payment detail views
│       ├── payroll-accounting-config.spec.js           # Accounts, Component Accounts, Location Cost Centres tabs
│       ├── receipt-management.spec.js                  # Receipt register & Receipt detail views
│       ├── voucher-details.spec.js                     # Voucher entry line detail view
│       ├── voucher-management.spec.js                  # Journal & Voucher register
│       └── voucher-type-management.spec.js             # Voucher types and journal config
│
└── test-screenshots/                                   # Auto-generated screenshot artifact folder
    └── accounting/
        ├── accounting-configuration/
        ├── accounting-reports/
        ├── bank-management/
        ├── bank-reconciliation/
        ├── cash-management/
        ├── chart-of-accounts/
        ├── cheque-management/
        ├── electronic-banking/
        ├── payables-reports/
        ├── payment-management/
        ├── payroll-accounting-config/
        ├── receipt-management/
        ├── voucher-details/
        ├── voucher-management/
        └── voucher-type-management/
```

---

## 3. Screen Ratios & Viewport Breakpoints Tested

Every test in this suite is executed against **6 screen resolutions**:

| # | Project Name | Viewport (W × H) | Aspect Ratio | Target Device Type |
|---|---|---|---|---|
| 1 | `Desktop-1920x1080` | 1920 × 1080 px | 16:9 | Full HD Desktop Monitors |
| 2 | `Laptop-1366x768` | 1366 × 768 px | ~16:9 | Standard Business Laptops |
| 3 | `Tablet-Landscape-1024x768` | 1024 × 768 px | 4:3 | iPad / Tablet in Landscape |
| 4 | `Tablet-Portrait-768x1024` | 768 × 1024 px | 3:4 | iPad / Tablet in Portrait |
| 5 | `Mobile-375x812` | 375 × 812 px | ~9:19.5 | iPhone X / 11 / 12 / 13 / 14 |
| 6 | `Mobile-Large-414x896` | 414 × 896 px | ~9:19.5 | iPhone Plus / Pro Max / Android XL |

---

## 4. Test Coverage Breakdown

| # | Feature / Spec File | Route(s) Tested | Views & Tabs Captured |
|---|---|---|---|
| 1 | `accounting-configuration.spec.js` | `/accounting/accounting-configuration` | Setup Overview, Configuration Step Panel |
| 2 | `accounting-reports.spec.js` | `/accounting/accounting-reports`<br>`/accounting/accounting-reports/general-ledger/1` | Account Movement Report, General Ledger Detail |
| 3 | `bank-management.spec.js` | `/accounting/bank-management?tab=banks`<br>`/accounting/bank-management?tab=accounts` | Banks Tab, Bank Accounts Tab |
| 4 | `bank-reconciliation.spec.js` | `/accounting/bank-reconciliation` | Reconciliation Management Overview |
| 5 | `cash-management.spec.js` | `/accounting/cash-management` | Cash Position & Statistics Cards |
| 6 | `chart-of-accounts.spec.js` | `/accounting/chart-of-accounts` | Chart of Accounts Tree Node Hierarchy |
| 7 | `cheque-management.spec.js` | `/accounting/cheque-management` | Cheque Register, PDC Register, Cheque Books, Deposit Slips |
| 8 | `electronic-banking.spec.js` | `/accounting/electronic-banking` | EFT Instructions & Bank File Register |
| 9 | `payables-reports.spec.js` | `/accounting/payables-reports` | AP Aging, GR-IR Reconciliation, Input VAT, AIT Withheld |
| 10 | `payment-management.spec.js` | `/accounting/payment-management`<br>`/accounting/payment-management/1` | Payment Register List, Payment Detail Lifecycle View |
| 11 | `payroll-accounting-config.spec.js` | `/accounting/payroll-accounting-config` | Accounts Mapping, Component Accounts, Location Cost Centres |
| 12 | `receipt-management.spec.js` | `/accounting/receipt-management`<br>`/accounting/receipt-management/1` | Receipts List, Receipt Detail View |
| 13 | `voucher-details.spec.js` | `/accounting/voucher-details/1` | Voucher Entry Details & Journal Lines |
| 14 | `voucher-management.spec.js` | `/accounting/voucher-management` | All Vouchers Register & Filters |
| 15 | `voucher-type-management.spec.js` | `/accounting/voucher-type-management` | Voucher Types List & Configuration |

---

## 5. Step-by-Step Execution Guide (VS Code)

### Prerequisites:
1. Ensure the frontend is running locally on port 3000:
   ```powershell
   npm run dev
   ```
2. Ensure the backend services are running on ports `8000` (HRM) and `4000` (ERP).

---

### Step 1: Run the Full Accounting Test Suite
Runs all 15 feature test specs across all 6 viewport sizes (109 tests total) and captures screenshots:

```powershell
npm run test:accounting
```
*Alternative direct command:*
```powershell
npx playwright test tests/accounting
```

---

### Step 2: Run with Playwright Interactive UI (Recommended for VS Code)
Opens an interactive UI dashboard allowing you to watch the browser, run specific tests, step through actions, and inspect responsive layouts in real time:

```powershell
npx playwright test --ui
```

---

### Step 3: Run a Single Feature Module
To run tests only for one specific feature:

```powershell
# Bank Management
npx playwright test tests/accounting/bank-management.spec.js

# Chart of Accounts
npx playwright test tests/accounting/chart-of-accounts.spec.js

# Payables Reports (AP Aging, GR-IR, VAT, AIT)
npx playwright test tests/accounting/payables-reports.spec.js

# Voucher Management
npx playwright test tests/accounting/voucher-management.spec.js

# Payroll Accounting Config
npx playwright test tests/accounting/payroll-accounting-config.spec.js
```

---

### Step 4: Run Tests for a Specific Screen Size / Viewport
To test all accounting features on one specific screen resolution:

```powershell
# Desktop 1920x1080
npx playwright test tests/accounting --project=Desktop-1920x1080

# Laptop 1366x768
npx playwright test tests/accounting --project=Laptop-1366x768

# Tablet Landscape 1024x768
npx playwright test tests/accounting --project=Tablet-Landscape-1024x768

# Tablet Portrait 768x1024
npx playwright test tests/accounting --project=Tablet-Portrait-768x1024

# Mobile 375x812
npx playwright test tests/accounting --project=Mobile-375x812

# Mobile Large 414x896
npx playwright test tests/accounting --project=Mobile-Large-414x896
```

---

### Step 5: View the Interactive HTML Test Report
After tests complete, open the visual HTML report in your browser:

```powershell
npm run test:accounting:report
```
*Alternative direct command:*
```powershell
npx playwright show-report
```

---

## 6. Screenshot Output Organization

Screenshots are saved automatically into sub-folders under `test-screenshots/accounting/`.

### Screenshot File Naming Pattern:
`<sequence>-<view/tab-name>_[<viewport-project-name>].png`

### Examples:
- `test-screenshots/accounting/bank-management/01-banks-tab_[Desktop-1920x1080].png`
- `test-screenshots/accounting/bank-management/01-banks-tab_[Mobile-375x812].png`
- `test-screenshots/accounting/payables-reports/01-ap-aging-tab_[Desktop-1920x1080].png`
- `test-screenshots/accounting/payables-reports/02-gr-ir-tab_[Tablet-Landscape-1024x768].png`
- `test-screenshots/accounting/chart-of-accounts/01-account-tree-overview_[Laptop-1366x768].png`
