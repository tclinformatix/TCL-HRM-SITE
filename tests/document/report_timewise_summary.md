# Time-Wise Test Execution Summary & System Efficiency Report

> **Single-Timestamp Batch Log:** Every test run is stored as an immutable timestamped batch with **Batch Overall**, **Module / Feature**, and **Sub-Module** breakdowns (`Total`, `Passed`, `Failed`, `Skipped`, `Pass Rate`, `Efficiency Δ`, and exact `Failed Test Cases`).
> Old batches are never overwritten — after editing code or adding new tests, compare old vs. new batches directly to track system efficiency over time.

- **Last Updated:** `2026-12-14 10:09:56`
- **Total Recorded Batches:** **20**

---

## 1. Master Time-Wise Batch Efficiency Timeline (Newest First)

| Batch ID | Batch Timestamp | Target URL | Scope / Features | Total | Passed | Failed | Skipped | Pass Rate | Efficiency Δ (vs Prev) | Duration | Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **BATCH-020** | `2026-12-14 10:09:56` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) | **279** | **245** | **34** | **0** | **87.8%** | +41.8% 📈 | `22m 28s` | ❌ FAILED |
| **BATCH-019** | `2026-12-13 16:42:47` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) | **279** | **275** | **4** | **0** | **98.6%** | -0.5% 📉 | `15m 06s` | ❌ FAILED |
| **BATCH-018** | `2026-12-13 16:18:20` | `http://localhost:3011` | Leave Management (All 8 Sub-Modules: 01 to 08) *(New Architecture — Dual-Compatible 235-Test …)* | **235** | **217** | **18** | **0** | **92.3%** | Baseline | `17m 36s` | ❌ FAILED |
| **BATCH-017** | `2026-12-13 15:44:22` | `http://localhost:3010` | Leave Management (All 8 Sub-Modules: 01 to 08) *(Old Stable Baseline — Dual-Compatible 235-Te…)* | **235** | **233** | **2** | **0** | **99.1%** | 0.0% ➖ | `11m 52s` | ❌ FAILED |
| **BATCH-016** | `2026-12-13 12:24:52` | `http://localhost:3001` | Leave Management (All 8 Sub-Modules: 01 to 08) | **235** | **108** | **127** | **0** | **46.0%** | +0.5% 📈 | `55m 36s` | ❌ FAILED |
| **BATCH-015** | `2026-12-13 12:07:17` | `http://localhost:3000` | Leave Management (All 8 Sub-Modules: 01 to 08) | **235** | **233** | **2** | **0** | **99.1%** | -0.2% 📉 | `12m 02s` | ❌ FAILED |
| **BATCH-014** | `2026-12-13 11:21:57` | `http://localhost:3001` | Leave Management (All 8 Sub-Modules: 01 to 08) *(New Refactored Frontend — Hardened 235-Test …)* | **235** | **107** | **128** | **0** | **45.5%** | -5.2% 📉 | `29m 49s` | ❌ FAILED |
| **BATCH-013** | `2026-12-13 10:35:45` | `http://localhost:3010` | Leave Management (All 8 Sub-Modules: 01 to 08) *(Old Stable Baseline — Hardened 235-Test Leav…)* | **235** | **233** | **2** | **0** | **99.1%** | +0.1% 📈 | `11m 49s` | ❌ FAILED |
| **BATCH-012** | `2026-12-08 13:58:28` | `http://localhost:3001` | Leave Management (All 8 Sub-Modules: 01 to 08) *(After Leave fixes)* | **205** | **104** | **101** | **0** | **50.7%** | +0.5% 📈 | `38m 60s` | ❌ FAILED |
| **BATCH-011** | `2026-12-08 12:30:41` | `http://localhost:3001` | Leave Management (All 8 Sub-Modules: 01 to 08) *(Leave Management New Refactored Frontend (TC…)* | **205** | **103** | **102** | **0** | **50.2%** | -33.0% 📉 | `40m 09s` | ❌ FAILED |
| **BATCH-010** | `2026-12-08 12:13:51` | `http://localhost:3010` | Leave Management (All 8 Sub-Modules: 01 to 08) *(Leave Management Old Baseline (nexora-hrm-fr…)* | **205** | **203** | **2** | **0** | **99.0%** | Baseline | `10m 13s` | ❌ FAILED |
| **BATCH-009** | `2026-12-06 17:44:19` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) | **279** | **277** | **2** | **0** | **99.3%** | -0.3% 📉 | `13m 24s` | ❌ FAILED |
| **BATCH-008** | `2026-12-06 16:59:00` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) | **279** | **232** | **47** | **0** | **83.2%** | -1.4% 📉 | `22m 53s` | ❌ FAILED |
| **BATCH-007** | `2026-12-06 16:42:30` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) | **279** | **278** | **1** | **0** | **99.6%** | +0.3% 📈 | `12m 23s` | ❌ FAILED |
| **BATCH-006** | `2026-12-06 16:15:45` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) *(New Refactored Frontend (TCL-HRM-SITE-TEST) …)* | **279** | **236** | **43** | **0** | **84.6%** | +4.9% 📈 | `22m 43s` | ❌ FAILED |
| **BATCH-005** | `2026-12-06 15:20:48` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) *(Old Baseline Frontend (nexora-hrm-frontend/T…)* | **279** | **277** | **2** | **0** | **99.3%** | +5.8% 📈 | `13m 06s` | ❌ FAILED |
| **BATCH-004** | `2026-12-06 14:11:32` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) *(Old Baseline Frontend (nexora-hrm-frontend/T…)* | **279** | **261** | **18** | **0** | **93.5%** | +3.7% 📈 | `20m 18s` | ❌ FAILED |
| **BATCH-003** | `2026-12-06 12:07:05` | `http://localhost:3000` | Attendance (All 9 Sub-Modules: 01 to 09) | **266** | **239** | **27** | **0** | **89.8%** | Baseline | `25m 46s` | ❌ FAILED |
| **BATCH-002** | `2026-12-06 11:18:17` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) | **266** | **212** | **54** | **0** | **79.7%** | +49.2% 📈 | `26m 02s` | ❌ FAILED |
| **BATCH-001** | `2026-12-06 10:32:27` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) | **266** | **81** | **185** | **0** | **30.5%** | Baseline | `27m 11s` | ❌ FAILED |

## 2. Old vs. New Efficiency Comparison (Latest vs. Previous Batch per Target URL)

### Target: `http://localhost:3001`
- **Comparing:** Old `BATCH-016` (`2026-12-13 12:24:52`) → New `BATCH-020` (`2026-12-14 10:09:56`) | **Overall Pass Rate:** `46.0%` → `87.8%` (**+41.8% 📈**) | **Total Tests:** `235` → `279` (`+44`)

| Module | Sub-Module | Old (BATCH-016) | New (BATCH-020) | Total Δ | Pass Rate Δ | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| Attendance | 01 Work Shifts | *Not in batch* | 36/40 (90.0%) | +40 (New) | New | ❌ FAILED |
| Attendance | 02 Manual Attendance | *Not in batch* | 28/33 (84.8%) | +33 (New) | New | ❌ FAILED |
| Attendance | 03 Attendance Settings | *Not in batch* | 28/31 (90.3%) | +31 (New) | New | ❌ FAILED |
| Attendance | 04 Company Holiday | *Not in batch* | 36/42 (85.7%) | +42 (New) | New | ❌ FAILED |
| Attendance | 05 Employee Regularization | *Not in batch* | 25/28 (89.3%) | +28 (New) | New | ❌ FAILED |
| Attendance | 06 Record Attendance | *Not in batch* | 25/28 (89.3%) | +28 (New) | New | ❌ FAILED |
| Attendance | 07 Overtime Management | *Not in batch* | 24/28 (85.7%) | +28 (New) | New | ❌ FAILED |
| Attendance | 08 My Regularization Request | *Not in batch* | 23/27 (85.2%) | +27 (New) | New | ❌ FAILED |
| Attendance | 09 Attendance Reports | *Not in batch* | 20/22 (90.9%) | +22 (New) | New | ❌ FAILED |
| Leave Management | 01 Leave Policy | 22/31 (71.0%) | *Not in batch* | — | — | — |
| Leave Management | 02 Signatory Layers | 4/29 (13.8%) | *Not in batch* | — | — | — |
| Leave Management | 03 Leave Balance | 13/29 (44.8%) | *Not in batch* | — | — | — |
| Leave Management | 04 Employee Leave Management | 18/33 (54.5%) | *Not in batch* | — | — | — |
| Leave Management | 05 My Leave Requests | 11/33 (33.3%) | *Not in batch* | — | — | — |
| Leave Management | 06 Employee Encashment Management | 10/29 (34.5%) | *Not in batch* | — | — | — |
| Leave Management | 07 My Encashment Requests | 10/28 (35.7%) | *Not in batch* | — | — | — |
| Leave Management | 08 Leave Reports | 20/23 (87.0%) | *Not in batch* | — | — | — |

### Target: `http://localhost:3000`
- **Comparing:** Old `BATCH-015` (`2026-12-13 12:07:17`) → New `BATCH-019` (`2026-12-13 16:42:47`) | **Overall Pass Rate:** `99.1%` → `98.6%` (**-0.5% 📉**) | **Total Tests:** `235` → `279` (`+44`)

| Module | Sub-Module | Old (BATCH-015) | New (BATCH-019) | Total Δ | Pass Rate Δ | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| Attendance | 01 Work Shifts | *Not in batch* | 40/40 (100.0%) | +40 (New) | New | ✅ PASSED |
| Attendance | 02 Manual Attendance | *Not in batch* | 33/33 (100.0%) | +33 (New) | New | ✅ PASSED |
| Attendance | 03 Attendance Settings | *Not in batch* | 30/31 (96.8%) | +31 (New) | New | ❌ FAILED |
| Attendance | 04 Company Holiday | *Not in batch* | 41/42 (97.6%) | +42 (New) | New | ❌ FAILED |
| Attendance | 05 Employee Regularization | *Not in batch* | 28/28 (100.0%) | +28 (New) | New | ✅ PASSED |
| Attendance | 06 Record Attendance | *Not in batch* | 28/28 (100.0%) | +28 (New) | New | ✅ PASSED |
| Attendance | 07 Overtime Management | *Not in batch* | 28/28 (100.0%) | +28 (New) | New | ✅ PASSED |
| Attendance | 08 My Regularization Request | *Not in batch* | 25/27 (92.6%) | +27 (New) | New | ❌ FAILED |
| Attendance | 09 Attendance Reports | *Not in batch* | 22/22 (100.0%) | +22 (New) | New | ✅ PASSED |
| Leave Management | 01 Leave Policy | 31/31 (100.0%) | *Not in batch* | — | — | — |
| Leave Management | 02 Signatory Layers | 28/29 (96.6%) | *Not in batch* | — | — | — |
| Leave Management | 03 Leave Balance | 29/29 (100.0%) | *Not in batch* | — | — | — |
| Leave Management | 04 Employee Leave Management | 33/33 (100.0%) | *Not in batch* | — | — | — |
| Leave Management | 05 My Leave Requests | 33/33 (100.0%) | *Not in batch* | — | — | — |
| Leave Management | 06 Employee Encashment Management | 29/29 (100.0%) | *Not in batch* | — | — | — |
| Leave Management | 07 My Encashment Requests | 27/28 (96.4%) | *Not in batch* | — | — | — |
| Leave Management | 08 Leave Reports | 23/23 (100.0%) | *Not in batch* | — | — | — |

### Target: `http://localhost:3010`
- **Comparing:** Old `BATCH-013` (`2026-12-13 10:35:45`) → New `BATCH-017` (`2026-12-13 15:44:22`) | **Overall Pass Rate:** `99.1%` → `99.1%` (**0.0% ➖**) | **Total Tests:** `235` → `235` (`0`)

| Module | Sub-Module | Old (BATCH-013) | New (BATCH-017) | Total Δ | Pass Rate Δ | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| Leave Management | 01 Leave Policy | 31/31 (100.0%) | 31/31 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |
| Leave Management | 02 Signatory Layers | 28/29 (96.6%) | 27/29 (93.1%) | 0 | -3.5% 📉 | ❌ FAILED |
| Leave Management | 03 Leave Balance | 28/29 (96.6%) | 29/29 (100.0%) | 0 | +3.4% 📈 | ✅ PASSED |
| Leave Management | 04 Employee Leave Management | 33/33 (100.0%) | 33/33 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |
| Leave Management | 05 My Leave Requests | 33/33 (100.0%) | 33/33 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |
| Leave Management | 06 Employee Encashment Management | 29/29 (100.0%) | 29/29 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |
| Leave Management | 07 My Encashment Requests | 28/28 (100.0%) | 28/28 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |
| Leave Management | 08 Leave Reports | 23/23 (100.0%) | 23/23 (100.0%) | 0 | 0.0% ➖ | ✅ PASSED |

### Target: `http://localhost:3011`
- **Current Baseline:** `BATCH-018` (`2026-12-13 16:18:20`) — **92.3%** (217/235 passed, 18 failed, 0 skipped). *Run a second batch on `http://localhost:3011` to view Old vs. New efficiency deltas.*

---

## 3. Detailed Batch-by-Batch Breakdown (All Historical Batches Preserved)

### 🕒 BATCH-020 — `2026-12-14 10:09:56` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-14 10:09:56` *(Run ID: `RUN-396043` | Duration: `22m 28s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **279** Total | **245** Passed | **34** Failed | **0** Skipped | **Pass Rate: 87.8%** (+41.8% 📈 vs `BATCH-016`)

#### Feature / Module Summary (`2026-12-14 10:09:56`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 245 | 34 | 0 | **87.8%** | New | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017`, `TC-MA-001`, `TC-MA-V3-006` *+28 more* |

#### Sub-Module Breakdown (`2026-12-14 10:09:56`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 36 | 4 | 0 | **90.0%** | New | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017` |
| 2 | Attendance | **02 Manual Attendance** | 33 | 28 | 5 | 0 | **84.8%** | New | ❌ FAILED | `TC-MA-001`, `TC-MA-V3-006`, `TC-MA-V3-007`, `TC-MA-V3-012`, `TC-MA-V3-014` |
| 3 | Attendance | **03 Attendance Settings** | 31 | 28 | 3 | 0 | **90.3%** | New | ❌ FAILED | `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-015` |
| 4 | Attendance | **04 Company Holiday** | 42 | 36 | 6 | 0 | **85.7%** | New | ❌ FAILED | `TC-CH-001`, `TC-CH-006`, `TC-CH-016`, `TC-CH-V3-004`, `TC-CH-V3-006`, `TC-CH-V3-018` |
| 5 | Attendance | **05 Employee Regularization** | 28 | 25 | 3 | 0 | **89.3%** | New | ❌ FAILED | `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008` |
| 6 | Attendance | **06 Record Attendance** | 28 | 25 | 3 | 0 | **89.3%** | New | ❌ FAILED | `TC-RA-001`, `TC-RA-004`, `TC-RA-V3-007` |
| 7 | Attendance | **07 Overtime Management** | 28 | 24 | 4 | 0 | **85.7%** | New | ❌ FAILED | `TC-OT-001`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-OT-V3-012` |
| 8 | Attendance | **08 My Regularization Request** | 27 | 23 | 4 | 0 | **85.2%** | New | ❌ FAILED | `TC-MR-001`, `TC-MR-008`, `TC-MR-V3-007`, `TC-MR-V3-008` |
| 9 | Attendance | **09 Attendance Reports** | 22 | 20 | 2 | 0 | **90.9%** | New | ❌ FAILED | `TC-AR-001`, `TC-AR-V3-008` |

#### Efficiency Delta vs. Previous Batch (`BATCH-016` @ `2026-12-13 12:24:52` → `BATCH-020` @ `2026-12-14 10:09:56`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (279):** `TC-WS-001`, `TC-WS-002`, `TC-WS-003`, `TC-WS-004`, `TC-WS-005`, `TC-WS-006`, `TC-WS-007`, `TC-WS-008`, `TC-WS-V1-001` *(failed)*, `TC-WS-V1-002`, `TC-WS-V1-003`, `TC-WS-V1-004`, `TC-WS-V1-005`, `TC-WS-V1-006`, `TC-WS-V1-007`, `TC-WS-V1-008`, `TC-WS-V1-009`, `TC-WS-V1-010`, `TC-WS-V1-011`, `TC-WS-V1-012`, `TC-WS-V1-013`, `TC-WS-V1-014`, `TC-WS-V3-001`, `TC-WS-V3-002`, `TC-WS-V3-003`, `TC-WS-V3-004`, `TC-WS-V3-005`, `TC-WS-V3-006` *(failed)*, `TC-WS-V3-007`, `TC-WS-V3-008`, `TC-WS-V3-009`, `TC-WS-V3-010`, `TC-WS-V3-011`, `TC-WS-V3-012` *(failed)*, `TC-WS-V3-013`, `TC-WS-V3-014`, `TC-WS-V3-015`, `TC-WS-V3-016`, `TC-WS-V3-017` *(failed)*, `TC-WS-V3-018`, `TC-MA-001` *(failed)*, `TC-MA-002`, `TC-MA-003`, `TC-MA-004`, `TC-MA-005`, `TC-MA-006`, `TC-MA-007`, `TC-MA-008`, `TC-MA-009`, `TC-MA-010`, `TC-MA-011`, `TC-MA-012`, `TC-MA-013`, `TC-MA-014`, `TC-MA-V3-001`, `TC-MA-V3-002`, `TC-MA-V3-003`, `TC-MA-V3-004`, `TC-MA-V3-005`, `TC-MA-V3-006` *(failed)*, `TC-MA-V3-007` *(failed)*, `TC-MA-V3-008`, `TC-MA-V3-009`, `TC-MA-V3-010`, `TC-MA-V3-011`, `TC-MA-V3-012` *(failed)*, `TC-MA-V3-013`, `TC-MA-V3-014` *(failed)*, `TC-MA-V3-015`, `TC-MA-V3-016`, `TC-MA-V3-017`, `TC-MA-V3-018`, `TC-MA-V3-019`, `TC-AS-001` *(failed)*, `TC-AS-002`, `TC-AS-003`, `TC-AS-004`, `TC-AS-005`, `TC-AS-006`, `TC-AS-007`, `TC-AS-008`, `TC-AS-009`, `TC-AS-010`, `TC-AS-011`, `TC-AS-012`, `TC-AS-013`, `TC-AS-014`, `TC-AS-015`, `TC-AS-016`, `TC-AS-V3-001`, `TC-AS-V3-002`, `TC-AS-V3-003`, `TC-AS-V3-004`, `TC-AS-V3-005`, `TC-AS-V3-006`, `TC-AS-V3-007`, `TC-AS-V3-008`, `TC-AS-V3-009`, `TC-AS-V3-010`, `TC-AS-V3-011`, `TC-AS-V3-012` *(failed)*, `TC-AS-V3-013`, `TC-AS-V3-014`, `TC-AS-V3-015` *(failed)*, `TC-CH-001` *(failed)*, `TC-CH-002`, `TC-CH-003`, `TC-CH-004`, `TC-CH-005`, `TC-CH-006` *(failed)*, `TC-CH-007`, `TC-CH-008`, `TC-CH-009`, `TC-CH-010`, `TC-CH-011`, `TC-CH-012`, `TC-CH-013`, `TC-CH-014`, `TC-CH-015`, `TC-CH-016` *(failed)*, `TC-CH-017`, `TC-CH-V3-001`, `TC-CH-V3-002`, `TC-CH-V3-003`, `TC-CH-V3-004` *(failed)*, `TC-CH-V3-005`, `TC-CH-V3-006` *(failed)*, `TC-CH-V3-007`, `TC-CH-V3-008`, `TC-CH-V3-009`, `TC-CH-V3-010`, `TC-CH-V3-011`, `TC-CH-V3-012`, `TC-CH-V3-013`, `TC-CH-V3-014`, `TC-CH-V3-015`, `TC-CH-V3-016`, `TC-CH-V3-017`, `TC-CH-V3-018` *(failed)*, `TC-CH-ESH-001`, `TC-CH-ESH-002`, `TC-CH-ESH-003`, `TC-CH-ESH-004`, `TC-CH-ESH-005`, `TC-CH-ESH-006`, `TC-CH-ESH-007`, `TC-ER-001` *(failed)*, `TC-ER-002`, `TC-ER-003`, `TC-ER-004`, `TC-ER-005`, `TC-ER-006`, `TC-ER-007`, `TC-ER-008`, `TC-ER-009`, `TC-ER-010`, `TC-ER-011`, `TC-ER-012`, `TC-ER-013`, `TC-ER-014`, `TC-ER-015`, `TC-ER-V3-001`, `TC-ER-V3-002`, `TC-ER-V3-003`, `TC-ER-V3-004`, `TC-ER-V3-005`, `TC-ER-V3-006`, `TC-ER-V3-007` *(failed)*, `TC-ER-V3-008` *(failed)*, `TC-ER-V3-009`, `TC-ER-V3-010`, `TC-ER-V3-011`, `TC-ER-V3-012`, `TC-ER-V3-013`, `TC-RA-001` *(failed)*, `TC-RA-002`, `TC-RA-003`, `TC-RA-004` *(failed)*, `TC-RA-005`, `TC-RA-006`, `TC-RA-007`, `TC-RA-008`, `TC-RA-009`, `TC-RA-010`, `TC-RA-011`, `TC-RA-012`, `TC-RA-013`, `TC-RA-014`, `TC-RA-015`, `TC-RA-V3-001`, `TC-RA-V3-002`, `TC-RA-V3-003`, `TC-RA-V3-004`, `TC-RA-V3-005`, `TC-RA-V3-006`, `TC-RA-V3-007` *(failed)*, `TC-RA-V3-008`, `TC-RA-V3-009`, `TC-RA-V3-010`, `TC-RA-V3-011`, `TC-RA-V3-012`, `TC-RA-V3-013`, `TC-OT-001` *(failed)*, `TC-OT-002`, `TC-OT-003`, `TC-OT-004`, `TC-OT-005`, `TC-OT-006`, `TC-OT-007`, `TC-OT-008`, `TC-OT-009`, `TC-OT-010`, `TC-OT-011`, `TC-OT-012`, `TC-OT-013`, `TC-OT-014`, `TC-OT-015`, `TC-OT-016`, `TC-OT-V3-001`, `TC-OT-V3-002`, `TC-OT-V3-003`, `TC-OT-V3-004`, `TC-OT-V3-005`, `TC-OT-V3-006` *(failed)*, `TC-OT-V3-007` *(failed)*, `TC-OT-V3-008`, `TC-OT-V3-009`, `TC-OT-V3-010`, `TC-OT-V3-011`, `TC-OT-V3-012` *(failed)*, `TC-MR-001` *(failed)*, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-006`, `TC-MR-007`, `TC-MR-008` *(failed)*, `TC-MR-009`, `TC-MR-010`, `TC-MR-011`, `TC-MR-012`, `TC-MR-013`, `TC-MR-014`, `TC-MR-V3-001`, `TC-MR-V3-002`, `TC-MR-V3-003`, `TC-MR-V3-004`, `TC-MR-V3-005`, `TC-MR-V3-006`, `TC-MR-V3-007` *(failed)*, `TC-MR-V3-008` *(failed)*, `TC-MR-V3-009`, `TC-MR-V3-010`, `TC-MR-V3-011`, `TC-MR-V3-012`, `TC-MR-V3-013`, `TC-AR-001` *(failed)*, `TC-AR-002`, `TC-AR-003`, `TC-AR-004`, `TC-AR-005`, `TC-AR-006`, `TC-AR-007`, `TC-AR-008`, `TC-AR-009`, `TC-AR-V3-001`, `TC-AR-V3-002`, `TC-AR-V3-003`, `TC-AR-V3-004`, `TC-AR-V3-005`, `TC-AR-V3-006`, `TC-AR-V3-007`, `TC-AR-V3-008` *(failed)*, `TC-AR-V3-009`, `TC-AR-V3-010`, `TC-AR-V3-011`, `TC-AR-V3-012`, `TC-AR-V3-013`
- **🔁 Still Failing (0):** None

#### Failed Test Cases List (`2026-12-14 10:09:56`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-WS-V3-006` | Attendance | 01 Work Shifts | WorkShifts main list table header displays exact title "Workshifts List" and renders exac… | Error: expect(locator).toContainText(expected) failed |
| 3 | `TC-WS-V3-012` | Attendance | 01 Work Shifts | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-WS-V3-017` | Attendance | 01 Work Shifts | Create Work Shift prevents double-submit on slow POST, preserves typed data on HTTP 400, … | Test timeout of 60000ms exceeded. |
| 5 | `TC-MA-001` | Attendance | 02 Manual Attendance | Page displays title "Manual Attendance", filters, and employee attendance table [Checklis… | Error: expect(locator).toBeVisible() failed |
| 6 | `TC-MA-V3-006` | Attendance | 02 Manual Attendance | Filter section is minimized (collapsed) by default on first page load and expands on clic… | Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance |
| 7 | `TC-MA-V3-007` | Attendance | 02 Manual Attendance | Manual Attendance table header displays exact title "Manual Attendance List" and renders … | Error: expect(locator).toContainText(expected) failed |
| 8 | `TC-MA-V3-012` | Attendance | 02 Manual Attendance | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 9 | `TC-MA-V3-014` | Attendance | 02 Manual Attendance | Loading spinner appears cleanly while list-employees API is pending and clears once rows … | Error: expect(locator).toBeVisible() failed |
| 10 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: expect(locator).toBeVisible() failed |
| 11 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 12 | `TC-AS-V3-015` | Attendance | 03 Attendance Settings | Edit Settings prevents double-submit, preserves values on 400 error, resets dirty fields … | Test timeout of 60000ms exceeded. |
| 13 | `TC-CH-001` | Attendance | 04 Company Holiday | Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filte… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-CH-006` | Attendance | 04 Company Holiday | Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty… | Error: expect(locator).toContainText(expected) failed |
| 15 | `TC-CH-016` | Attendance | 04 Company Holiday | Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-CH-V3-004` | Attendance | 04 Company Holiday | Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are… | Error: expect(locator).toHaveCount(expected) failed |
| 17 | `TC-CH-V3-006` | Attendance | 04 Company Holiday | Company Holiday table header displays exact title "Company Holidays List" and renders exa… | Error: expect(locator).toContainText(expected) failed |
| 18 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Test timeout of 60000ms exceeded. |
| 19 | `TC-ER-001` | Attendance | 05 Employee Regularization | Page displays "Employee Regularization Requests" heading, Filters minimized by default wi… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-ER-V3-007` | Attendance | 05 Employee Regularization | List table header strictly displays "Employee Regularization List" and renders exactly 1 … | Error: expect(locator).toContainText(expected) failed |
| 21 | `TC-ER-V3-008` | Attendance | 05 Employee Regularization | Details page displays "Employee Regularization Details" heading and exact 3 section cards… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-RA-001` | Attendance | 06 Record Attendance | Page displays "Attendance Records" heading, Filters minimized by default with expand opti… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-RA-004` | Attendance | 06 Record Attendance | Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading … | Error: expect(page).not.toHaveURL(expected) failed |
| 24 | `TC-RA-V3-007` | Attendance | 06 Record Attendance | Table card header strictly displays "Attendance Records" and renders exactly 1 visible ta… | Error: expect(locator).toContainText(expected) failed |
| 25 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-OT-V3-006` | Attendance | 07 Overtime Management | Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edi… | Error: expect(locator).toHaveCount(expected) failed |
| 27 | `TC-OT-V3-007` | Attendance | 07 Overtime Management | Table card header strictly displays "Overtime List" and renders exactly 1 visible table [… | Error: expect(locator).toContainText(expected) failed |
| 28 | `TC-OT-V3-012` | Attendance | 07 Overtime Management | Edit->Create zero stale state leak, form data preserved on HTTP 400, double-submit lock, … | Test timeout of 60000ms exceeded. |
| 29 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Error: expect(locator).toBeDisabled() failed |
| 31 | `TC-MR-V3-007` | Attendance | 08 My Regularization Request | Strict table card header title displays "My Regularization Request List" with exactly 1 v… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-MR-V3-008` | Attendance | 08 My Regularization Request | Details page displays "Regularization Request Details" heading and all 3 section cards fo… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-AR-001` | Attendance | 09 Attendance Reports | Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report car… | Error: expect(locator).toBeVisible() failed |
| 34 | `TC-AR-V3-008` | Attendance | 09 Attendance Reports | Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exac… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-019 — `2026-12-13 16:42:47` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 16:42:47` *(Run ID: `RUN-567977` | Duration: `15m 06s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **279** Total | **275** Passed | **4** Failed | **0** Skipped | **Pass Rate: 98.6%** (-0.5% 📉 vs `BATCH-015`)

#### Feature / Module Summary (`2026-12-13 16:42:47`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 275 | 4 | 0 | **98.6%** | New | ❌ FAILED | `TC-AS-V3-012`, `TC-CH-V3-018`, `TC-MR-003`, `TC-MR-005` |

#### Sub-Module Breakdown (`2026-12-13 16:42:47`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 40 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 2 | Attendance | **02 Manual Attendance** | 33 | 33 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 3 | Attendance | **03 Attendance Settings** | 31 | 30 | 1 | 0 | **96.8%** | New | ❌ FAILED | `TC-AS-V3-012` |
| 4 | Attendance | **04 Company Holiday** | 42 | 41 | 1 | 0 | **97.6%** | New | ❌ FAILED | `TC-CH-V3-018` |
| 5 | Attendance | **05 Employee Regularization** | 28 | 28 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 6 | Attendance | **06 Record Attendance** | 28 | 28 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 7 | Attendance | **07 Overtime Management** | 28 | 28 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 8 | Attendance | **08 My Regularization Request** | 27 | 25 | 2 | 0 | **92.6%** | New | ❌ FAILED | `TC-MR-003`, `TC-MR-005` |
| 9 | Attendance | **09 Attendance Reports** | 22 | 22 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-015` @ `2026-12-13 12:07:17` → `BATCH-019` @ `2026-12-13 16:42:47`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (279):** `TC-WS-001`, `TC-WS-002`, `TC-WS-003`, `TC-WS-004`, `TC-WS-005`, `TC-WS-006`, `TC-WS-007`, `TC-WS-008`, `TC-WS-V1-001`, `TC-WS-V1-002`, `TC-WS-V1-003`, `TC-WS-V1-004`, `TC-WS-V1-005`, `TC-WS-V1-006`, `TC-WS-V1-007`, `TC-WS-V1-008`, `TC-WS-V1-009`, `TC-WS-V1-010`, `TC-WS-V1-011`, `TC-WS-V1-012`, `TC-WS-V1-013`, `TC-WS-V1-014`, `TC-WS-V3-001`, `TC-WS-V3-002`, `TC-WS-V3-003`, `TC-WS-V3-004`, `TC-WS-V3-005`, `TC-WS-V3-006`, `TC-WS-V3-007`, `TC-WS-V3-008`, `TC-WS-V3-009`, `TC-WS-V3-010`, `TC-WS-V3-011`, `TC-WS-V3-012`, `TC-WS-V3-013`, `TC-WS-V3-014`, `TC-WS-V3-015`, `TC-WS-V3-016`, `TC-WS-V3-017`, `TC-WS-V3-018`, `TC-MA-001`, `TC-MA-002`, `TC-MA-003`, `TC-MA-004`, `TC-MA-005`, `TC-MA-006`, `TC-MA-007`, `TC-MA-008`, `TC-MA-009`, `TC-MA-010`, `TC-MA-011`, `TC-MA-012`, `TC-MA-013`, `TC-MA-014`, `TC-MA-V3-001`, `TC-MA-V3-002`, `TC-MA-V3-003`, `TC-MA-V3-004`, `TC-MA-V3-005`, `TC-MA-V3-006`, `TC-MA-V3-007`, `TC-MA-V3-008`, `TC-MA-V3-009`, `TC-MA-V3-010`, `TC-MA-V3-011`, `TC-MA-V3-012`, `TC-MA-V3-013`, `TC-MA-V3-014`, `TC-MA-V3-015`, `TC-MA-V3-016`, `TC-MA-V3-017`, `TC-MA-V3-018`, `TC-MA-V3-019`, `TC-AS-001`, `TC-AS-002`, `TC-AS-003`, `TC-AS-004`, `TC-AS-005`, `TC-AS-006`, `TC-AS-007`, `TC-AS-008`, `TC-AS-009`, `TC-AS-010`, `TC-AS-011`, `TC-AS-012`, `TC-AS-013`, `TC-AS-014`, `TC-AS-015`, `TC-AS-016`, `TC-AS-V3-001`, `TC-AS-V3-002`, `TC-AS-V3-003`, `TC-AS-V3-004`, `TC-AS-V3-005`, `TC-AS-V3-006`, `TC-AS-V3-007`, `TC-AS-V3-008`, `TC-AS-V3-009`, `TC-AS-V3-010`, `TC-AS-V3-011`, `TC-AS-V3-012` *(failed)*, `TC-AS-V3-013`, `TC-AS-V3-014`, `TC-AS-V3-015`, `TC-CH-001`, `TC-CH-002`, `TC-CH-003`, `TC-CH-004`, `TC-CH-005`, `TC-CH-006`, `TC-CH-007`, `TC-CH-008`, `TC-CH-009`, `TC-CH-010`, `TC-CH-011`, `TC-CH-012`, `TC-CH-013`, `TC-CH-014`, `TC-CH-015`, `TC-CH-016`, `TC-CH-017`, `TC-CH-V3-001`, `TC-CH-V3-002`, `TC-CH-V3-003`, `TC-CH-V3-004`, `TC-CH-V3-005`, `TC-CH-V3-006`, `TC-CH-V3-007`, `TC-CH-V3-008`, `TC-CH-V3-009`, `TC-CH-V3-010`, `TC-CH-V3-011`, `TC-CH-V3-012`, `TC-CH-V3-013`, `TC-CH-V3-014`, `TC-CH-V3-015`, `TC-CH-V3-016`, `TC-CH-V3-017`, `TC-CH-V3-018` *(failed)*, `TC-CH-ESH-001`, `TC-CH-ESH-002`, `TC-CH-ESH-003`, `TC-CH-ESH-004`, `TC-CH-ESH-005`, `TC-CH-ESH-006`, `TC-CH-ESH-007`, `TC-ER-001`, `TC-ER-002`, `TC-ER-003`, `TC-ER-004`, `TC-ER-005`, `TC-ER-006`, `TC-ER-007`, `TC-ER-008`, `TC-ER-009`, `TC-ER-010`, `TC-ER-011`, `TC-ER-012`, `TC-ER-013`, `TC-ER-014`, `TC-ER-015`, `TC-ER-V3-001`, `TC-ER-V3-002`, `TC-ER-V3-003`, `TC-ER-V3-004`, `TC-ER-V3-005`, `TC-ER-V3-006`, `TC-ER-V3-007`, `TC-ER-V3-008`, `TC-ER-V3-009`, `TC-ER-V3-010`, `TC-ER-V3-011`, `TC-ER-V3-012`, `TC-ER-V3-013`, `TC-RA-001`, `TC-RA-002`, `TC-RA-003`, `TC-RA-004`, `TC-RA-005`, `TC-RA-006`, `TC-RA-007`, `TC-RA-008`, `TC-RA-009`, `TC-RA-010`, `TC-RA-011`, `TC-RA-012`, `TC-RA-013`, `TC-RA-014`, `TC-RA-015`, `TC-RA-V3-001`, `TC-RA-V3-002`, `TC-RA-V3-003`, `TC-RA-V3-004`, `TC-RA-V3-005`, `TC-RA-V3-006`, `TC-RA-V3-007`, `TC-RA-V3-008`, `TC-RA-V3-009`, `TC-RA-V3-010`, `TC-RA-V3-011`, `TC-RA-V3-012`, `TC-RA-V3-013`, `TC-OT-001`, `TC-OT-002`, `TC-OT-003`, `TC-OT-004`, `TC-OT-005`, `TC-OT-006`, `TC-OT-007`, `TC-OT-008`, `TC-OT-009`, `TC-OT-010`, `TC-OT-011`, `TC-OT-012`, `TC-OT-013`, `TC-OT-014`, `TC-OT-015`, `TC-OT-016`, `TC-OT-V3-001`, `TC-OT-V3-002`, `TC-OT-V3-003`, `TC-OT-V3-004`, `TC-OT-V3-005`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-OT-V3-008`, `TC-OT-V3-009`, `TC-OT-V3-010`, `TC-OT-V3-011`, `TC-OT-V3-012`, `TC-MR-001`, `TC-MR-002`, `TC-MR-003` *(failed)*, `TC-MR-004`, `TC-MR-005` *(failed)*, `TC-MR-006`, `TC-MR-007`, `TC-MR-008`, `TC-MR-009`, `TC-MR-010`, `TC-MR-011`, `TC-MR-012`, `TC-MR-013`, `TC-MR-014`, `TC-MR-V3-001`, `TC-MR-V3-002`, `TC-MR-V3-003`, `TC-MR-V3-004`, `TC-MR-V3-005`, `TC-MR-V3-006`, `TC-MR-V3-007`, `TC-MR-V3-008`, `TC-MR-V3-009`, `TC-MR-V3-010`, `TC-MR-V3-011`, `TC-MR-V3-012`, `TC-MR-V3-013`, `TC-AR-001`, `TC-AR-002`, `TC-AR-003`, `TC-AR-004`, `TC-AR-005`, `TC-AR-006`, `TC-AR-007`, `TC-AR-008`, `TC-AR-009`, `TC-AR-V3-001`, `TC-AR-V3-002`, `TC-AR-V3-003`, `TC-AR-V3-004`, `TC-AR-V3-005`, `TC-AR-V3-006`, `TC-AR-V3-007`, `TC-AR-V3-008`, `TC-AR-V3-009`, `TC-AR-V3-010`, `TC-AR-V3-011`, `TC-AR-V3-012`, `TC-AR-V3-013`
- **🔁 Still Failing (0):** None

#### Failed Test Cases List (`2026-12-13 16:42:47`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 2 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Error: expect(received).toBe(expected) // Object.is equality |
| 3 | `TC-MR-003` | Attendance | 08 My Regularization Request | Requested Status & Status filters load options from /utils/ and filter table via exact qu… | Test timeout of 60000ms exceeded. |
| 4 | `TC-MR-005` | Attendance | 08 My Regularization Request | Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company swi… | Test timeout of 60000ms exceeded. |

---

### 🕒 BATCH-018 — `2026-12-13 16:18:20` | `http://localhost:3011` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 16:18:20` *(Run ID: `RUN-100102` | Duration: `17m 36s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** New Architecture — Dual-Compatible 235-Test Leave Suite (Final)
- **Batch Totals:** **235** Total | **217** Passed | **18** Failed | **0** Skipped | **Pass Rate: 92.3%** (Initial Baseline)

#### Feature / Module Summary (`2026-12-13 16:18:20`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 217 | 18 | 0 | **92.3%** | Baseline | ❌ FAILED | `TC-LP-005`, `TC-SL-009`, `TC-SL-010`, `TC-SL-012`, `TC-LB-008`, `TC-ELM-011` *+12 more* |

#### Sub-Module Breakdown (`2026-12-13 16:18:20`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 30 | 1 | 0 | **96.8%** | Baseline | ❌ FAILED | `TC-LP-005` |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 26 | 3 | 0 | **89.7%** | Baseline | ❌ FAILED | `TC-SL-009`, `TC-SL-010`, `TC-SL-012` |
| 3 | Leave Management | **03 Leave Balance** | 29 | 28 | 1 | 0 | **96.6%** | Baseline | ❌ FAILED | `TC-LB-008` |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 29 | 4 | 0 | **87.9%** | Baseline | ❌ FAILED | `TC-ELM-011`, `TC-ELM-V3-002`, `TC-ELM-V3-003`, `TC-ELM-V3-006` |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 28 | 5 | 0 | **84.8%** | Baseline | ❌ FAILED | `TC-MLR-008`, `TC-MLR-010`, `TC-MLR-016`, `TC-MLR-017`, `TC-MLR-V3-001` |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 27 | 2 | 0 | **93.1%** | Baseline | ❌ FAILED | `TC-EE-007`, `TC-EE-V3-015` |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 26 | 2 | 0 | **92.9%** | Baseline | ❌ FAILED | `TC-MER-002`, `TC-MER-012` |
| 8 | Leave Management | **08 Leave Reports** | 23 | 23 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |

#### Failed Test Cases List (`2026-12-13 16:18:20`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-LP-005` | Leave Management | 01 Leave Policy | Create Leave Policy modal marks mandatory (*) vs optional (no *) fields, verifies keyboar… | Test timeout of 60000ms exceeded. |
| 2 | `TC-SL-009` | Leave Management | 02 Signatory Layers | Bulk Create Signatory Layers validates policies & layers, adds/removes/re-adds Layer 2, a… | Error: expect(locator).toBeVisible() failed |
| 3 | `TC-SL-010` | Leave Management | 02 Signatory Layers | Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit moda… | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-SL-012` | Leave Management | 02 Signatory Layers | Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Ass… | Error: expect(page).toHaveURL(expected) failed |
| 5 | `TC-LB-008` | Leave Management | 03 Leave Balance | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carr… | Error: expect(locator).toContainText(expected) failed |
| 6 | `TC-ELM-011` | Leave Management | 04 Employee Leave Management | Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /70… | Error: expect(locator).toBeVisible() failed |
| 7 | `TC-ELM-V3-002` | Leave Management | 04 Employee Leave Management | HTTP 500 on fetch, HTTP 400 on create/update/bulk-action, and network abort stay crash-fr… | Error: expect(locator).toBeVisible() failed |
| 8 | `TC-ELM-V3-003` | Leave Management | 04 Employee Leave Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 9 | `TC-ELM-V3-006` | Leave Management | 04 Employee Leave Management | Read-only user (employee-leave-management: view=true only) sees list & details while Crea… | Error: expect(locator).toBeVisible() failed |
| 10 | `TC-MLR-008` | Leave Management | 05 My Leave Requests | My Requests table displays all 7 columns, search placeholder ("search by leave policy typ… | Error: expect(locator).toContainText(expected) failed |
| 11 | `TC-MLR-010` | Leave Management | 05 My Leave Requests | Details page image attachment opens lightbox preview modal with Download Original link an… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-MLR-016` | Leave Management | 05 My Leave Requests | Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG on Apply, remov… | Test timeout of 60000ms exceeded. |
| 13 | `TC-MLR-017` | Leave Management | 05 My Leave Requests | Cross-Year Leave Split Preview (spans_multiple_years: true) displays per-year day split l… | Error: expect(locator).toContainText(expected) failed |
| 14 | `TC-MLR-V3-001` | Leave Management | 05 My Leave Requests | Empty requests list (results: []) renders clean empty-state message without crashing [Che… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-EE-007` | Leave Management | 06 Employee Encashment Management | Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Orig… | Error: Expected column "Request ID" |
| 16 | `TC-EE-V3-015` | Leave Management | 06 Employee Encashment Management | Invalid Encashment ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefu… | Error: expect(received).toBe(expected) // Object.is equality |
| 17 | `TC-MER-002` | Leave Management | 07 My Encashment Requests | Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View R… | Error: expect(locator).toBeDisabled() failed |
| 18 | `TC-MER-012` | Leave Management | 07 My Encashment Requests | Exhausted annual encashment quota (requests_remaining=0) and zero max_encashable_days bot… | Error: expect(locator).toBeDisabled() failed |

---

### 🕒 BATCH-017 — `2026-12-13 15:44:22` | `http://localhost:3010` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 15:44:22` *(Run ID: `RUN-062499` | Duration: `11m 52s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** Old Stable Baseline — Dual-Compatible 235-Test Leave Suite
- **Batch Totals:** **235** Total | **233** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.1%** (0.0% ➖ vs `BATCH-013`)

#### Feature / Module Summary (`2026-12-13 15:44:22`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 233 | 2 | 0 | **99.1%** | 0.0% ➖ | ❌ FAILED | `TC-SL-008`, `TC-SL-V3-010` |

#### Sub-Module Breakdown (`2026-12-13 15:44:22`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 31 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 27 | 2 | 0 | **93.1%** | -3.5% 📉 | ❌ FAILED | `TC-SL-008`, `TC-SL-V3-010` |
| 3 | Leave Management | **03 Leave Balance** | 29 | 29 | 0 | 0 | **100.0%** | +3.4% 📈 | ✅ PASSED | None |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 29 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 8 | Leave Management | **08 Leave Reports** | 23 | 23 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-013` @ `2026-12-13 10:35:45` → `BATCH-017` @ `2026-12-13 15:44:22`)

- **✅ Newly Fixed (1):** `TC-LB-006`
- **🚨 New Regressions (1):** `TC-SL-008`
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (1):** `TC-SL-V3-010`

#### Failed Test Cases List (`2026-12-13 15:44:22`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-SL-008` | Leave Management | 02 Signatory Layers | Create Signatory Layer modal checks mandatory (*) vs optional labels, remote employee_sea… | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: Responsive horizontal overflow on Mobile Small (360x800 Android): 203px |

---

### 🕒 BATCH-016 — `2026-12-13 12:24:52` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 12:24:52` *(Run ID: `RUN-092876` | Duration: `55m 36s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08)
- **Batch Totals:** **235** Total | **108** Passed | **127** Failed | **0** Skipped | **Pass Rate: 46.0%** (+0.5% 📈 vs `BATCH-014`)

#### Feature / Module Summary (`2026-12-13 12:24:52`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 108 | 127 | 0 | **46.0%** | +0.5% 📈 | ❌ FAILED | `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-015` *+121 more* |

#### Sub-Module Breakdown (`2026-12-13 12:24:52`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 22 | 9 | 0 | **71.0%** | +3.3% 📈 | ❌ FAILED | `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-015` *+3 more* |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 4 | 25 | 0 | **13.8%** | 0.0% ➖ | ❌ FAILED | `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006` *+19 more* |
| 3 | Leave Management | **03 Leave Balance** | 29 | 13 | 16 | 0 | **44.8%** | 0.0% ➖ | ❌ FAILED | `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008` *+10 more* |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 18 | 15 | 0 | **54.5%** | 0.0% ➖ | ❌ FAILED | `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011` *+9 more* |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 11 | 22 | 0 | **33.3%** | 0.0% ➖ | ❌ FAILED | `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009` *+16 more* |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 10 | 19 | 0 | **34.5%** | 0.0% ➖ | ❌ FAILED | `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009` *+13 more* |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 10 | 18 | 0 | **35.7%** | 0.0% ➖ | ❌ FAILED | `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008` *+12 more* |
| 8 | Leave Management | **08 Leave Reports** | 23 | 20 | 3 | 0 | **87.0%** | 0.0% ➖ | ❌ FAILED | `TC-LR-001`, `TC-LR-005`, `TC-LR-V3-003` |

#### Efficiency Delta vs. Previous Batch (`BATCH-014` @ `2026-12-13 11:21:57` → `BATCH-016` @ `2026-12-13 12:24:52`)

- **✅ Newly Fixed (1):** `TC-LP-005`
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (127):** `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-015`, `TC-LP-V3-002`, `TC-LP-V3-007`, `TC-LP-V3-009`, `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006`, `TC-SL-007`, `TC-SL-008`, `TC-SL-009`, `TC-SL-010`, `TC-SL-011`, `TC-SL-012`, `TC-SL-013`, `TC-SL-V3-002`, `TC-SL-V3-003`, `TC-SL-V3-006`, `TC-SL-V3-008`, `TC-SL-V3-009`, `TC-SL-V3-010`, `TC-SL-V3-011`, `TC-SL-V3-012`, `TC-SL-V3-013`, `TC-SL-V3-014`, `TC-SL-V3-015`, `TC-SL-V3-016`, `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008`, `TC-LB-010`, `TC-LB-011`, `TC-LB-012`, `TC-LB-013`, `TC-LB-V3-003`, `TC-LB-V3-007`, `TC-LB-V3-008`, `TC-LB-V3-014`, `TC-LB-V3-015`, `TC-LB-V3-016`, `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011`, `TC-ELM-012`, `TC-ELM-013`, `TC-ELM-014`, `TC-ELM-015`, `TC-ELM-016`, `TC-ELM-V3-003`, `TC-ELM-V3-008`, `TC-ELM-V3-014`, `TC-ELM-V3-015`, `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009`, `TC-MLR-010`, `TC-MLR-011`, `TC-MLR-012`, `TC-MLR-013`, `TC-MLR-014`, `TC-MLR-015`, `TC-MLR-016`, `TC-MLR-017`, `TC-MLR-V3-002`, `TC-MLR-V3-003`, `TC-MLR-V3-007`, `TC-MLR-V3-008`, `TC-MLR-V3-009`, `TC-MLR-V3-014`, `TC-MLR-V3-015`, `TC-MLR-V3-016`, `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009`, `TC-EE-010`, `TC-EE-011`, `TC-EE-012`, `TC-EE-013`, `TC-EE-V3-003`, `TC-EE-V3-006`, `TC-EE-V3-007`, `TC-EE-V3-008`, `TC-EE-V3-009`, `TC-EE-V3-013`, `TC-EE-V3-014`, `TC-EE-V3-015`, `TC-EE-V3-016`, `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008`, `TC-MER-009`, `TC-MER-010`, `TC-MER-011`, `TC-MER-012`, `TC-MER-V3-003`, `TC-MER-V3-006`, `TC-MER-V3-007`, `TC-MER-V3-008`, `TC-MER-V3-009`, `TC-MER-V3-013`, `TC-MER-V3-014`, `TC-MER-V3-016`, `TC-LR-001`, `TC-LR-005`, `TC-LR-V3-003`

#### Failed Test Cases List (`2026-12-13 12:24:52`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-LP-001` | Leave Management | 01 Leave Policy | Page displays "Leave Policies" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-LP-007` | Leave Management | 01 Leave Policy | Create Leave Policy mutual exclusivity & Earned Leave conditional fields submit exact acc… | Test timeout of 60000ms exceeded. |
| 3 | `TC-LP-008` | Leave Management | 01 Leave Policy | Approval Workflow Configuration toggles Line Manager & Department Lead with Skip options … | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-LP-013` | Leave Management | 01 Leave Policy | Details page Actions -> Record Audit History and Delete (Cancel aborts, Confirm deletes &… | Test timeout of 60000ms exceeded. |
| 5 | `TC-LP-014` | Leave Management | 01 Leave Policy | Create Leave Policy blocks max_earned_leave_balance === 0 client-side without calling POS… | Test timeout of 60000ms exceeded. |
| 6 | `TC-LP-015` | Leave Management | 01 Leave Policy | Edit Leave Policy enforces Earned/Special mutual exclusion, blocks max_earned_leave_balan… | Error: expect(locator).toBeChecked() failed |
| 7 | `TC-LP-V3-002` | Leave Management | 01 Leave Policy | HTTP 500 on fetch, HTTP 400 on create/update, HTTP 500 on delete, and network abort stay … | Test timeout of 60000ms exceeded. |
| 8 | `TC-LP-V3-007` | Leave Management | 01 Leave Policy | Table card header strictly displays "Leave Policies" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 9 | `TC-LP-V3-009` | Leave Management | 01 Leave Policy | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate P… | Test timeout of 60000ms exceeded. |
| 10 | `TC-SL-001` | Leave Management | 02 Signatory Layers | Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and… | Error: expect(locator).toBeVisible() failed |
| 11 | `TC-SL-002` | Leave Management | 02 Signatory Layers | Step 1 Companies search ("Search by company name"), pagination (Page 2), and rows-per-pag… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-SL-003` | Leave Management | 02 Signatory Layers | Step 1 -> Step 2 drill-down (row click & "View Locations") hits GET /fetch-locations/?com… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-SL-004` | Leave Management | 02 Signatory Layers | Step 2 -> Step 3 drill-down hits GET /fetch-leave-types/, renders "Leave Types & Approval… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-SL-005` | Leave Management | 02 Signatory Layers | Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state ("… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-SL-006` | Leave Management | 02 Signatory Layers | Clicking signatory chip or "+1 more" badge opens SignatoryListModal with 5-column employe… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-SL-007` | Leave Management | 02 Signatory Layers | Feature Audit History opens modal, hits GET /leave-signatory-layers/model-history/, suppo… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-SL-008` | Leave Management | 02 Signatory Layers | Create Signatory Layer modal checks mandatory (*) vs optional labels, remote employee_sea… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-SL-009` | Leave Management | 02 Signatory Layers | Bulk Create Signatory Layers validates policies & layers, adds/removes/re-adds Layer 2, a… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-SL-010` | Leave Management | 02 Signatory Layers | Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit moda… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-SL-011` | Leave Management | 02 Signatory Layers | Step 3 Row Actions -> Record Audit History hits GET /201/history/ and Delete modal cancel… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-SL-012` | Leave Management | 02 Signatory Layers | Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Ass… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-SL-013` | Leave Management | 02 Signatory Layers | Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-SL-V3-002` | Leave Management | 02 Signatory Layers | HTTP 500 on fetch-companies/fetch-leave-types, HTTP 400 on create/bulk-create/update, and… | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-SL-V3-003` | Leave Management | 02 Signatory Layers | Loading spinners appear cleanly while Step 1 list, Step 3 leave types, policy layers, and… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-SL-V3-006` | Leave Management | 02 Signatory Layers | Read-only user (leave-signatory-layers: view=true only) drills down to Step 3 & Details w… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-SL-V3-008` | Leave Management | 02 Signatory Layers | Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents d… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-SL-V3-009` | Leave Management | 02 Signatory Layers | Hard Reload preserves Step 3 URL context, Browser Back returns Step 3 -> Step 2 -> Step 1… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-SL-V3-011` | Leave Management | 02 Signatory Layers | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-SL-V3-012` | Leave Management | 02 Signatory Layers | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-SL-V3-013` | Leave Management | 02 Signatory Layers | Zero critical console or runtime errors across full Signatory Layers 3-step drill-down, m… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-SL-V3-014` | Leave Management | 02 Signatory Layers | Mutation Error Resilience — HTTP 400 on Edit PATCH /201/update/ and HTTP 500 on Delete /2… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-SL-V3-015` | Leave Management | 02 Signatory Layers | Invalid Signatory Layer ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gr… | Test timeout of 60000ms exceeded. |
| 34 | `TC-SL-V3-016` | Leave Management | 02 Signatory Layers | Security & Special Character Search Safety — XSS/quote/Bengali queries at Step 1 & Step 2… | Test timeout of 60000ms exceeded. |
| 35 | `TC-LB-001` | Leave Management | 03 Leave Balance | Page displays "Leave Balances" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 36 | `TC-LB-003` | Leave Management | 03 Leave Balance | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (… | Error: expect(locator).toBeVisible() failed |
| 37 | `TC-LB-005` | Leave Management | 03 Leave Balance | Create Leave Balance verifies mandatory (*) vs optional labels, min="0" bounds, keyboard … | Error: expect(locator).toHaveAttribute(expected) failed |
| 38 | `TC-LB-006` | Leave Management | 03 Leave Balance | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cl… | Error: expect(locator).toContainText(expected) failed |
| 39 | `TC-LB-007` | Leave Management | 03 Leave Balance | Table renders all 10 columns, metric badges, search placeholder ("Search by employee id, … | Error: expect(locator).toBeVisible() failed |
| 40 | `TC-LB-008` | Leave Management | 03 Leave Balance | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carr… | Error: expect(locator).toContainText(expected) failed |
| 41 | `TC-LB-010` | Leave Management | 03 Leave Balance | Clicking a balance row navigates to Details (/301), displays Overview, Annual Entitlement… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-LB-011` | Leave Management | 03 Leave Balance | Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updated … | Test timeout of 60000ms exceeded. |
| 43 | `TC-LB-012` | Leave Management | 03 Leave Balance | Details page Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST … | Test timeout of 60000ms exceeded. |
| 44 | `TC-LB-013` | Leave Management | 03 Leave Balance | Earned Leave Balance Details (/302) displays "Earned This Year" metric and clean empty st… | Error: expect(locator).toBeVisible() failed |
| 45 | `TC-LB-V3-003` | Leave Management | 03 Leave Balance | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 46 | `TC-LB-V3-007` | Leave Management | 03 Leave Balance | Table card header strictly displays "Employee Leave Balances" and renders exactly 1 visib… | Error: expect(locator).toContainText(expected) failed |
| 47 | `TC-LB-V3-008` | Leave Management | 03 Leave Balance | Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents … | Test timeout of 60000ms exceeded. |
| 48 | `TC-LB-V3-014` | Leave Management | 03 Leave Balance | Mutation Error Resilience — HTTP 400 on Edit PATCH /301/update/ preserves typed values an… | Test timeout of 60000ms exceeded. |
| 49 | `TC-LB-V3-015` | Leave Management | 03 Leave Balance | Invalid Leave Balance ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 50 | `TC-LB-V3-016` | Leave Management | 03 Leave Balance | Security & Special Character Search Safety — XSS/quote/Bengali search queries execute saf… | Test timeout of 60000ms exceeded. |
| 51 | `TC-ELM-001` | Leave Management | 04 Employee Leave Management | Page displays "Leave Management" heading, Filters starts minimized by default, and hits i… | Error: expect(locator).toBeVisible() failed |
| 52 | `TC-ELM-003` | Leave Management | 04 Employee Leave Management | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query par… | Error: expect(locator).toBeVisible() failed |
| 53 | `TC-ELM-007` | Leave Management | 04 Employee Leave Management | Export Leave Request Summary supports Specific Date mode AND Date Range + Leave Status + … | Test timeout of 60000ms exceeded. |
| 54 | `TC-ELM-008` | Leave Management | 04 Employee Leave Management | Table displays all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per… | Error: expect(locator).toContainText(expected) failed |
| 55 | `TC-ELM-010` | Leave Management | 04 Employee Leave Management | Clicking a leave request row opens Details (/701), renders Employee Details, Leave Detail… | Error: expect(page).toHaveURL(expected) failed |
| 56 | `TC-ELM-011` | Leave Management | 04 Employee Leave Management | Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /70… | Error: expect(locator).toBeVisible() failed |
| 57 | `TC-ELM-012` | Leave Management | 04 Employee Leave Management | Details page Signatory Approvals modal opens multi-layer flow, requires comment for Rejec… | Error: expect(locator).toContainText(expected) failed |
| 58 | `TC-ELM-013` | Leave Management | 04 Employee Leave Management | Details page Actions -> Edit opens pre-filled Edit Leave Request modal (with preview excl… | Test timeout of 60000ms exceeded. |
| 59 | `TC-ELM-014` | Leave Management | 04 Employee Leave Management | Details page Actions -> Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/), Expor… | Test timeout of 60000ms exceeded. |
| 60 | `TC-ELM-015` | Leave Management | 04 Employee Leave Management | Details page Back button returns to list preserving company context and non-editable/non-… | Error: expect(locator).toBeVisible() failed |
| 61 | `TC-ELM-016` | Leave Management | 04 Employee Leave Management | Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG in Create modal… | Test timeout of 60000ms exceeded. |
| 62 | `TC-ELM-V3-003` | Leave Management | 04 Employee Leave Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 63 | `TC-ELM-V3-008` | Leave Management | 04 Employee Leave Management | Create Leave Request preserves typed Reason on HTTP 400 and double-submit lock prevents d… | Test timeout of 60000ms exceeded. |
| 64 | `TC-ELM-V3-014` | Leave Management | 04 Employee Leave Management | Mutation Error Resilience — HTTP 400 on Edit PATCH /701/update/ preserves typed Reason an… | Test timeout of 60000ms exceeded. |
| 65 | `TC-ELM-V3-015` | Leave Management | 04 Employee Leave Management | Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 66 | `TC-MLR-001` | Leave Management | 05 My Leave Requests | Page displays "My Leave Requests" heading, 2 tabs ("My Requests" active & "Leave Balance"… | Error: expect(locator).toBeVisible() failed |
| 67 | `TC-MLR-003` | Leave Management | 05 My Leave Requests | Leave Policy, Status, Start Date, and End Date filters pass exact query params; Reset, co… | Error: expect(locator).toBeVisible() failed |
| 68 | `TC-MLR-006` | Leave Management | 05 My Leave Requests | Apply for Leave modal verifies mandatory (*) vs optional labels, whitespace Reason lock, … | Error: expect(locator).toBeVisible() failed |
| 69 | `TC-MLR-007` | Leave Management | 05 My Leave Requests | Apply for Leave modal blocks submission when leave-request-preview returns can_submit=fal… | Error: expect(locator).toBeVisible() failed |
| 70 | `TC-MLR-008` | Leave Management | 05 My Leave Requests | My Requests table displays all 7 columns, search placeholder ("search by leave policy typ… | Error: expect(locator).toContainText(expected) failed |
| 71 | `TC-MLR-009` | Leave Management | 05 My Leave Requests | Clicking a request row opens Details (/801), displays 4 KPI tiles, "Leave Specifications"… | Error: expect(locator).toBeVisible() failed |
| 72 | `TC-MLR-010` | Leave Management | 05 My Leave Requests | Details page image attachment opens lightbox preview modal with Download Original link an… | Error: expect(locator).toBeVisible() failed |
| 73 | `TC-MLR-011` | Leave Management | 05 My Leave Requests | Details page Signatory Approvals opens multi-layer flow modal with workflow summary and c… | Error: expect(locator).toContainText(expected) failed |
| 74 | `TC-MLR-012` | Leave Management | 05 My Leave Requests | Details page Actions -> Edit opens pre-filled "Edit Leave Request #801" modal (with leave… | Test timeout of 60000ms exceeded. |
| 75 | `TC-MLR-013` | Leave Management | 05 My Leave Requests | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /801/cancel/) and Export P… | Test timeout of 60000ms exceeded. |
| 76 | `TC-MLR-014` | Leave Management | 05 My Leave Requests | Details page for completed request (/802) without terms/docs hides optional cards & Edit/… | Error: expect(locator).toBeVisible() failed |
| 77 | `TC-MLR-015` | Leave Management | 05 My Leave Requests | Backdated Leave Policy Lock (allow_previous_date: false) disables past dates in calendar … | Error: expect(locator).toBeVisible() failed |
| 78 | `TC-MLR-016` | Leave Management | 05 My Leave Requests | Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG on Apply, remov… | Error: expect(locator).toBeVisible() failed |
| 79 | `TC-MLR-017` | Leave Management | 05 My Leave Requests | Cross-Year Leave Split Preview (spans_multiple_years: true) displays per-year day split l… | Error: expect(locator).toBeVisible() failed |
| 80 | `TC-MLR-V3-002` | Leave Management | 05 My Leave Requests | HTTP 500 on fetch/leave-balance and network abort stay crash-free without white screen [C… | Error: expect(locator).toBeVisible() failed |
| 81 | `TC-MLR-V3-003` | Leave Management | 05 My Leave Requests | Loading spinners appear cleanly while list, balance tab, and details API calls are pendin… | Error: expect(locator).toBeVisible() failed |
| 82 | `TC-MLR-V3-007` | Leave Management | 05 My Leave Requests | Table card header strictly displays "Leave Requests" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 83 | `TC-MLR-V3-008` | Leave Management | 05 My Leave Requests | Apply for Leave modal preserves typed Reason on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 84 | `TC-MLR-V3-009` | Leave Management | 05 My Leave Requests | Filter resets Page 2 to Page 1, Hard Reload preserves active tab & list, and Browser Back… | Test timeout of 60000ms exceeded. |
| 85 | `TC-MLR-V3-014` | Leave Management | 05 My Leave Requests | Mutation Error Resilience — HTTP 400 on Edit PATCH /801/update/ preserves typed Reason an… | Test timeout of 60000ms exceeded. |
| 86 | `TC-MLR-V3-015` | Leave Management | 05 My Leave Requests | Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 87 | `TC-MLR-V3-016` | Leave Management | 05 My Leave Requests | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Leave Reaso… | Error: expect(locator).toBeVisible() failed |
| 88 | `TC-EE-001` | Leave Management | 06 Employee Encashment Management | Page displays "Employee Encashment Management" heading, Filters starts minimized by defau… | Error: expect(locator).toBeVisible() failed |
| 89 | `TC-EE-003` | Leave Management | 06 Employee Encashment Management | Employee, Status, and Year filters pass exact query params; Reset, collapsed chip (x), an… | Error: expect(locator).toBeVisible() failed |
| 90 | `TC-EE-005` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment checks mandatory (*) vs optional labels, zero/negative/max day… | Error: expect(locator).toBeVisible() failed |
| 91 | `TC-EE-006` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request locks form & disables submit when employee is policy-i… | Error: expect(locator).toBeVisible() failed |
| 92 | `TC-EE-007` | Leave Management | 06 Employee Encashment Management | Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Orig… | Error: Expected column "Request ID" |
| 93 | `TC-EE-009` | Leave Management | 06 Employee Encashment Management | Clicking a row opens Details (/601), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 94 | `TC-EE-010` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #601" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 95 | `TC-EE-011` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Submit hits POST /601/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 96 | `TC-EE-012` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /601/cancel/) and Record A… | Error: expect(locator).toBeVisible() failed |
| 97 | `TC-EE-013` | Leave Management | 06 Employee Encashment Management | Finalized Details (/602) with can_edit=false, can_submit=false, can_cancel=false hides wo… | Error: expect(locator).toBeVisible() failed |
| 98 | `TC-EE-V3-003` | Leave Management | 06 Employee Encashment Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 99 | `TC-EE-V3-006` | Leave Management | 06 Employee Encashment Management | Read-only user (hr-encashment: view=true only) sees list & details while Create Encashmen… | Error: expect(locator).toBeVisible() failed |
| 100 | `TC-EE-V3-007` | Leave Management | 06 Employee Encashment Management | List view renders single visible table with expected "Employee Encashment Management" hea… | Error: expect(locator).toBeVisible() failed |
| 101 | `TC-EE-V3-008` | Leave Management | 06 Employee Encashment Management | Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 102 | `TC-EE-V3-009` | Leave Management | 06 Employee Encashment Management | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns clea… | Test timeout of 60000ms exceeded. |
| 103 | `TC-EE-V3-013` | Leave Management | 06 Employee Encashment Management | Zero critical console or runtime errors across Employee Encashment list, filters, modals,… | Error: expect(locator).toBeVisible() failed |
| 104 | `TC-EE-V3-014` | Leave Management | 06 Employee Encashment Management | Mutation Error Resilience — HTTP 400 on Edit PATCH /601/update/ preserves typed remarks a… | Error: expect(locator).toBeVisible() failed |
| 105 | `TC-EE-V3-015` | Leave Management | 06 Employee Encashment Management | Invalid Encashment ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefu… | Test timeout of 60000ms exceeded. |
| 106 | `TC-EE-V3-016` | Leave Management | 06 Employee Encashment Management | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Remarks sub… | Error: expect(locator).toBeVisible() failed |
| 107 | `TC-MER-001` | Leave Management | 07 My Encashment Requests | Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligibl… | Error: expect(locator).toBeVisible() failed |
| 108 | `TC-MER-002` | Leave Management | 07 My Encashment Requests | Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View R… | Error: expect(locator).toBeDisabled() failed |
| 109 | `TC-MER-003` | Leave Management | 07 My Encashment Requests | Status and Year filters pass exact query params; Reset lifecycle and collapsed filter chi… | Error: expect(locator).toBeVisible() failed |
| 110 | `TC-MER-004` | Leave Management | 07 My Encashment Requests | Request Leave Encashment modal verifies mandatory (*) vs optional labels, zero/negative/m… | Error: expect(locator).toBeVisible() failed |
| 111 | `TC-MER-007` | Leave Management | 07 My Encashment Requests | Clicking a row opens Details (/901), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 112 | `TC-MER-008` | Leave Management | 07 My Encashment Requests | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #901" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 113 | `TC-MER-009` | Leave Management | 07 My Encashment Requests | Details page Actions -> Submit hits POST /901/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 114 | `TC-MER-010` | Leave Management | 07 My Encashment Requests | Details page Actions -> Cancel Request cancels cleanly on dismiss and hits PATCH /901/can… | Error: expect(locator).toBeVisible() failed |
| 115 | `TC-MER-011` | Leave Management | 07 My Encashment Requests | Finalized Details (/902) with can_edit/can_submit/can_cancel=false hides workflow mutatio… | Error: expect(locator).toBeVisible() failed |
| 116 | `TC-MER-012` | Leave Management | 07 My Encashment Requests | Exhausted annual encashment quota (requests_remaining=0) and zero max_encashable_days bot… | Error: expect(locator).toBeDisabled() failed |
| 117 | `TC-MER-V3-003` | Leave Management | 07 My Encashment Requests | Loading spinners appear cleanly while banner, list, and details API calls are pending and… | Error: expect(locator).toBeVisible() failed |
| 118 | `TC-MER-V3-006` | Leave Management | 07 My Encashment Requests | Read-only user (employee-encashment: view=true only) sees list & details while Request En… | Error: expect(locator).toBeVisible() failed |
| 119 | `TC-MER-V3-007` | Leave Management | 07 My Encashment Requests | List view renders single visible table under "My Encashment Requests" heading [Checklist … | Error: expect(locator).toBeVisible() failed |
| 120 | `TC-MER-V3-008` | Leave Management | 07 My Encashment Requests | Create modal preserves entered Days & Comments on HTTP 400 and double-submit lock prevent… | Error: expect(locator).toBeVisible() failed |
| 121 | `TC-MER-V3-009` | Leave Management | 07 My Encashment Requests | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns clea… | Test timeout of 60000ms exceeded. |
| 122 | `TC-MER-V3-013` | Leave Management | 07 My Encashment Requests | Zero critical console or runtime errors across My Encashment Requests banner, filters, mo… | Error: expect(locator).toBeVisible() failed |
| 123 | `TC-MER-V3-014` | Leave Management | 07 My Encashment Requests | Mutation Error Resilience — HTTP 400 on Edit PATCH /901/update/ preserves typed remarks a… | Error: expect(locator).toBeVisible() failed |
| 124 | `TC-MER-V3-016` | Leave Management | 07 My Encashment Requests | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Employee Re… | Error: expect(locator).toBeVisible() failed |
| 125 | `TC-LR-001` | Leave Management | 08 Leave Reports | Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hit… | Error: expect(locator).toBeVisible() failed |
| 126 | `TC-LR-005` | Leave Management | 08 Leave Reports | Report Filters start minimized inside ReportHub, expand on click, apply Location/Departme… | Error: expect(locator).toBeVisible() failed |
| 127 | `TC-LR-V3-003` | Leave Management | 08 Leave Reports | Loading spinners appear cleanly while catalogue and preview API calls are pending and cle… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-015 — `2026-12-13 12:07:17` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 12:07:17` *(Run ID: `RUN-037281` | Duration: `12m 02s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08)
- **Batch Totals:** **235** Total | **233** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.1%** (-0.2% 📉 vs `BATCH-009`)

#### Feature / Module Summary (`2026-12-13 12:07:17`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 233 | 2 | 0 | **99.1%** | New | ❌ FAILED | `TC-SL-V3-010`, `TC-MER-V3-009` |

#### Sub-Module Breakdown (`2026-12-13 12:07:17`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 31 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 28 | 1 | 0 | **96.6%** | New | ❌ FAILED | `TC-SL-V3-010` |
| 3 | Leave Management | **03 Leave Balance** | 29 | 29 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 33 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 33 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 29 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 27 | 1 | 0 | **96.4%** | New | ❌ FAILED | `TC-MER-V3-009` |
| 8 | Leave Management | **08 Leave Reports** | 23 | 23 | 0 | 0 | **100.0%** | New | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-009` @ `2026-12-06 17:44:19` → `BATCH-015` @ `2026-12-13 12:07:17`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (235):** `TC-LP-001`, `TC-LP-002`, `TC-LP-003`, `TC-LP-004`, `TC-LP-005`, `TC-LP-006`, `TC-LP-007`, `TC-LP-008`, `TC-LP-009`, `TC-LP-010`, `TC-LP-011`, `TC-LP-012`, `TC-LP-013`, `TC-LP-014`, `TC-LP-015`, `TC-LP-V3-001`, `TC-LP-V3-002`, `TC-LP-V3-003`, `TC-LP-V3-004`, `TC-LP-V3-005`, `TC-LP-V3-006`, `TC-LP-V3-007`, `TC-LP-V3-008`, `TC-LP-V3-009`, `TC-LP-V3-010`, `TC-LP-V3-011`, `TC-LP-V3-012`, `TC-LP-V3-013`, `TC-LP-V3-014`, `TC-LP-V3-015`, `TC-LP-V3-016`, `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006`, `TC-SL-007`, `TC-SL-008`, `TC-SL-009`, `TC-SL-010`, `TC-SL-011`, `TC-SL-012`, `TC-SL-013`, `TC-SL-V3-001`, `TC-SL-V3-002`, `TC-SL-V3-003`, `TC-SL-V3-004`, `TC-SL-V3-005`, `TC-SL-V3-006`, `TC-SL-V3-007`, `TC-SL-V3-008`, `TC-SL-V3-009`, `TC-SL-V3-010` *(failed)*, `TC-SL-V3-011`, `TC-SL-V3-012`, `TC-SL-V3-013`, `TC-SL-V3-014`, `TC-SL-V3-015`, `TC-SL-V3-016`, `TC-LB-001`, `TC-LB-002`, `TC-LB-003`, `TC-LB-004`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008`, `TC-LB-009`, `TC-LB-010`, `TC-LB-011`, `TC-LB-012`, `TC-LB-013`, `TC-LB-V3-001`, `TC-LB-V3-002`, `TC-LB-V3-003`, `TC-LB-V3-004`, `TC-LB-V3-005`, `TC-LB-V3-006`, `TC-LB-V3-007`, `TC-LB-V3-008`, `TC-LB-V3-009`, `TC-LB-V3-010`, `TC-LB-V3-011`, `TC-LB-V3-012`, `TC-LB-V3-013`, `TC-LB-V3-014`, `TC-LB-V3-015`, `TC-LB-V3-016`, `TC-ELM-001`, `TC-ELM-002`, `TC-ELM-003`, `TC-ELM-004`, `TC-ELM-005`, `TC-ELM-006`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-009`, `TC-ELM-010`, `TC-ELM-011`, `TC-ELM-012`, `TC-ELM-013`, `TC-ELM-014`, `TC-ELM-015`, `TC-ELM-016`, `TC-ELM-017`, `TC-ELM-V3-001`, `TC-ELM-V3-002`, `TC-ELM-V3-003`, `TC-ELM-V3-004`, `TC-ELM-V3-005`, `TC-ELM-V3-006`, `TC-ELM-V3-007`, `TC-ELM-V3-008`, `TC-ELM-V3-009`, `TC-ELM-V3-010`, `TC-ELM-V3-011`, `TC-ELM-V3-012`, `TC-ELM-V3-013`, `TC-ELM-V3-014`, `TC-ELM-V3-015`, `TC-ELM-V3-016`, `TC-MLR-001`, `TC-MLR-002`, `TC-MLR-003`, `TC-MLR-004`, `TC-MLR-005`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009`, `TC-MLR-010`, `TC-MLR-011`, `TC-MLR-012`, `TC-MLR-013`, `TC-MLR-014`, `TC-MLR-015`, `TC-MLR-016`, `TC-MLR-017`, `TC-MLR-V3-001`, `TC-MLR-V3-002`, `TC-MLR-V3-003`, `TC-MLR-V3-004`, `TC-MLR-V3-005`, `TC-MLR-V3-006`, `TC-MLR-V3-007`, `TC-MLR-V3-008`, `TC-MLR-V3-009`, `TC-MLR-V3-010`, `TC-MLR-V3-011`, `TC-MLR-V3-012`, `TC-MLR-V3-013`, `TC-MLR-V3-014`, `TC-MLR-V3-015`, `TC-MLR-V3-016`, `TC-EE-001`, `TC-EE-002`, `TC-EE-003`, `TC-EE-004`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-008`, `TC-EE-009`, `TC-EE-010`, `TC-EE-011`, `TC-EE-012`, `TC-EE-013`, `TC-EE-V3-001`, `TC-EE-V3-002`, `TC-EE-V3-003`, `TC-EE-V3-004`, `TC-EE-V3-005`, `TC-EE-V3-006`, `TC-EE-V3-007`, `TC-EE-V3-008`, `TC-EE-V3-009`, `TC-EE-V3-010`, `TC-EE-V3-011`, `TC-EE-V3-012`, `TC-EE-V3-013`, `TC-EE-V3-014`, `TC-EE-V3-015`, `TC-EE-V3-016`, `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-005`, `TC-MER-006`, `TC-MER-007`, `TC-MER-008`, `TC-MER-009`, `TC-MER-010`, `TC-MER-011`, `TC-MER-012`, `TC-MER-V3-001`, `TC-MER-V3-002`, `TC-MER-V3-003`, `TC-MER-V3-004`, `TC-MER-V3-005`, `TC-MER-V3-006`, `TC-MER-V3-007`, `TC-MER-V3-008`, `TC-MER-V3-009` *(failed)*, `TC-MER-V3-010`, `TC-MER-V3-011`, `TC-MER-V3-012`, `TC-MER-V3-013`, `TC-MER-V3-014`, `TC-MER-V3-015`, `TC-MER-V3-016`, `TC-LR-001`, `TC-LR-002`, `TC-LR-003`, `TC-LR-004`, `TC-LR-005`, `TC-LR-006`, `TC-LR-007`, `TC-LR-008`, `TC-LR-009`, `TC-LR-V3-001`, `TC-LR-V3-002`, `TC-LR-V3-003`, `TC-LR-V3-004`, `TC-LR-V3-005`, `TC-LR-V3-006`, `TC-LR-V3-007`, `TC-LR-V3-008`, `TC-LR-V3-009`, `TC-LR-V3-010`, `TC-LR-V3-011`, `TC-LR-V3-012`, `TC-LR-V3-013`, `TC-LR-V3-014`
- **🔁 Still Failing (0):** None

#### Failed Test Cases List (`2026-12-13 12:07:17`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: Responsive horizontal overflow on Mobile Small (360x800 Android): 225px |
| 2 | `TC-MER-V3-009` | Leave Management | 07 My Encashment Requests | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns clea… | Test timeout of 60000ms exceeded. |

---

### 🕒 BATCH-014 — `2026-12-13 11:21:57` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 11:21:57` *(Run ID: `RUN-317462` | Duration: `29m 49s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** New Refactored Frontend — Hardened 235-Test Leave Suite (All Gaps Implemented)
- **Batch Totals:** **235** Total | **107** Passed | **128** Failed | **0** Skipped | **Pass Rate: 45.5%** (-5.2% 📉 vs `BATCH-012`)

#### Feature / Module Summary (`2026-12-13 11:21:57`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 107 | 128 | 0 | **45.5%** | -5.2% 📉 | ❌ FAILED | `TC-LP-001`, `TC-LP-005`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014` *+122 more* |

#### Sub-Module Breakdown (`2026-12-13 11:21:57`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 21 | 10 | 0 | **67.7%** | -3.7% 📉 | ❌ FAILED | `TC-LP-001`, `TC-LP-005`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014` *+4 more* |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 4 | 25 | 0 | **13.8%** | -1.6% 📉 | ❌ FAILED | `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006` *+19 more* |
| 3 | Leave Management | **03 Leave Balance** | 29 | 13 | 16 | 0 | **44.8%** | -5.2% 📉 | ❌ FAILED | `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008` *+10 more* |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 18 | 15 | 0 | **54.5%** | -2.6% 📉 | ❌ FAILED | `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011` *+9 more* |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 11 | 22 | 0 | **33.3%** | -11.1% 📉 | ❌ FAILED | `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009` *+16 more* |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 10 | 19 | 0 | **34.5%** | -7.8% 📉 | ❌ FAILED | `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009` *+13 more* |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 10 | 18 | 0 | **35.7%** | -6.0% 📉 | ❌ FAILED | `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008` *+12 more* |
| 8 | Leave Management | **08 Leave Reports** | 23 | 20 | 3 | 0 | **87.0%** | -3.0% 📉 | ❌ FAILED | `TC-LR-001`, `TC-LR-005`, `TC-LR-V3-003` |

#### Efficiency Delta vs. Previous Batch (`BATCH-012` @ `2026-12-08 13:58:28` → `BATCH-014` @ `2026-12-13 11:21:57`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (5):** `TC-LP-005`, `TC-MLR-V3-009`, `TC-EE-V3-009`, `TC-MER-V3-009`, `TC-LR-005`
- **🆕 Newly Added Tests (30):** `TC-LP-015` *(failed)*, `TC-LP-V3-015`, `TC-LP-V3-016`, `TC-SL-V3-014` *(failed)*, `TC-SL-V3-015` *(failed)*, `TC-SL-V3-016` *(failed)*, `TC-LB-V3-014` *(failed)*, `TC-LB-V3-015` *(failed)*, `TC-LB-V3-016` *(failed)*, `TC-ELM-016` *(failed)*, `TC-ELM-017`, `TC-ELM-V3-014` *(failed)*, `TC-ELM-V3-015` *(failed)*, `TC-ELM-V3-016`, `TC-MLR-015` *(failed)*, `TC-MLR-016` *(failed)*, `TC-MLR-017` *(failed)*, `TC-MLR-V3-014` *(failed)*, `TC-MLR-V3-015` *(failed)*, `TC-MLR-V3-016` *(failed)*, `TC-EE-V3-014` *(failed)*, `TC-EE-V3-015` *(failed)*, `TC-EE-V3-016` *(failed)*, `TC-MER-012` *(failed)*, `TC-MER-V3-014` *(failed)*, `TC-MER-V3-015`, `TC-MER-V3-016` *(failed)*, `TC-LR-V3-012`, `TC-LR-V3-013`, `TC-LR-V3-014`
- **🔁 Still Failing (101):** `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-V3-002`, `TC-LP-V3-007`, `TC-LP-V3-009`, `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006`, `TC-SL-007`, `TC-SL-008`, `TC-SL-009`, `TC-SL-010`, `TC-SL-011`, `TC-SL-012`, `TC-SL-013`, `TC-SL-V3-002`, `TC-SL-V3-003`, `TC-SL-V3-006`, `TC-SL-V3-008`, `TC-SL-V3-009`, `TC-SL-V3-010`, `TC-SL-V3-011`, `TC-SL-V3-012`, `TC-SL-V3-013`, `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008`, `TC-LB-010`, `TC-LB-011`, `TC-LB-012`, `TC-LB-013`, `TC-LB-V3-003`, `TC-LB-V3-007`, `TC-LB-V3-008`, `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011`, `TC-ELM-012`, `TC-ELM-013`, `TC-ELM-014`, `TC-ELM-015`, `TC-ELM-V3-003`, `TC-ELM-V3-008`, `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009`, `TC-MLR-010`, `TC-MLR-011`, `TC-MLR-012`, `TC-MLR-013`, `TC-MLR-014`, `TC-MLR-V3-002`, `TC-MLR-V3-003`, `TC-MLR-V3-007`, `TC-MLR-V3-008`, `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009`, `TC-EE-010`, `TC-EE-011`, `TC-EE-012`, `TC-EE-013`, `TC-EE-V3-003`, `TC-EE-V3-006`, `TC-EE-V3-007`, `TC-EE-V3-008`, `TC-EE-V3-013`, `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008`, `TC-MER-009`, `TC-MER-010`, `TC-MER-011`, `TC-MER-V3-003`, `TC-MER-V3-006`, `TC-MER-V3-007`, `TC-MER-V3-008`, `TC-MER-V3-013`, `TC-LR-001`, `TC-LR-V3-003`

#### Failed Test Cases List (`2026-12-13 11:21:57`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-LP-001` | Leave Management | 01 Leave Policy | Page displays "Leave Policies" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-LP-005` | Leave Management | 01 Leave Policy | Create Leave Policy modal marks mandatory (*) vs optional (no *) fields, verifies keyboar… | Test timeout of 60000ms exceeded. |
| 3 | `TC-LP-007` | Leave Management | 01 Leave Policy | Create Leave Policy mutual exclusivity & Earned Leave conditional fields submit exact acc… | Test timeout of 60000ms exceeded. |
| 4 | `TC-LP-008` | Leave Management | 01 Leave Policy | Approval Workflow Configuration toggles Line Manager & Department Lead with Skip options … | Error: expect(locator).toBeVisible() failed |
| 5 | `TC-LP-013` | Leave Management | 01 Leave Policy | Details page Actions -> Record Audit History and Delete (Cancel aborts, Confirm deletes &… | Test timeout of 60000ms exceeded. |
| 6 | `TC-LP-014` | Leave Management | 01 Leave Policy | Create Leave Policy blocks max_earned_leave_balance === 0 client-side without calling POS… | Test timeout of 60000ms exceeded. |
| 7 | `TC-LP-015` | Leave Management | 01 Leave Policy | Edit Leave Policy enforces Earned/Special mutual exclusion, blocks max_earned_leave_balan… | Error: expect(locator).toBeChecked() failed |
| 8 | `TC-LP-V3-002` | Leave Management | 01 Leave Policy | HTTP 500 on fetch, HTTP 400 on create/update, HTTP 500 on delete, and network abort stay … | Test timeout of 60000ms exceeded. |
| 9 | `TC-LP-V3-007` | Leave Management | 01 Leave Policy | Table card header strictly displays "Leave Policies" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 10 | `TC-LP-V3-009` | Leave Management | 01 Leave Policy | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate P… | Test timeout of 60000ms exceeded. |
| 11 | `TC-SL-001` | Leave Management | 02 Signatory Layers | Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-SL-002` | Leave Management | 02 Signatory Layers | Step 1 Companies search ("Search by company name"), pagination (Page 2), and rows-per-pag… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-SL-003` | Leave Management | 02 Signatory Layers | Step 1 -> Step 2 drill-down (row click & "View Locations") hits GET /fetch-locations/?com… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-SL-004` | Leave Management | 02 Signatory Layers | Step 2 -> Step 3 drill-down hits GET /fetch-leave-types/, renders "Leave Types & Approval… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-SL-005` | Leave Management | 02 Signatory Layers | Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state ("… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-SL-006` | Leave Management | 02 Signatory Layers | Clicking signatory chip or "+1 more" badge opens SignatoryListModal with 5-column employe… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-SL-007` | Leave Management | 02 Signatory Layers | Feature Audit History opens modal, hits GET /leave-signatory-layers/model-history/, suppo… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-SL-008` | Leave Management | 02 Signatory Layers | Create Signatory Layer modal checks mandatory (*) vs optional labels, remote employee_sea… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-SL-009` | Leave Management | 02 Signatory Layers | Bulk Create Signatory Layers validates policies & layers, adds/removes/re-adds Layer 2, a… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-SL-010` | Leave Management | 02 Signatory Layers | Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit moda… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-SL-011` | Leave Management | 02 Signatory Layers | Step 3 Row Actions -> Record Audit History hits GET /201/history/ and Delete modal cancel… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-SL-012` | Leave Management | 02 Signatory Layers | Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Ass… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-SL-013` | Leave Management | 02 Signatory Layers | Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history… | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-SL-V3-002` | Leave Management | 02 Signatory Layers | HTTP 500 on fetch-companies/fetch-leave-types, HTTP 400 on create/bulk-create/update, and… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-SL-V3-003` | Leave Management | 02 Signatory Layers | Loading spinners appear cleanly while Step 1 list, Step 3 leave types, policy layers, and… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-SL-V3-006` | Leave Management | 02 Signatory Layers | Read-only user (leave-signatory-layers: view=true only) drills down to Step 3 & Details w… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-SL-V3-008` | Leave Management | 02 Signatory Layers | Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents d… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-SL-V3-009` | Leave Management | 02 Signatory Layers | Hard Reload preserves Step 3 URL context, Browser Back returns Step 3 -> Step 2 -> Step 1… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-SL-V3-011` | Leave Management | 02 Signatory Layers | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-SL-V3-012` | Leave Management | 02 Signatory Layers | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-SL-V3-013` | Leave Management | 02 Signatory Layers | Zero critical console or runtime errors across full Signatory Layers 3-step drill-down, m… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-SL-V3-014` | Leave Management | 02 Signatory Layers | Mutation Error Resilience — HTTP 400 on Edit PATCH /201/update/ and HTTP 500 on Delete /2… | Error: expect(locator).toBeVisible() failed |
| 34 | `TC-SL-V3-015` | Leave Management | 02 Signatory Layers | Invalid Signatory Layer ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gr… | Test timeout of 60000ms exceeded. |
| 35 | `TC-SL-V3-016` | Leave Management | 02 Signatory Layers | Security & Special Character Search Safety — XSS/quote/Bengali queries at Step 1 & Step 2… | Test timeout of 60000ms exceeded. |
| 36 | `TC-LB-001` | Leave Management | 03 Leave Balance | Page displays "Leave Balances" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 37 | `TC-LB-003` | Leave Management | 03 Leave Balance | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (… | Error: expect(locator).toBeVisible() failed |
| 38 | `TC-LB-005` | Leave Management | 03 Leave Balance | Create Leave Balance verifies mandatory (*) vs optional labels, min="0" bounds, keyboard … | Error: expect(locator).toHaveAttribute(expected) failed |
| 39 | `TC-LB-006` | Leave Management | 03 Leave Balance | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cl… | Error: expect(locator).toContainText(expected) failed |
| 40 | `TC-LB-007` | Leave Management | 03 Leave Balance | Table renders all 10 columns, metric badges, search placeholder ("Search by employee id, … | Error: expect(locator).toBeVisible() failed |
| 41 | `TC-LB-008` | Leave Management | 03 Leave Balance | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carr… | Error: expect(locator).toContainText(expected) failed |
| 42 | `TC-LB-010` | Leave Management | 03 Leave Balance | Clicking a balance row navigates to Details (/301), displays Overview, Annual Entitlement… | Error: expect(locator).toBeVisible() failed |
| 43 | `TC-LB-011` | Leave Management | 03 Leave Balance | Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updated … | Test timeout of 60000ms exceeded. |
| 44 | `TC-LB-012` | Leave Management | 03 Leave Balance | Details page Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST … | Test timeout of 60000ms exceeded. |
| 45 | `TC-LB-013` | Leave Management | 03 Leave Balance | Earned Leave Balance Details (/302) displays "Earned This Year" metric and clean empty st… | Error: expect(locator).toBeVisible() failed |
| 46 | `TC-LB-V3-003` | Leave Management | 03 Leave Balance | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 47 | `TC-LB-V3-007` | Leave Management | 03 Leave Balance | Table card header strictly displays "Employee Leave Balances" and renders exactly 1 visib… | Error: expect(locator).toContainText(expected) failed |
| 48 | `TC-LB-V3-008` | Leave Management | 03 Leave Balance | Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents … | Test timeout of 60000ms exceeded. |
| 49 | `TC-LB-V3-014` | Leave Management | 03 Leave Balance | Mutation Error Resilience — HTTP 400 on Edit PATCH /301/update/ preserves typed values an… | Test timeout of 60000ms exceeded. |
| 50 | `TC-LB-V3-015` | Leave Management | 03 Leave Balance | Invalid Leave Balance ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 51 | `TC-LB-V3-016` | Leave Management | 03 Leave Balance | Security & Special Character Search Safety — XSS/quote/Bengali search queries execute saf… | Test timeout of 60000ms exceeded. |
| 52 | `TC-ELM-001` | Leave Management | 04 Employee Leave Management | Page displays "Leave Management" heading, Filters starts minimized by default, and hits i… | Error: expect(locator).toBeVisible() failed |
| 53 | `TC-ELM-003` | Leave Management | 04 Employee Leave Management | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query par… | Error: expect(locator).toBeVisible() failed |
| 54 | `TC-ELM-007` | Leave Management | 04 Employee Leave Management | Export Leave Request Summary supports Specific Date mode AND Date Range + Leave Status + … | Test timeout of 60000ms exceeded. |
| 55 | `TC-ELM-008` | Leave Management | 04 Employee Leave Management | Table displays all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per… | Error: expect(locator).toBeVisible() failed |
| 56 | `TC-ELM-010` | Leave Management | 04 Employee Leave Management | Clicking a leave request row opens Details (/701), renders Employee Details, Leave Detail… | Error: expect(locator).toBeVisible() failed |
| 57 | `TC-ELM-011` | Leave Management | 04 Employee Leave Management | Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /70… | Error: expect(locator).toBeVisible() failed |
| 58 | `TC-ELM-012` | Leave Management | 04 Employee Leave Management | Details page Signatory Approvals modal opens multi-layer flow, requires comment for Rejec… | Error: expect(locator).toContainText(expected) failed |
| 59 | `TC-ELM-013` | Leave Management | 04 Employee Leave Management | Details page Actions -> Edit opens pre-filled Edit Leave Request modal (with preview excl… | Test timeout of 60000ms exceeded. |
| 60 | `TC-ELM-014` | Leave Management | 04 Employee Leave Management | Details page Actions -> Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/), Expor… | Test timeout of 60000ms exceeded. |
| 61 | `TC-ELM-015` | Leave Management | 04 Employee Leave Management | Details page Back button returns to list preserving company context and non-editable/non-… | Error: expect(locator).toBeVisible() failed |
| 62 | `TC-ELM-016` | Leave Management | 04 Employee Leave Management | Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG in Create modal… | Test timeout of 60000ms exceeded. |
| 63 | `TC-ELM-V3-003` | Leave Management | 04 Employee Leave Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 64 | `TC-ELM-V3-008` | Leave Management | 04 Employee Leave Management | Create Leave Request preserves typed Reason on HTTP 400 and double-submit lock prevents d… | Test timeout of 60000ms exceeded. |
| 65 | `TC-ELM-V3-014` | Leave Management | 04 Employee Leave Management | Mutation Error Resilience — HTTP 400 on Edit PATCH /701/update/ preserves typed Reason an… | Test timeout of 60000ms exceeded. |
| 66 | `TC-ELM-V3-015` | Leave Management | 04 Employee Leave Management | Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 67 | `TC-MLR-001` | Leave Management | 05 My Leave Requests | Page displays "My Leave Requests" heading, 2 tabs ("My Requests" active & "Leave Balance"… | Error: expect(locator).toBeVisible() failed |
| 68 | `TC-MLR-003` | Leave Management | 05 My Leave Requests | Leave Policy, Status, Start Date, and End Date filters pass exact query params; Reset, co… | Error: expect(locator).toBeVisible() failed |
| 69 | `TC-MLR-006` | Leave Management | 05 My Leave Requests | Apply for Leave modal verifies mandatory (*) vs optional labels, whitespace Reason lock, … | Error: expect(locator).toBeVisible() failed |
| 70 | `TC-MLR-007` | Leave Management | 05 My Leave Requests | Apply for Leave modal blocks submission when leave-request-preview returns can_submit=fal… | Error: expect(locator).toBeVisible() failed |
| 71 | `TC-MLR-008` | Leave Management | 05 My Leave Requests | My Requests table displays all 7 columns, search placeholder ("search by leave policy typ… | Error: expect(locator).toContainText(expected) failed |
| 72 | `TC-MLR-009` | Leave Management | 05 My Leave Requests | Clicking a request row opens Details (/801), displays 4 KPI tiles, "Leave Specifications"… | Error: expect(locator).toBeVisible() failed |
| 73 | `TC-MLR-010` | Leave Management | 05 My Leave Requests | Details page image attachment opens lightbox preview modal with Download Original link an… | Error: expect(locator).toBeVisible() failed |
| 74 | `TC-MLR-011` | Leave Management | 05 My Leave Requests | Details page Signatory Approvals opens multi-layer flow modal with workflow summary and c… | Error: expect(locator).toContainText(expected) failed |
| 75 | `TC-MLR-012` | Leave Management | 05 My Leave Requests | Details page Actions -> Edit opens pre-filled "Edit Leave Request #801" modal (with leave… | Test timeout of 60000ms exceeded. |
| 76 | `TC-MLR-013` | Leave Management | 05 My Leave Requests | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /801/cancel/) and Export P… | Test timeout of 60000ms exceeded. |
| 77 | `TC-MLR-014` | Leave Management | 05 My Leave Requests | Details page for completed request (/802) without terms/docs hides optional cards & Edit/… | Error: expect(locator).toBeVisible() failed |
| 78 | `TC-MLR-015` | Leave Management | 05 My Leave Requests | Backdated Leave Policy Lock (allow_previous_date: false) disables past dates in calendar … | Error: expect(locator).toBeVisible() failed |
| 79 | `TC-MLR-016` | Leave Management | 05 My Leave Requests | Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG on Apply, remov… | Error: expect(locator).toBeVisible() failed |
| 80 | `TC-MLR-017` | Leave Management | 05 My Leave Requests | Cross-Year Leave Split Preview (spans_multiple_years: true) displays per-year day split l… | Error: expect(locator).toBeVisible() failed |
| 81 | `TC-MLR-V3-002` | Leave Management | 05 My Leave Requests | HTTP 500 on fetch/leave-balance and network abort stay crash-free without white screen [C… | Error: expect(locator).toBeVisible() failed |
| 82 | `TC-MLR-V3-003` | Leave Management | 05 My Leave Requests | Loading spinners appear cleanly while list, balance tab, and details API calls are pendin… | Error: expect(locator).toBeVisible() failed |
| 83 | `TC-MLR-V3-007` | Leave Management | 05 My Leave Requests | Table card header strictly displays "Leave Requests" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 84 | `TC-MLR-V3-008` | Leave Management | 05 My Leave Requests | Apply for Leave modal preserves typed Reason on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 85 | `TC-MLR-V3-009` | Leave Management | 05 My Leave Requests | Filter resets Page 2 to Page 1, Hard Reload preserves active tab & list, and Browser Back… | Test timeout of 60000ms exceeded. |
| 86 | `TC-MLR-V3-014` | Leave Management | 05 My Leave Requests | Mutation Error Resilience — HTTP 400 on Edit PATCH /801/update/ preserves typed Reason an… | Test timeout of 60000ms exceeded. |
| 87 | `TC-MLR-V3-015` | Leave Management | 05 My Leave Requests | Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade grac… | Test timeout of 60000ms exceeded. |
| 88 | `TC-MLR-V3-016` | Leave Management | 05 My Leave Requests | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Leave Reaso… | Error: expect(locator).toBeVisible() failed |
| 89 | `TC-EE-001` | Leave Management | 06 Employee Encashment Management | Page displays "Employee Encashment Management" heading, Filters starts minimized by defau… | Error: expect(locator).toBeVisible() failed |
| 90 | `TC-EE-003` | Leave Management | 06 Employee Encashment Management | Employee, Status, and Year filters pass exact query params; Reset, collapsed chip (x), an… | Error: expect(locator).toBeVisible() failed |
| 91 | `TC-EE-005` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment checks mandatory (*) vs optional labels, zero/negative/max day… | Error: expect(locator).toBeVisible() failed |
| 92 | `TC-EE-006` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request locks form & disables submit when employee is policy-i… | Error: expect(locator).toBeVisible() failed |
| 93 | `TC-EE-007` | Leave Management | 06 Employee Encashment Management | Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Orig… | Error: Expected column "Request ID" |
| 94 | `TC-EE-009` | Leave Management | 06 Employee Encashment Management | Clicking a row opens Details (/601), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 95 | `TC-EE-010` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #601" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 96 | `TC-EE-011` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Submit hits POST /601/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 97 | `TC-EE-012` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /601/cancel/) and Record A… | Error: expect(locator).toBeVisible() failed |
| 98 | `TC-EE-013` | Leave Management | 06 Employee Encashment Management | Finalized Details (/602) with can_edit=false, can_submit=false, can_cancel=false hides wo… | Error: expect(locator).toBeVisible() failed |
| 99 | `TC-EE-V3-003` | Leave Management | 06 Employee Encashment Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 100 | `TC-EE-V3-006` | Leave Management | 06 Employee Encashment Management | Read-only user (hr-encashment: view=true only) sees list & details while Create Encashmen… | Error: expect(locator).toBeVisible() failed |
| 101 | `TC-EE-V3-007` | Leave Management | 06 Employee Encashment Management | List view renders single visible table with expected "Employee Encashment Management" hea… | Error: expect(locator).toBeVisible() failed |
| 102 | `TC-EE-V3-008` | Leave Management | 06 Employee Encashment Management | Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 103 | `TC-EE-V3-009` | Leave Management | 06 Employee Encashment Management | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns clea… | Test timeout of 60000ms exceeded. |
| 104 | `TC-EE-V3-013` | Leave Management | 06 Employee Encashment Management | Zero critical console or runtime errors across Employee Encashment list, filters, modals,… | Error: expect(locator).toBeVisible() failed |
| 105 | `TC-EE-V3-014` | Leave Management | 06 Employee Encashment Management | Mutation Error Resilience — HTTP 400 on Edit PATCH /601/update/ preserves typed remarks a… | Error: expect(locator).toBeVisible() failed |
| 106 | `TC-EE-V3-015` | Leave Management | 06 Employee Encashment Management | Invalid Encashment ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefu… | Test timeout of 60000ms exceeded. |
| 107 | `TC-EE-V3-016` | Leave Management | 06 Employee Encashment Management | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Remarks sub… | Error: expect(locator).toBeVisible() failed |
| 108 | `TC-MER-001` | Leave Management | 07 My Encashment Requests | Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligibl… | Error: expect(locator).toBeVisible() failed |
| 109 | `TC-MER-002` | Leave Management | 07 My Encashment Requests | Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View R… | Error: expect(locator).toBeDisabled() failed |
| 110 | `TC-MER-003` | Leave Management | 07 My Encashment Requests | Status and Year filters pass exact query params; Reset lifecycle and collapsed filter chi… | Error: expect(locator).toBeVisible() failed |
| 111 | `TC-MER-004` | Leave Management | 07 My Encashment Requests | Request Leave Encashment modal verifies mandatory (*) vs optional labels, zero/negative/m… | Error: expect(locator).toBeVisible() failed |
| 112 | `TC-MER-007` | Leave Management | 07 My Encashment Requests | Clicking a row opens Details (/901), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 113 | `TC-MER-008` | Leave Management | 07 My Encashment Requests | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #901" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 114 | `TC-MER-009` | Leave Management | 07 My Encashment Requests | Details page Actions -> Submit hits POST /901/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 115 | `TC-MER-010` | Leave Management | 07 My Encashment Requests | Details page Actions -> Cancel Request cancels cleanly on dismiss and hits PATCH /901/can… | Error: expect(locator).toBeVisible() failed |
| 116 | `TC-MER-011` | Leave Management | 07 My Encashment Requests | Finalized Details (/902) with can_edit/can_submit/can_cancel=false hides workflow mutatio… | Error: expect(locator).toBeVisible() failed |
| 117 | `TC-MER-012` | Leave Management | 07 My Encashment Requests | Exhausted annual encashment quota (requests_remaining=0) and zero max_encashable_days bot… | Error: expect(locator).toBeDisabled() failed |
| 118 | `TC-MER-V3-003` | Leave Management | 07 My Encashment Requests | Loading spinners appear cleanly while banner, list, and details API calls are pending and… | Error: expect(locator).toBeVisible() failed |
| 119 | `TC-MER-V3-006` | Leave Management | 07 My Encashment Requests | Read-only user (employee-encashment: view=true only) sees list & details while Request En… | Error: expect(locator).toBeVisible() failed |
| 120 | `TC-MER-V3-007` | Leave Management | 07 My Encashment Requests | List view renders single visible table under "My Encashment Requests" heading [Checklist … | Error: expect(locator).toBeVisible() failed |
| 121 | `TC-MER-V3-008` | Leave Management | 07 My Encashment Requests | Create modal preserves entered Days & Comments on HTTP 400 and double-submit lock prevent… | Error: expect(locator).toBeVisible() failed |
| 122 | `TC-MER-V3-009` | Leave Management | 07 My Encashment Requests | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns clea… | Test timeout of 60000ms exceeded. |
| 123 | `TC-MER-V3-013` | Leave Management | 07 My Encashment Requests | Zero critical console or runtime errors across My Encashment Requests banner, filters, mo… | Error: expect(locator).toBeVisible() failed |
| 124 | `TC-MER-V3-014` | Leave Management | 07 My Encashment Requests | Mutation Error Resilience — HTTP 400 on Edit PATCH /901/update/ preserves typed remarks a… | Error: expect(locator).toBeVisible() failed |
| 125 | `TC-MER-V3-016` | Leave Management | 07 My Encashment Requests | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Employee Re… | Error: expect(locator).toBeVisible() failed |
| 126 | `TC-LR-001` | Leave Management | 08 Leave Reports | Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hit… | Error: expect(locator).toBeVisible() failed |
| 127 | `TC-LR-005` | Leave Management | 08 Leave Reports | Report Filters start minimized inside ReportHub, expand on click, apply Location/Departme… | Error: expect(locator).toBeVisible() failed |
| 128 | `TC-LR-V3-003` | Leave Management | 08 Leave Reports | Loading spinners appear cleanly while catalogue and preview API calls are pending and cle… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-013 — `2026-12-13 10:35:45` | `http://localhost:3010` | ❌ FAILED

- **Batch Timestamp:** `2026-12-13 10:35:45` *(Run ID: `RUN-545930` | Duration: `11m 49s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** Old Stable Baseline — Hardened 235-Test Leave Suite (All Gaps Implemented)
- **Batch Totals:** **235** Total | **233** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.1%** (+0.1% 📈 vs `BATCH-010`)

#### Feature / Module Summary (`2026-12-13 10:35:45`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **235** | 233 | 2 | 0 | **99.1%** | +0.1% 📈 | ❌ FAILED | `TC-SL-V3-010`, `TC-LB-006` |

#### Sub-Module Breakdown (`2026-12-13 10:35:45`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 31 | 31 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 2 | Leave Management | **02 Signatory Layers** | 29 | 28 | 1 | 0 | **96.6%** | +0.4% 📈 | ❌ FAILED | `TC-SL-V3-010` |
| 3 | Leave Management | **03 Leave Balance** | 29 | 28 | 1 | 0 | **96.6%** | -3.4% 📉 | ❌ FAILED | `TC-LB-006` |
| 4 | Leave Management | **04 Employee Leave Management** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 5 | Leave Management | **05 My Leave Requests** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 6 | Leave Management | **06 Employee Encashment Management** | 29 | 29 | 0 | 0 | **100.0%** | +3.8% 📈 | ✅ PASSED | None |
| 7 | Leave Management | **07 My Encashment Requests** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 8 | Leave Management | **08 Leave Reports** | 23 | 23 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-010` @ `2026-12-08 12:13:51` → `BATCH-013` @ `2026-12-13 10:35:45`)

- **✅ Newly Fixed (1):** `TC-EE-V3-008`
- **🚨 New Regressions (1):** `TC-LB-006`
- **🆕 Newly Added Tests (30):** `TC-LP-015`, `TC-LP-V3-015`, `TC-LP-V3-016`, `TC-SL-V3-014`, `TC-SL-V3-015`, `TC-SL-V3-016`, `TC-LB-V3-014`, `TC-LB-V3-015`, `TC-LB-V3-016`, `TC-ELM-016`, `TC-ELM-017`, `TC-ELM-V3-014`, `TC-ELM-V3-015`, `TC-ELM-V3-016`, `TC-MLR-015`, `TC-MLR-016`, `TC-MLR-017`, `TC-MLR-V3-014`, `TC-MLR-V3-015`, `TC-MLR-V3-016`, `TC-EE-V3-014`, `TC-EE-V3-015`, `TC-EE-V3-016`, `TC-MER-012`, `TC-MER-V3-014`, `TC-MER-V3-015`, `TC-MER-V3-016`, `TC-LR-V3-012`, `TC-LR-V3-013`, `TC-LR-V3-014`
- **🔁 Still Failing (1):** `TC-SL-V3-010`

#### Failed Test Cases List (`2026-12-13 10:35:45`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: Responsive horizontal overflow on Mobile Small (360x800 Android): 203px |
| 2 | `TC-LB-006` | Leave Management | 03 Leave Balance | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cl… | Error: expect(locator).toContainText(expected) failed |

---

### 🕒 BATCH-012 — `2026-12-08 13:58:28` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-08 13:58:28` *(Run ID: `RUN-708277` | Duration: `38m 60s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** After Leave fixes
- **Batch Totals:** **205** Total | **104** Passed | **101** Failed | **0** Skipped | **Pass Rate: 50.7%** (+0.5% 📈 vs `BATCH-011`)

#### Feature / Module Summary (`2026-12-08 13:58:28`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **205** | 104 | 101 | 0 | **50.7%** | +0.5% 📈 | ❌ FAILED | `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-V3-002` *+95 more* |

#### Sub-Module Breakdown (`2026-12-08 13:58:28`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 28 | 20 | 8 | 0 | **71.4%** | +3.5% 📈 | ❌ FAILED | `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-V3-002` *+2 more* |
| 2 | Leave Management | **02 Signatory Layers** | 26 | 4 | 22 | 0 | **15.4%** | 0.0% ➖ | ❌ FAILED | `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006` *+16 more* |
| 3 | Leave Management | **03 Leave Balance** | 26 | 13 | 13 | 0 | **50.0%** | 0.0% ➖ | ❌ FAILED | `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008` *+7 more* |
| 4 | Leave Management | **04 Employee Leave Management** | 28 | 16 | 12 | 0 | **57.1%** | 0.0% ➖ | ❌ FAILED | `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011` *+6 more* |
| 5 | Leave Management | **05 My Leave Requests** | 27 | 12 | 15 | 0 | **44.4%** | 0.0% ➖ | ❌ FAILED | `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009` *+9 more* |
| 6 | Leave Management | **06 Employee Encashment Management** | 26 | 11 | 15 | 0 | **42.3%** | 0.0% ➖ | ❌ FAILED | `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009` *+9 more* |
| 7 | Leave Management | **07 My Encashment Requests** | 24 | 10 | 14 | 0 | **41.7%** | 0.0% ➖ | ❌ FAILED | `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008` *+8 more* |
| 8 | Leave Management | **08 Leave Reports** | 20 | 18 | 2 | 0 | **90.0%** | 0.0% ➖ | ❌ FAILED | `TC-LR-001`, `TC-LR-V3-003` |

#### Efficiency Delta vs. Previous Batch (`BATCH-011` @ `2026-12-08 12:30:41` → `BATCH-012` @ `2026-12-08 13:58:28`)

- **✅ Newly Fixed (1):** `TC-LP-005`
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (101):** `TC-LP-001`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014`, `TC-LP-V3-002`, `TC-LP-V3-007`, `TC-LP-V3-009`, `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006`, `TC-SL-007`, `TC-SL-008`, `TC-SL-009`, `TC-SL-010`, `TC-SL-011`, `TC-SL-012`, `TC-SL-013`, `TC-SL-V3-002`, `TC-SL-V3-003`, `TC-SL-V3-006`, `TC-SL-V3-008`, `TC-SL-V3-009`, `TC-SL-V3-010`, `TC-SL-V3-011`, `TC-SL-V3-012`, `TC-SL-V3-013`, `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008`, `TC-LB-010`, `TC-LB-011`, `TC-LB-012`, `TC-LB-013`, `TC-LB-V3-003`, `TC-LB-V3-007`, `TC-LB-V3-008`, `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011`, `TC-ELM-012`, `TC-ELM-013`, `TC-ELM-014`, `TC-ELM-015`, `TC-ELM-V3-003`, `TC-ELM-V3-008`, `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009`, `TC-MLR-010`, `TC-MLR-011`, `TC-MLR-012`, `TC-MLR-013`, `TC-MLR-014`, `TC-MLR-V3-002`, `TC-MLR-V3-003`, `TC-MLR-V3-007`, `TC-MLR-V3-008`, `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009`, `TC-EE-010`, `TC-EE-011`, `TC-EE-012`, `TC-EE-013`, `TC-EE-V3-003`, `TC-EE-V3-006`, `TC-EE-V3-007`, `TC-EE-V3-008`, `TC-EE-V3-013`, `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008`, `TC-MER-009`, `TC-MER-010`, `TC-MER-011`, `TC-MER-V3-003`, `TC-MER-V3-006`, `TC-MER-V3-007`, `TC-MER-V3-008`, `TC-MER-V3-013`, `TC-LR-001`, `TC-LR-V3-003`

#### Failed Test Cases List (`2026-12-08 13:58:28`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-LP-001` | Leave Management | 01 Leave Policy | Page displays "Leave Policies" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-LP-007` | Leave Management | 01 Leave Policy | Create Leave Policy mutual exclusivity & Earned Leave conditional fields submit exact acc… | Test timeout of 60000ms exceeded. |
| 3 | `TC-LP-008` | Leave Management | 01 Leave Policy | Approval Workflow Configuration toggles Line Manager & Department Lead with Skip options … | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-LP-013` | Leave Management | 01 Leave Policy | Details page Actions -> Record Audit History and Delete (Cancel aborts, Confirm deletes &… | Test timeout of 60000ms exceeded. |
| 5 | `TC-LP-014` | Leave Management | 01 Leave Policy | Create Leave Policy blocks max_earned_leave_balance === 0 client-side without calling POS… | Test timeout of 60000ms exceeded. |
| 6 | `TC-LP-V3-002` | Leave Management | 01 Leave Policy | HTTP 500 on fetch, HTTP 400 on create/update, HTTP 500 on delete, and network abort stay … | Test timeout of 60000ms exceeded. |
| 7 | `TC-LP-V3-007` | Leave Management | 01 Leave Policy | Table card header strictly displays "Leave Policies" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 8 | `TC-LP-V3-009` | Leave Management | 01 Leave Policy | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate P… | Test timeout of 60000ms exceeded. |
| 9 | `TC-SL-001` | Leave Management | 02 Signatory Layers | Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and… | Error: expect(locator).toBeVisible() failed |
| 10 | `TC-SL-002` | Leave Management | 02 Signatory Layers | Step 1 Companies search ("Search by company name"), pagination (Page 2), and rows-per-pag… | Error: expect(locator).toBeVisible() failed |
| 11 | `TC-SL-003` | Leave Management | 02 Signatory Layers | Step 1 -> Step 2 drill-down (row click & "View Locations") hits GET /fetch-locations/?com… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-SL-004` | Leave Management | 02 Signatory Layers | Step 2 -> Step 3 drill-down hits GET /fetch-leave-types/, renders "Leave Types & Approval… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-SL-005` | Leave Management | 02 Signatory Layers | Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state ("… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-SL-006` | Leave Management | 02 Signatory Layers | Clicking signatory chip or "+1 more" badge opens SignatoryListModal with 5-column employe… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-SL-007` | Leave Management | 02 Signatory Layers | Feature Audit History opens modal, hits GET /leave-signatory-layers/model-history/, displ… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-SL-008` | Leave Management | 02 Signatory Layers | Create Signatory Layer modal pre-selects Company/Policy/Location, validates empty signato… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-SL-009` | Leave Management | 02 Signatory Layers | Bulk Create Signatory Layers modal validates policies & layers, adds/removes Layer 2 dyna… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-SL-010` | Leave Management | 02 Signatory Layers | Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit moda… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-SL-011` | Leave Management | 02 Signatory Layers | Step 3 Row Actions -> Record Audit History hits GET /201/history/ and Delete modal cancel… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-SL-012` | Leave Management | 02 Signatory Layers | Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Ass… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-SL-013` | Leave Management | 02 Signatory Layers | Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-SL-V3-002` | Leave Management | 02 Signatory Layers | HTTP 500 on fetch-companies/fetch-leave-types, HTTP 400 on create/bulk-create/update, and… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-SL-V3-003` | Leave Management | 02 Signatory Layers | Loading spinners appear cleanly while Step 1 list, Step 3 leave types, policy layers, and… | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-SL-V3-006` | Leave Management | 02 Signatory Layers | Read-only user (leave-signatory-layers: view=true only) drills down to Step 3 & Details w… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-SL-V3-008` | Leave Management | 02 Signatory Layers | Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents d… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-SL-V3-009` | Leave Management | 02 Signatory Layers | Hard Reload preserves Step 3 URL context, Browser Back returns Step 3 -> Step 2 -> Step 1… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-SL-V3-011` | Leave Management | 02 Signatory Layers | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-SL-V3-012` | Leave Management | 02 Signatory Layers | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-SL-V3-013` | Leave Management | 02 Signatory Layers | Zero critical console or runtime errors across full Signatory Layers 3-step drill-down, m… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-LB-001` | Leave Management | 03 Leave Balance | Page displays "Leave Balances" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-LB-003` | Leave Management | 03 Leave Balance | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-LB-005` | Leave Management | 03 Leave Balance | Create Leave Balance modal disables Create Balance until required fields are chosen, dism… | Error: expect(locator).toBeDisabled() failed |
| 34 | `TC-LB-006` | Leave Management | 03 Leave Balance | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cl… | Error: expect(locator).toContainText(expected) failed |
| 35 | `TC-LB-007` | Leave Management | 03 Leave Balance | Table renders all 10 columns, metric badges, search placeholder ("Search by employee id, … | Error: expect(locator).toBeVisible() failed |
| 36 | `TC-LB-008` | Leave Management | 03 Leave Balance | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carr… | Error: expect(locator).toContainText(expected) failed |
| 37 | `TC-LB-010` | Leave Management | 03 Leave Balance | Clicking a balance row navigates to Details (/301), displays Overview, Annual Entitlement… | Error: expect(locator).toBeVisible() failed |
| 38 | `TC-LB-011` | Leave Management | 03 Leave Balance | Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updated … | Test timeout of 60000ms exceeded. |
| 39 | `TC-LB-012` | Leave Management | 03 Leave Balance | Details page Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST … | Test timeout of 60000ms exceeded. |
| 40 | `TC-LB-013` | Leave Management | 03 Leave Balance | Earned Leave Balance Details (/302) displays "Earned This Year" metric and clean empty st… | Error: expect(locator).toBeVisible() failed |
| 41 | `TC-LB-V3-003` | Leave Management | 03 Leave Balance | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-LB-V3-007` | Leave Management | 03 Leave Balance | Table card header strictly displays "Employee Leave Balances" and renders exactly 1 visib… | Error: expect(locator).toContainText(expected) failed |
| 43 | `TC-LB-V3-008` | Leave Management | 03 Leave Balance | Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents … | Test timeout of 60000ms exceeded. |
| 44 | `TC-ELM-001` | Leave Management | 04 Employee Leave Management | Page displays "Leave Management" heading, Filters starts minimized by default, and hits i… | Error: expect(locator).toBeVisible() failed |
| 45 | `TC-ELM-003` | Leave Management | 04 Employee Leave Management | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query par… | Error: expect(locator).toBeVisible() failed |
| 46 | `TC-ELM-007` | Leave Management | 04 Employee Leave Management | Export Leave Request Summary modal disables date range when Specific Date is picked, supp… | Test timeout of 60000ms exceeded. |
| 47 | `TC-ELM-008` | Leave Management | 04 Employee Leave Management | Table displays all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per… | Error: expect(locator).toBeVisible() failed |
| 48 | `TC-ELM-010` | Leave Management | 04 Employee Leave Management | Clicking a leave request row opens Details (/701), renders Employee Details, Leave Detail… | Error: expect(locator).toBeVisible() failed |
| 49 | `TC-ELM-011` | Leave Management | 04 Employee Leave Management | Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /70… | Error: expect(locator).toBeVisible() failed |
| 50 | `TC-ELM-012` | Leave Management | 04 Employee Leave Management | Details page Signatory Approvals modal opens multi-layer flow, requires comment for Rejec… | Error: expect(locator).toContainText(expected) failed |
| 51 | `TC-ELM-013` | Leave Management | 04 Employee Leave Management | Details page Actions -> Edit opens pre-filled Edit Leave Request modal (with preview excl… | Test timeout of 60000ms exceeded. |
| 52 | `TC-ELM-014` | Leave Management | 04 Employee Leave Management | Details page Actions -> Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/), Expor… | Test timeout of 60000ms exceeded. |
| 53 | `TC-ELM-015` | Leave Management | 04 Employee Leave Management | Details page Back button returns to list preserving company context and non-editable/non-… | Error: expect(locator).toBeVisible() failed |
| 54 | `TC-ELM-V3-003` | Leave Management | 04 Employee Leave Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 55 | `TC-ELM-V3-008` | Leave Management | 04 Employee Leave Management | Create Leave Request preserves typed Reason on HTTP 400 and double-submit lock prevents d… | Test timeout of 60000ms exceeded. |
| 56 | `TC-MLR-001` | Leave Management | 05 My Leave Requests | Page displays "My Leave Requests" heading, 2 tabs ("My Requests" active & "Leave Balance"… | Error: expect(locator).toBeVisible() failed |
| 57 | `TC-MLR-003` | Leave Management | 05 My Leave Requests | Leave Policy, Status, Start Date, and End Date filters pass exact query params; Reset, co… | Error: expect(locator).toBeVisible() failed |
| 58 | `TC-MLR-006` | Leave Management | 05 My Leave Requests | Apply for Leave modal loads policies & breakdown, toggles Policy Terms, blocks 0-usable p… | Error: expect(locator).toBeVisible() failed |
| 59 | `TC-MLR-007` | Leave Management | 05 My Leave Requests | Apply for Leave modal blocks submission when leave-request-preview returns can_submit=fal… | Error: expect(locator).toBeVisible() failed |
| 60 | `TC-MLR-008` | Leave Management | 05 My Leave Requests | My Requests table displays all 7 columns, search placeholder ("search by leave policy typ… | Error: expect(locator).toContainText(expected) failed |
| 61 | `TC-MLR-009` | Leave Management | 05 My Leave Requests | Clicking a request row opens Details (/801), displays 4 KPI tiles, "Leave Specifications"… | Error: expect(locator).toBeVisible() failed |
| 62 | `TC-MLR-010` | Leave Management | 05 My Leave Requests | Details page image attachment opens lightbox preview modal with Download Original link an… | Error: expect(locator).toBeVisible() failed |
| 63 | `TC-MLR-011` | Leave Management | 05 My Leave Requests | Details page Signatory Approvals opens multi-layer flow modal with workflow summary and c… | Error: expect(locator).toContainText(expected) failed |
| 64 | `TC-MLR-012` | Leave Management | 05 My Leave Requests | Details page Actions -> Edit opens pre-filled "Edit Leave Request #801" modal (with leave… | Test timeout of 60000ms exceeded. |
| 65 | `TC-MLR-013` | Leave Management | 05 My Leave Requests | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /801/cancel/) and Export P… | Test timeout of 60000ms exceeded. |
| 66 | `TC-MLR-014` | Leave Management | 05 My Leave Requests | Details page for completed request (/802) without terms/docs hides optional cards & Edit/… | Error: expect(locator).toBeVisible() failed |
| 67 | `TC-MLR-V3-002` | Leave Management | 05 My Leave Requests | HTTP 500 on fetch/leave-balance, HTTP 400 on create/update, and network abort stay crash-… | Error: expect(locator).toBeVisible() failed |
| 68 | `TC-MLR-V3-003` | Leave Management | 05 My Leave Requests | Loading spinners appear cleanly while list, balance tab, and details API calls are pendin… | Error: expect(locator).toBeVisible() failed |
| 69 | `TC-MLR-V3-007` | Leave Management | 05 My Leave Requests | Table card header strictly displays "Leave Requests" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 70 | `TC-MLR-V3-008` | Leave Management | 05 My Leave Requests | Apply for Leave modal preserves typed Reason on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 71 | `TC-EE-001` | Leave Management | 06 Employee Encashment Management | Page displays "Employee Encashment Management" heading, Filters starts minimized by defau… | Error: expect(locator).toBeVisible() failed |
| 72 | `TC-EE-003` | Leave Management | 06 Employee Encashment Management | Employee, Status, and Year filters pass exact query params; Reset, collapsed chip (x), an… | Error: expect(locator).toBeVisible() failed |
| 73 | `TC-EE-005` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request modal loads employee encashable metrics, calculates li… | Error: expect(locator).toBeVisible() failed |
| 74 | `TC-EE-006` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request locks form & disables submit when employee is policy-i… | Error: expect(locator).toBeVisible() failed |
| 75 | `TC-EE-007` | Leave Management | 06 Employee Encashment Management | Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Orig… | Error: Expected column "Request ID" |
| 76 | `TC-EE-009` | Leave Management | 06 Employee Encashment Management | Clicking a row opens Details (/601), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 77 | `TC-EE-010` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #601" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 78 | `TC-EE-011` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Submit hits POST /601/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 79 | `TC-EE-012` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /601/cancel/) and Record A… | Error: expect(locator).toBeVisible() failed |
| 80 | `TC-EE-013` | Leave Management | 06 Employee Encashment Management | Finalized Details (/602) with can_edit=false, can_submit=false, can_cancel=false hides wo… | Error: expect(locator).toBeVisible() failed |
| 81 | `TC-EE-V3-003` | Leave Management | 06 Employee Encashment Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 82 | `TC-EE-V3-006` | Leave Management | 06 Employee Encashment Management | Read-only user (hr-encashment: view=true only) sees list & details while Create Encashmen… | Error: expect(locator).toBeVisible() failed |
| 83 | `TC-EE-V3-007` | Leave Management | 06 Employee Encashment Management | List view renders single visible table with expected "Employee Encashment Management" hea… | Error: expect(locator).toBeVisible() failed |
| 84 | `TC-EE-V3-008` | Leave Management | 06 Employee Encashment Management | Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 85 | `TC-EE-V3-013` | Leave Management | 06 Employee Encashment Management | Zero critical console or runtime errors across Employee Encashment list, filters, modals,… | Error: expect(locator).toBeVisible() failed |
| 86 | `TC-MER-001` | Leave Management | 07 My Encashment Requests | Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligibl… | Error: expect(locator).toBeVisible() failed |
| 87 | `TC-MER-002` | Leave Management | 07 My Encashment Requests | Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View R… | Error: expect(locator).toBeDisabled() failed |
| 88 | `TC-MER-003` | Leave Management | 07 My Encashment Requests | Status and Year filters pass exact query params; Reset lifecycle and collapsed filter chi… | Error: expect(locator).toBeVisible() failed |
| 89 | `TC-MER-004` | Leave Management | 07 My Encashment Requests | Request Leave Encashment modal displays policy context, calculates live payout, validates… | Error: expect(locator).toBeVisible() failed |
| 90 | `TC-MER-007` | Leave Management | 07 My Encashment Requests | Clicking a row opens Details (/901), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 91 | `TC-MER-008` | Leave Management | 07 My Encashment Requests | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #901" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 92 | `TC-MER-009` | Leave Management | 07 My Encashment Requests | Details page Actions -> Submit hits POST /901/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 93 | `TC-MER-010` | Leave Management | 07 My Encashment Requests | Details page Actions -> Cancel Request cancels cleanly on dismiss and hits PATCH /901/can… | Error: expect(locator).toBeVisible() failed |
| 94 | `TC-MER-011` | Leave Management | 07 My Encashment Requests | Finalized Details (/902) with can_edit/can_submit/can_cancel=false hides workflow mutatio… | Error: expect(locator).toBeVisible() failed |
| 95 | `TC-MER-V3-003` | Leave Management | 07 My Encashment Requests | Loading spinners appear cleanly while banner, list, and details API calls are pending and… | Error: expect(locator).toBeVisible() failed |
| 96 | `TC-MER-V3-006` | Leave Management | 07 My Encashment Requests | Read-only user (employee-encashment: view=true only) sees list & details while Request En… | Error: expect(locator).toBeVisible() failed |
| 97 | `TC-MER-V3-007` | Leave Management | 07 My Encashment Requests | List view renders single visible table under "My Encashment Requests" heading [Checklist … | Error: expect(locator).toBeVisible() failed |
| 98 | `TC-MER-V3-008` | Leave Management | 07 My Encashment Requests | Create modal preserves entered Days & Comments on HTTP 400 and double-submit lock prevent… | Error: expect(locator).toBeVisible() failed |
| 99 | `TC-MER-V3-013` | Leave Management | 07 My Encashment Requests | Zero critical console or runtime errors across My Encashment Requests banner, filters, mo… | Error: expect(locator).toBeVisible() failed |
| 100 | `TC-LR-001` | Leave Management | 08 Leave Reports | Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hit… | Error: expect(locator).toBeVisible() failed |
| 101 | `TC-LR-V3-003` | Leave Management | 08 Leave Reports | Loading spinners appear cleanly while catalogue and preview API calls are pending and cle… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-011 — `2026-12-08 12:30:41` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-08 12:30:41` *(Run ID: `RUN-441376` | Duration: `40m 09s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** Leave Management New Refactored Frontend (TCL-HRM-SITE-TEST) - Full 8-Module Suite
- **Batch Totals:** **205** Total | **103** Passed | **102** Failed | **0** Skipped | **Pass Rate: 50.2%** (-33.0% 📉 vs `BATCH-008`)

#### Feature / Module Summary (`2026-12-08 12:30:41`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **205** | 103 | 102 | 0 | **50.2%** | New | ❌ FAILED | `TC-LP-001`, `TC-LP-005`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014` *+96 more* |

#### Sub-Module Breakdown (`2026-12-08 12:30:41`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 28 | 19 | 9 | 0 | **67.9%** | New | ❌ FAILED | `TC-LP-001`, `TC-LP-005`, `TC-LP-007`, `TC-LP-008`, `TC-LP-013`, `TC-LP-014` *+3 more* |
| 2 | Leave Management | **02 Signatory Layers** | 26 | 4 | 22 | 0 | **15.4%** | New | ❌ FAILED | `TC-SL-001`, `TC-SL-002`, `TC-SL-003`, `TC-SL-004`, `TC-SL-005`, `TC-SL-006` *+16 more* |
| 3 | Leave Management | **03 Leave Balance** | 26 | 13 | 13 | 0 | **50.0%** | New | ❌ FAILED | `TC-LB-001`, `TC-LB-003`, `TC-LB-005`, `TC-LB-006`, `TC-LB-007`, `TC-LB-008` *+7 more* |
| 4 | Leave Management | **04 Employee Leave Management** | 28 | 16 | 12 | 0 | **57.1%** | New | ❌ FAILED | `TC-ELM-001`, `TC-ELM-003`, `TC-ELM-007`, `TC-ELM-008`, `TC-ELM-010`, `TC-ELM-011` *+6 more* |
| 5 | Leave Management | **05 My Leave Requests** | 27 | 12 | 15 | 0 | **44.4%** | New | ❌ FAILED | `TC-MLR-001`, `TC-MLR-003`, `TC-MLR-006`, `TC-MLR-007`, `TC-MLR-008`, `TC-MLR-009` *+9 more* |
| 6 | Leave Management | **06 Employee Encashment Management** | 26 | 11 | 15 | 0 | **42.3%** | New | ❌ FAILED | `TC-EE-001`, `TC-EE-003`, `TC-EE-005`, `TC-EE-006`, `TC-EE-007`, `TC-EE-009` *+9 more* |
| 7 | Leave Management | **07 My Encashment Requests** | 24 | 10 | 14 | 0 | **41.7%** | New | ❌ FAILED | `TC-MER-001`, `TC-MER-002`, `TC-MER-003`, `TC-MER-004`, `TC-MER-007`, `TC-MER-008` *+8 more* |
| 8 | Leave Management | **08 Leave Reports** | 20 | 18 | 2 | 0 | **90.0%** | New | ❌ FAILED | `TC-LR-001`, `TC-LR-V3-003` |

#### Efficiency Delta vs. Previous Batch (`BATCH-008` @ `2026-12-06 16:59:00` → `BATCH-011` @ `2026-12-08 12:30:41`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (205):** `TC-LP-001` *(failed)*, `TC-LP-002`, `TC-LP-003`, `TC-LP-004`, `TC-LP-005` *(failed)*, `TC-LP-006`, `TC-LP-007` *(failed)*, `TC-LP-008` *(failed)*, `TC-LP-009`, `TC-LP-010`, `TC-LP-011`, `TC-LP-012`, `TC-LP-013` *(failed)*, `TC-LP-014` *(failed)*, `TC-LP-V3-001`, `TC-LP-V3-002` *(failed)*, `TC-LP-V3-003`, `TC-LP-V3-004`, `TC-LP-V3-005`, `TC-LP-V3-006`, `TC-LP-V3-007` *(failed)*, `TC-LP-V3-008`, `TC-LP-V3-009` *(failed)*, `TC-LP-V3-010`, `TC-LP-V3-011`, `TC-LP-V3-012`, `TC-LP-V3-013`, `TC-LP-V3-014`, `TC-SL-001` *(failed)*, `TC-SL-002` *(failed)*, `TC-SL-003` *(failed)*, `TC-SL-004` *(failed)*, `TC-SL-005` *(failed)*, `TC-SL-006` *(failed)*, `TC-SL-007` *(failed)*, `TC-SL-008` *(failed)*, `TC-SL-009` *(failed)*, `TC-SL-010` *(failed)*, `TC-SL-011` *(failed)*, `TC-SL-012` *(failed)*, `TC-SL-013` *(failed)*, `TC-SL-V3-001`, `TC-SL-V3-002` *(failed)*, `TC-SL-V3-003` *(failed)*, `TC-SL-V3-004`, `TC-SL-V3-005`, `TC-SL-V3-006` *(failed)*, `TC-SL-V3-007`, `TC-SL-V3-008` *(failed)*, `TC-SL-V3-009` *(failed)*, `TC-SL-V3-010` *(failed)*, `TC-SL-V3-011` *(failed)*, `TC-SL-V3-012` *(failed)*, `TC-SL-V3-013` *(failed)*, `TC-LB-001` *(failed)*, `TC-LB-002`, `TC-LB-003` *(failed)*, `TC-LB-004`, `TC-LB-005` *(failed)*, `TC-LB-006` *(failed)*, `TC-LB-007` *(failed)*, `TC-LB-008` *(failed)*, `TC-LB-009`, `TC-LB-010` *(failed)*, `TC-LB-011` *(failed)*, `TC-LB-012` *(failed)*, `TC-LB-013` *(failed)*, `TC-LB-V3-001`, `TC-LB-V3-002`, `TC-LB-V3-003` *(failed)*, `TC-LB-V3-004`, `TC-LB-V3-005`, `TC-LB-V3-006`, `TC-LB-V3-007` *(failed)*, `TC-LB-V3-008` *(failed)*, `TC-LB-V3-009`, `TC-LB-V3-010`, `TC-LB-V3-011`, `TC-LB-V3-012`, `TC-LB-V3-013`, `TC-ELM-001` *(failed)*, `TC-ELM-002`, `TC-ELM-003` *(failed)*, `TC-ELM-004`, `TC-ELM-005`, `TC-ELM-006`, `TC-ELM-007` *(failed)*, `TC-ELM-008` *(failed)*, `TC-ELM-009`, `TC-ELM-010` *(failed)*, `TC-ELM-011` *(failed)*, `TC-ELM-012` *(failed)*, `TC-ELM-013` *(failed)*, `TC-ELM-014` *(failed)*, `TC-ELM-015` *(failed)*, `TC-ELM-V3-001`, `TC-ELM-V3-002`, `TC-ELM-V3-003` *(failed)*, `TC-ELM-V3-004`, `TC-ELM-V3-005`, `TC-ELM-V3-006`, `TC-ELM-V3-007`, `TC-ELM-V3-008` *(failed)*, `TC-ELM-V3-009`, `TC-ELM-V3-010`, `TC-ELM-V3-011`, `TC-ELM-V3-012`, `TC-ELM-V3-013`, `TC-MLR-001` *(failed)*, `TC-MLR-002`, `TC-MLR-003` *(failed)*, `TC-MLR-004`, `TC-MLR-005`, `TC-MLR-006` *(failed)*, `TC-MLR-007` *(failed)*, `TC-MLR-008` *(failed)*, `TC-MLR-009` *(failed)*, `TC-MLR-010` *(failed)*, `TC-MLR-011` *(failed)*, `TC-MLR-012` *(failed)*, `TC-MLR-013` *(failed)*, `TC-MLR-014` *(failed)*, `TC-MLR-V3-001`, `TC-MLR-V3-002` *(failed)*, `TC-MLR-V3-003` *(failed)*, `TC-MLR-V3-004`, `TC-MLR-V3-005`, `TC-MLR-V3-006`, `TC-MLR-V3-007` *(failed)*, `TC-MLR-V3-008` *(failed)*, `TC-MLR-V3-009`, `TC-MLR-V3-010`, `TC-MLR-V3-011`, `TC-MLR-V3-012`, `TC-MLR-V3-013`, `TC-EE-001` *(failed)*, `TC-EE-002`, `TC-EE-003` *(failed)*, `TC-EE-004`, `TC-EE-005` *(failed)*, `TC-EE-006` *(failed)*, `TC-EE-007` *(failed)*, `TC-EE-008`, `TC-EE-009` *(failed)*, `TC-EE-010` *(failed)*, `TC-EE-011` *(failed)*, `TC-EE-012` *(failed)*, `TC-EE-013` *(failed)*, `TC-EE-V3-001`, `TC-EE-V3-002`, `TC-EE-V3-003` *(failed)*, `TC-EE-V3-004`, `TC-EE-V3-005`, `TC-EE-V3-006` *(failed)*, `TC-EE-V3-007` *(failed)*, `TC-EE-V3-008` *(failed)*, `TC-EE-V3-009`, `TC-EE-V3-010`, `TC-EE-V3-011`, `TC-EE-V3-012`, `TC-EE-V3-013` *(failed)*, `TC-MER-001` *(failed)*, `TC-MER-002` *(failed)*, `TC-MER-003` *(failed)*, `TC-MER-004` *(failed)*, `TC-MER-005`, `TC-MER-006`, `TC-MER-007` *(failed)*, `TC-MER-008` *(failed)*, `TC-MER-009` *(failed)*, `TC-MER-010` *(failed)*, `TC-MER-011` *(failed)*, `TC-MER-V3-001`, `TC-MER-V3-002`, `TC-MER-V3-003` *(failed)*, `TC-MER-V3-004`, `TC-MER-V3-005`, `TC-MER-V3-006` *(failed)*, `TC-MER-V3-007` *(failed)*, `TC-MER-V3-008` *(failed)*, `TC-MER-V3-009`, `TC-MER-V3-010`, `TC-MER-V3-011`, `TC-MER-V3-012`, `TC-MER-V3-013` *(failed)*, `TC-LR-001` *(failed)*, `TC-LR-002`, `TC-LR-003`, `TC-LR-004`, `TC-LR-005`, `TC-LR-006`, `TC-LR-007`, `TC-LR-008`, `TC-LR-009`, `TC-LR-V3-001`, `TC-LR-V3-002`, `TC-LR-V3-003` *(failed)*, `TC-LR-V3-004`, `TC-LR-V3-005`, `TC-LR-V3-006`, `TC-LR-V3-007`, `TC-LR-V3-008`, `TC-LR-V3-009`, `TC-LR-V3-010`, `TC-LR-V3-011`
- **🔁 Still Failing (0):** None

#### Failed Test Cases List (`2026-12-08 12:30:41`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-LP-001` | Leave Management | 01 Leave Policy | Page displays "Leave Policies" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-LP-005` | Leave Management | 01 Leave Policy | Create Leave Policy modal marks mandatory fields (*), blocks empty & whitespace-only subm… | Test timeout of 60000ms exceeded. |
| 3 | `TC-LP-007` | Leave Management | 01 Leave Policy | Create Leave Policy mutual exclusivity & Earned Leave conditional fields submit exact acc… | Test timeout of 60000ms exceeded. |
| 4 | `TC-LP-008` | Leave Management | 01 Leave Policy | Approval Workflow Configuration toggles Line Manager & Department Lead with Skip options … | Error: expect(locator).toBeVisible() failed |
| 5 | `TC-LP-013` | Leave Management | 01 Leave Policy | Details page Actions -> Record Audit History and Delete (Cancel aborts, Confirm deletes &… | Test timeout of 60000ms exceeded. |
| 6 | `TC-LP-014` | Leave Management | 01 Leave Policy | Create Leave Policy blocks max_earned_leave_balance === 0 client-side without calling POS… | Test timeout of 60000ms exceeded. |
| 7 | `TC-LP-V3-002` | Leave Management | 01 Leave Policy | HTTP 500 on fetch, HTTP 400 on create/update, HTTP 500 on delete, and network abort stay … | Test timeout of 60000ms exceeded. |
| 8 | `TC-LP-V3-007` | Leave Management | 01 Leave Policy | Table card header strictly displays "Leave Policies" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 9 | `TC-LP-V3-009` | Leave Management | 01 Leave Policy | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate P… | Error: expect(locator).toContainText(expected) failed |
| 10 | `TC-SL-001` | Leave Management | 02 Signatory Layers | Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and… | Error: expect(locator).toBeVisible() failed |
| 11 | `TC-SL-002` | Leave Management | 02 Signatory Layers | Step 1 Companies search ("Search by company name"), pagination (Page 2), and rows-per-pag… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-SL-003` | Leave Management | 02 Signatory Layers | Step 1 -> Step 2 drill-down (row click & "View Locations") hits GET /fetch-locations/?com… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-SL-004` | Leave Management | 02 Signatory Layers | Step 2 -> Step 3 drill-down hits GET /fetch-leave-types/, renders "Leave Types & Approval… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-SL-005` | Leave Management | 02 Signatory Layers | Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state ("… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-SL-006` | Leave Management | 02 Signatory Layers | Clicking signatory chip or "+1 more" badge opens SignatoryListModal with 5-column employe… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-SL-007` | Leave Management | 02 Signatory Layers | Feature Audit History opens modal, hits GET /leave-signatory-layers/model-history/, displ… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-SL-008` | Leave Management | 02 Signatory Layers | Create Signatory Layer modal pre-selects Company/Policy/Location, validates empty signato… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-SL-009` | Leave Management | 02 Signatory Layers | Bulk Create Signatory Layers modal validates policies & layers, adds/removes Layer 2 dyna… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-SL-010` | Leave Management | 02 Signatory Layers | Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit moda… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-SL-011` | Leave Management | 02 Signatory Layers | Step 3 Row Actions -> Record Audit History hits GET /201/history/ and Delete modal cancel… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-SL-012` | Leave Management | 02 Signatory Layers | Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Ass… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-SL-013` | Leave Management | 02 Signatory Layers | Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-SL-V3-002` | Leave Management | 02 Signatory Layers | HTTP 500 on fetch-companies/fetch-leave-types, HTTP 400 on create/bulk-create/update, and… | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-SL-V3-003` | Leave Management | 02 Signatory Layers | Loading spinners appear cleanly while Step 1 list, Step 3 leave types, policy layers, and… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-SL-V3-006` | Leave Management | 02 Signatory Layers | Read-only user (leave-signatory-layers: view=true only) drills down to Step 3 & Details w… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-SL-V3-008` | Leave Management | 02 Signatory Layers | Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents d… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-SL-V3-009` | Leave Management | 02 Signatory Layers | Hard Reload preserves Step 3 URL context, Browser Back returns Step 3 -> Step 2 -> Step 1… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-SL-V3-011` | Leave Management | 02 Signatory Layers | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-SL-V3-012` | Leave Management | 02 Signatory Layers | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-SL-V3-013` | Leave Management | 02 Signatory Layers | Zero critical console or runtime errors across full Signatory Layers 3-step drill-down, m… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-LB-001` | Leave Management | 03 Leave Balance | Page displays "Leave Balances" heading, Filters starts minimized by default, and hits ini… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-LB-003` | Leave Management | 03 Leave Balance | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (… | Error: expect(locator).toBeVisible() failed |
| 34 | `TC-LB-005` | Leave Management | 03 Leave Balance | Create Leave Balance modal disables Create Balance until required fields are chosen, dism… | Error: expect(locator).toBeDisabled() failed |
| 35 | `TC-LB-006` | Leave Management | 03 Leave Balance | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cl… | Error: expect(locator).toContainText(expected) failed |
| 36 | `TC-LB-007` | Leave Management | 03 Leave Balance | Table renders all 10 columns, metric badges, search placeholder ("Search by employee id, … | Error: expect(locator).toBeVisible() failed |
| 37 | `TC-LB-008` | Leave Management | 03 Leave Balance | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carr… | Error: expect(locator).toContainText(expected) failed |
| 38 | `TC-LB-010` | Leave Management | 03 Leave Balance | Clicking a balance row navigates to Details (/301), displays Overview, Annual Entitlement… | Error: expect(locator).toBeVisible() failed |
| 39 | `TC-LB-011` | Leave Management | 03 Leave Balance | Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updated … | Test timeout of 60000ms exceeded. |
| 40 | `TC-LB-012` | Leave Management | 03 Leave Balance | Details page Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST … | Test timeout of 60000ms exceeded. |
| 41 | `TC-LB-013` | Leave Management | 03 Leave Balance | Earned Leave Balance Details (/302) displays "Earned This Year" metric and clean empty st… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-LB-V3-003` | Leave Management | 03 Leave Balance | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 43 | `TC-LB-V3-007` | Leave Management | 03 Leave Balance | Table card header strictly displays "Employee Leave Balances" and renders exactly 1 visib… | Error: expect(locator).toContainText(expected) failed |
| 44 | `TC-LB-V3-008` | Leave Management | 03 Leave Balance | Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents … | Test timeout of 60000ms exceeded. |
| 45 | `TC-ELM-001` | Leave Management | 04 Employee Leave Management | Page displays "Leave Management" heading, Filters starts minimized by default, and hits i… | Error: expect(locator).toBeVisible() failed |
| 46 | `TC-ELM-003` | Leave Management | 04 Employee Leave Management | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query par… | Error: expect(locator).toBeVisible() failed |
| 47 | `TC-ELM-007` | Leave Management | 04 Employee Leave Management | Export Leave Request Summary modal disables date range when Specific Date is picked, supp… | Test timeout of 60000ms exceeded. |
| 48 | `TC-ELM-008` | Leave Management | 04 Employee Leave Management | Table displays all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per… | Error: expect(locator).toBeVisible() failed |
| 49 | `TC-ELM-010` | Leave Management | 04 Employee Leave Management | Clicking a leave request row opens Details (/701), renders Employee Details, Leave Detail… | Error: expect(locator).toBeVisible() failed |
| 50 | `TC-ELM-011` | Leave Management | 04 Employee Leave Management | Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /70… | Error: expect(locator).toBeVisible() failed |
| 51 | `TC-ELM-012` | Leave Management | 04 Employee Leave Management | Details page Signatory Approvals modal opens multi-layer flow, requires comment for Rejec… | Error: expect(locator).toContainText(expected) failed |
| 52 | `TC-ELM-013` | Leave Management | 04 Employee Leave Management | Details page Actions -> Edit opens pre-filled Edit Leave Request modal (with preview excl… | Test timeout of 60000ms exceeded. |
| 53 | `TC-ELM-014` | Leave Management | 04 Employee Leave Management | Details page Actions -> Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/), Expor… | Test timeout of 60000ms exceeded. |
| 54 | `TC-ELM-015` | Leave Management | 04 Employee Leave Management | Details page Back button returns to list preserving company context and non-editable/non-… | Error: expect(locator).toBeVisible() failed |
| 55 | `TC-ELM-V3-003` | Leave Management | 04 Employee Leave Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 56 | `TC-ELM-V3-008` | Leave Management | 04 Employee Leave Management | Create Leave Request preserves typed Reason on HTTP 400 and double-submit lock prevents d… | Test timeout of 60000ms exceeded. |
| 57 | `TC-MLR-001` | Leave Management | 05 My Leave Requests | Page displays "My Leave Requests" heading, 2 tabs ("My Requests" active & "Leave Balance"… | Error: expect(locator).toBeVisible() failed |
| 58 | `TC-MLR-003` | Leave Management | 05 My Leave Requests | Leave Policy, Status, Start Date, and End Date filters pass exact query params; Reset, co… | Error: expect(locator).toBeVisible() failed |
| 59 | `TC-MLR-006` | Leave Management | 05 My Leave Requests | Apply for Leave modal loads policies & breakdown, toggles Policy Terms, blocks 0-usable p… | Error: expect(locator).toBeVisible() failed |
| 60 | `TC-MLR-007` | Leave Management | 05 My Leave Requests | Apply for Leave modal blocks submission when leave-request-preview returns can_submit=fal… | Error: expect(locator).toBeVisible() failed |
| 61 | `TC-MLR-008` | Leave Management | 05 My Leave Requests | My Requests table displays all 7 columns, search placeholder ("search by leave policy typ… | Error: expect(locator).toContainText(expected) failed |
| 62 | `TC-MLR-009` | Leave Management | 05 My Leave Requests | Clicking a request row opens Details (/801), displays 4 KPI tiles, "Leave Specifications"… | Error: expect(locator).toBeVisible() failed |
| 63 | `TC-MLR-010` | Leave Management | 05 My Leave Requests | Details page image attachment opens lightbox preview modal with Download Original link an… | Error: expect(locator).toBeVisible() failed |
| 64 | `TC-MLR-011` | Leave Management | 05 My Leave Requests | Details page Signatory Approvals opens multi-layer flow modal with workflow summary and c… | Error: expect(locator).toContainText(expected) failed |
| 65 | `TC-MLR-012` | Leave Management | 05 My Leave Requests | Details page Actions -> Edit opens pre-filled "Edit Leave Request #801" modal (with leave… | Test timeout of 60000ms exceeded. |
| 66 | `TC-MLR-013` | Leave Management | 05 My Leave Requests | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /801/cancel/) and Export P… | Test timeout of 60000ms exceeded. |
| 67 | `TC-MLR-014` | Leave Management | 05 My Leave Requests | Details page for completed request (/802) without terms/docs hides optional cards & Edit/… | Error: expect(locator).toBeVisible() failed |
| 68 | `TC-MLR-V3-002` | Leave Management | 05 My Leave Requests | HTTP 500 on fetch/leave-balance, HTTP 400 on create/update, and network abort stay crash-… | Error: expect(locator).toBeVisible() failed |
| 69 | `TC-MLR-V3-003` | Leave Management | 05 My Leave Requests | Loading spinners appear cleanly while list, balance tab, and details API calls are pendin… | Error: expect(locator).toBeVisible() failed |
| 70 | `TC-MLR-V3-007` | Leave Management | 05 My Leave Requests | Table card header strictly displays "Leave Requests" and renders exactly 1 visible table … | Error: expect(locator).toContainText(expected) failed |
| 71 | `TC-MLR-V3-008` | Leave Management | 05 My Leave Requests | Apply for Leave modal preserves typed Reason on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 72 | `TC-EE-001` | Leave Management | 06 Employee Encashment Management | Page displays "Employee Encashment Management" heading, Filters starts minimized by defau… | Error: expect(locator).toBeVisible() failed |
| 73 | `TC-EE-003` | Leave Management | 06 Employee Encashment Management | Employee, Status, and Year filters pass exact query params; Reset, collapsed chip (x), an… | Error: expect(locator).toBeVisible() failed |
| 74 | `TC-EE-005` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request modal loads employee encashable metrics, calculates li… | Error: expect(locator).toBeVisible() failed |
| 75 | `TC-EE-006` | Leave Management | 06 Employee Encashment Management | Create Employee Encashment Request locks form & disables submit when employee is policy-i… | Error: expect(locator).toBeVisible() failed |
| 76 | `TC-EE-007` | Leave Management | 06 Employee Encashment Management | Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Orig… | Error: Expected column "Request ID" |
| 77 | `TC-EE-009` | Leave Management | 06 Employee Encashment Management | Clicking a row opens Details (/601), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 78 | `TC-EE-010` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #601" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 79 | `TC-EE-011` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Submit hits POST /601/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 80 | `TC-EE-012` | Leave Management | 06 Employee Encashment Management | Details page Actions -> Cancel Request (Cancel + Confirm PATCH /601/cancel/) and Record A… | Error: expect(locator).toBeVisible() failed |
| 81 | `TC-EE-013` | Leave Management | 06 Employee Encashment Management | Finalized Details (/602) with can_edit=false, can_submit=false, can_cancel=false hides wo… | Error: expect(locator).toBeVisible() failed |
| 82 | `TC-EE-V3-003` | Leave Management | 06 Employee Encashment Management | Loading spinners appear cleanly while list and details API calls are pending and clear on… | Error: expect(locator).toBeVisible() failed |
| 83 | `TC-EE-V3-006` | Leave Management | 06 Employee Encashment Management | Read-only user (hr-encashment: view=true only) sees list & details while Create Encashmen… | Error: expect(locator).toBeVisible() failed |
| 84 | `TC-EE-V3-007` | Leave Management | 06 Employee Encashment Management | List view renders single visible table with expected "Employee Encashment Management" hea… | Error: expect(locator).toBeVisible() failed |
| 85 | `TC-EE-V3-008` | Leave Management | 06 Employee Encashment Management | Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents … | Error: expect(locator).toBeVisible() failed |
| 86 | `TC-EE-V3-013` | Leave Management | 06 Employee Encashment Management | Zero critical console or runtime errors across Employee Encashment list, filters, modals,… | Error: expect(locator).toBeVisible() failed |
| 87 | `TC-MER-001` | Leave Management | 07 My Encashment Requests | Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligibl… | Error: expect(locator).toBeVisible() failed |
| 88 | `TC-MER-002` | Leave Management | 07 My Encashment Requests | Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View R… | Error: expect(locator).toBeDisabled() failed |
| 89 | `TC-MER-003` | Leave Management | 07 My Encashment Requests | Status and Year filters pass exact query params; Reset lifecycle and collapsed filter chi… | Error: expect(locator).toBeVisible() failed |
| 90 | `TC-MER-004` | Leave Management | 07 My Encashment Requests | Request Leave Encashment modal displays policy context, calculates live payout, validates… | Error: expect(locator).toBeVisible() failed |
| 91 | `TC-MER-007` | Leave Management | 07 My Encashment Requests | Clicking a row opens Details (/901), renders "Encashment Request Overview", "Employee Inf… | Error: expect(locator).toBeVisible() failed |
| 92 | `TC-MER-008` | Leave Management | 07 My Encashment Requests | Details page Actions -> Edit opens pre-filled "Edit Encashment Request #901" modal, valid… | Error: expect(locator).toBeVisible() failed |
| 93 | `TC-MER-009` | Leave Management | 07 My Encashment Requests | Details page Actions -> Submit hits POST /901/submit/ and reloads details cleanly [Checkl… | Error: expect(locator).toBeVisible() failed |
| 94 | `TC-MER-010` | Leave Management | 07 My Encashment Requests | Details page Actions -> Cancel Request cancels cleanly on dismiss and hits PATCH /901/can… | Error: expect(locator).toBeVisible() failed |
| 95 | `TC-MER-011` | Leave Management | 07 My Encashment Requests | Finalized Details (/902) with can_edit/can_submit/can_cancel=false hides workflow mutatio… | Error: expect(locator).toBeVisible() failed |
| 96 | `TC-MER-V3-003` | Leave Management | 07 My Encashment Requests | Loading spinners appear cleanly while banner, list, and details API calls are pending and… | Error: expect(locator).toBeVisible() failed |
| 97 | `TC-MER-V3-006` | Leave Management | 07 My Encashment Requests | Read-only user (employee-encashment: view=true only) sees list & details while Request En… | Error: expect(locator).toBeVisible() failed |
| 98 | `TC-MER-V3-007` | Leave Management | 07 My Encashment Requests | List view renders single visible table under "My Encashment Requests" heading [Checklist … | Error: expect(locator).toBeVisible() failed |
| 99 | `TC-MER-V3-008` | Leave Management | 07 My Encashment Requests | Create modal preserves entered Days & Comments on HTTP 400 and double-submit lock prevent… | Error: expect(locator).toBeVisible() failed |
| 100 | `TC-MER-V3-013` | Leave Management | 07 My Encashment Requests | Zero critical console or runtime errors across My Encashment Requests banner, filters, mo… | Error: expect(locator).toBeVisible() failed |
| 101 | `TC-LR-001` | Leave Management | 08 Leave Reports | Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hit… | Error: expect(locator).toBeVisible() failed |
| 102 | `TC-LR-V3-003` | Leave Management | 08 Leave Reports | Loading spinners appear cleanly while catalogue and preview API calls are pending and cle… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-010 — `2026-12-08 12:13:51` | `http://localhost:3010` | ❌ FAILED

- **Batch Timestamp:** `2026-12-08 12:13:51` *(Run ID: `RUN-431384` | Duration: `10m 13s`)*
- **Scope:** Leave Management (All 8 Sub-Modules: 01 to 08) — **Note:** Leave Management Old Baseline (nexora-hrm-frontend/TCL-HRM-SITE) - Full 8-Module Suite
- **Batch Totals:** **205** Total | **203** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.0%** (Initial Baseline)

#### Feature / Module Summary (`2026-12-08 12:13:51`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leave Management** | 8 | **205** | 203 | 2 | 0 | **99.0%** | Baseline | ❌ FAILED | `TC-SL-V3-010`, `TC-EE-V3-008` |

#### Sub-Module Breakdown (`2026-12-08 12:13:51`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Leave Management | **01 Leave Policy** | 28 | 28 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |
| 2 | Leave Management | **02 Signatory Layers** | 26 | 25 | 1 | 0 | **96.2%** | Baseline | ❌ FAILED | `TC-SL-V3-010` |
| 3 | Leave Management | **03 Leave Balance** | 26 | 26 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |
| 4 | Leave Management | **04 Employee Leave Management** | 28 | 28 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |
| 5 | Leave Management | **05 My Leave Requests** | 27 | 27 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |
| 6 | Leave Management | **06 Employee Encashment Management** | 26 | 25 | 1 | 0 | **96.2%** | Baseline | ❌ FAILED | `TC-EE-V3-008` |
| 7 | Leave Management | **07 My Encashment Requests** | 24 | 24 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |
| 8 | Leave Management | **08 Leave Reports** | 20 | 20 | 0 | 0 | **100.0%** | Baseline | ✅ PASSED | None |

#### Failed Test Cases List (`2026-12-08 12:13:51`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-SL-V3-010` | Leave Management | 02 Signatory Layers | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: Responsive horizontal overflow on Mobile Small (360x800 Android): 222px |
| 2 | `TC-EE-V3-008` | Leave Management | 06 Employee Encashment Management | Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents … | Error: expect(page).toHaveURL(expected) failed |

---

### 🕒 BATCH-009 — `2026-12-06 17:44:19` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 17:44:19` *(Run ID: `RUN-459068` | Duration: `13m 24s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **279** Total | **277** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.3%** (-0.3% 📉 vs `BATCH-007`)

#### Feature / Module Summary (`2026-12-06 17:44:19`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 277 | 2 | 0 | **99.3%** | -0.3% 📉 | ❌ FAILED | `TC-AS-V3-012`, `TC-CH-V3-018` |

#### Sub-Module Breakdown (`2026-12-06 17:44:19`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 40 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 2 | Attendance | **02 Manual Attendance** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 3 | Attendance | **03 Attendance Settings** | 31 | 30 | 1 | 0 | **96.8%** | -3.2% 📉 | ❌ FAILED | `TC-AS-V3-012` |
| 4 | Attendance | **04 Company Holiday** | 42 | 41 | 1 | 0 | **97.6%** | 0.0% ➖ | ❌ FAILED | `TC-CH-V3-018` |
| 5 | Attendance | **05 Employee Regularization** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 6 | Attendance | **06 Record Attendance** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 7 | Attendance | **07 Overtime Management** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 8 | Attendance | **08 My Regularization Request** | 27 | 27 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 9 | Attendance | **09 Attendance Reports** | 22 | 22 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-007` @ `2026-12-06 16:42:30` → `BATCH-009` @ `2026-12-06 17:44:19`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (1):** `TC-AS-V3-012`
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (1):** `TC-CH-V3-018`

#### Failed Test Cases List (`2026-12-06 17:44:19`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 2 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Error: expect(received).toBe(expected) // Object.is equality |

---

### 🕒 BATCH-008 — `2026-12-06 16:59:00` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 16:59:00` *(Run ID: `RUN-740313` | Duration: `22m 53s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **279** Total | **232** Passed | **47** Failed | **0** Skipped | **Pass Rate: 83.2%** (-1.4% 📉 vs `BATCH-006`)

#### Feature / Module Summary (`2026-12-06 16:59:00`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 232 | 47 | 0 | **83.2%** | -1.4% 📉 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017`, `TC-MA-001`, `TC-MA-011` *+41 more* |

#### Sub-Module Breakdown (`2026-12-06 16:59:00`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 36 | 4 | 0 | **90.0%** | 0.0% ➖ | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017` |
| 2 | Attendance | **02 Manual Attendance** | 33 | 25 | 8 | 0 | **75.8%** | -3.0% 📉 | ❌ FAILED | `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007` *+2 more* |
| 3 | Attendance | **03 Attendance Settings** | 31 | 28 | 3 | 0 | **90.3%** | 0.0% ➖ | ❌ FAILED | `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-015` |
| 4 | Attendance | **04 Company Holiday** | 42 | 30 | 12 | 0 | **71.4%** | 0.0% ➖ | ❌ FAILED | `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004` *+6 more* |
| 5 | Attendance | **05 Employee Regularization** | 28 | 25 | 3 | 0 | **89.3%** | 0.0% ➖ | ❌ FAILED | `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008` |
| 6 | Attendance | **06 Record Attendance** | 28 | 24 | 4 | 0 | **85.7%** | -3.6% 📉 | ❌ FAILED | `TC-RA-001`, `TC-RA-004`, `TC-RA-V3-003`, `TC-RA-V3-007` |
| 7 | Attendance | **07 Overtime Management** | 28 | 22 | 6 | 0 | **78.6%** | -3.5% 📉 | ❌ FAILED | `TC-OT-001`, `TC-OT-005`, `TC-OT-011`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-OT-V3-012` |
| 8 | Attendance | **08 My Regularization Request** | 27 | 23 | 4 | 0 | **85.2%** | 0.0% ➖ | ❌ FAILED | `TC-MR-001`, `TC-MR-008`, `TC-MR-V3-007`, `TC-MR-V3-008` |
| 9 | Attendance | **09 Attendance Reports** | 22 | 19 | 3 | 0 | **86.4%** | -4.5% 📉 | ❌ FAILED | `TC-AR-001`, `TC-AR-005`, `TC-AR-V3-008` |

#### Efficiency Delta vs. Previous Batch (`BATCH-006` @ `2026-12-06 16:15:45` → `BATCH-008` @ `2026-12-06 16:59:00`)

- **✅ Newly Fixed (0):** None
- **🚨 New Regressions (4):** `TC-MA-V3-014`, `TC-RA-V3-003`, `TC-OT-011`, `TC-AR-005`
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (43):** `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017`, `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007`, `TC-MA-V3-012`, `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-015`, `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004`, `TC-CH-V3-005`, `TC-CH-V3-006`, `TC-CH-V3-012`, `TC-CH-V3-013`, `TC-CH-V3-018`, `TC-CH-ESH-004`, `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008`, `TC-RA-001`, `TC-RA-004`, `TC-RA-V3-007`, `TC-OT-001`, `TC-OT-005`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-OT-V3-012`, `TC-MR-001`, `TC-MR-008`, `TC-MR-V3-007`, `TC-MR-V3-008`, `TC-AR-001`, `TC-AR-V3-008`

#### Failed Test Cases List (`2026-12-06 16:59:00`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-WS-V3-006` | Attendance | 01 Work Shifts | WorkShifts main list table header displays exact title "Workshifts List" and renders exac… | Error: expect(locator).toContainText(expected) failed |
| 3 | `TC-WS-V3-012` | Attendance | 01 Work Shifts | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-WS-V3-017` | Attendance | 01 Work Shifts | Create Work Shift prevents double-submit on slow POST, preserves typed data on HTTP 400, … | Error: expect(received).toBe(expected) // Object.is equality |
| 5 | `TC-MA-001` | Attendance | 02 Manual Attendance | Page displays title "Manual Attendance", filters, and employee attendance table [Checklis… | Error: expect(locator).toBeVisible() failed |
| 6 | `TC-MA-011` | Attendance | 02 Manual Attendance | Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [C… | Error: expect(locator).toBeVisible() failed |
| 7 | `TC-MA-012` | Attendance | 02 Manual Attendance | Inline editing a new/absent employee row hits POST create API with valid payload [Checkli… | Error: expect(locator).toBeVisible() failed |
| 8 | `TC-MA-V3-002` | Attendance | 02 Manual Attendance | Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4] | Test timeout of 60000ms exceeded. |
| 9 | `TC-MA-V3-006` | Attendance | 02 Manual Attendance | Filter section is minimized (collapsed) by default on first page load and expands on clic… | Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance |
| 10 | `TC-MA-V3-007` | Attendance | 02 Manual Attendance | Manual Attendance table header displays exact title "Manual Attendance List" and renders … | Error: expect(locator).toContainText(expected) failed |
| 11 | `TC-MA-V3-012` | Attendance | 02 Manual Attendance | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-MA-V3-014` | Attendance | 02 Manual Attendance | Loading spinner appears cleanly while list-employees API is pending and clears once rows … | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 15 | `TC-AS-V3-015` | Attendance | 03 Attendance Settings | Edit Settings prevents double-submit, preserves values on 400 error, resets dirty fields … | Test timeout of 60000ms exceeded. |
| 16 | `TC-CH-001` | Attendance | 04 Company Holiday | Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filte… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-CH-006` | Attendance | 04 Company Holiday | Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty… | Error: expect(locator).toContainText(expected) failed |
| 18 | `TC-CH-010` | Attendance | 04 Company Holiday | Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/detai… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-CH-011` | Attendance | 04 Company Holiday | Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View ope… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-CH-016` | Attendance | 04 Company Holiday | Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-CH-V3-004` | Attendance | 04 Company Holiday | Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are… | Error: expect(locator).toHaveCount(expected) failed |
| 22 | `TC-CH-V3-005` | Attendance | 04 Company Holiday | Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves … | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-CH-V3-006` | Attendance | 04 Company Holiday | Company Holiday table header displays exact title "Company Holidays List" and renders exa… | Error: expect(locator).toContainText(expected) failed |
| 24 | `TC-CH-V3-012` | Attendance | 04 Company Holiday | Modals close cleanly via keyboard Escape key and header close (x) button without submitti… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-CH-V3-013` | Attendance | 04 Company Holiday | Loading spinners appear cleanly while list and holiday details API responses are pending … | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Test timeout of 60000ms exceeded. |
| 27 | `TC-CH-ESH-004` | Attendance | 04 Company Holiday | Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (G… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-ER-001` | Attendance | 05 Employee Regularization | Page displays "Employee Regularization Requests" heading, Filters minimized by default wi… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-ER-V3-007` | Attendance | 05 Employee Regularization | List table header strictly displays "Employee Regularization List" and renders exactly 1 … | Error: expect(locator).toContainText(expected) failed |
| 30 | `TC-ER-V3-008` | Attendance | 05 Employee Regularization | Details page displays "Employee Regularization Details" heading and exact 3 section cards… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-RA-001` | Attendance | 06 Record Attendance | Page displays "Attendance Records" heading, Filters minimized by default with expand opti… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-RA-004` | Attendance | 06 Record Attendance | Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading … | Error: expect(page).not.toHaveURL(expected) failed |
| 33 | `TC-RA-V3-003` | Attendance | 06 Record Attendance | Loading spinners appear cleanly while list and NotesModal detail APIs are pending and cle… | Error: expect(locator).toBeVisible() failed |
| 34 | `TC-RA-V3-007` | Attendance | 06 Record Attendance | Table card header strictly displays "Attendance Records" and renders exactly 1 visible ta… | Error: expect(locator).toContainText(expected) failed |
| 35 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: expect(locator).toBeVisible() failed |
| 36 | `TC-OT-005` | Attendance | 07 Overtime Management | Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View… | Error: expect(locator).toBeVisible() failed |
| 37 | `TC-OT-011` | Attendance | 07 Overtime Management | Add Overtime Record modal validates fields & numeric bounds (hours 0-24, rate >= 0) and s… | Error: expect(received).toBe(expected) // Object.is equality |
| 38 | `TC-OT-V3-006` | Attendance | 07 Overtime Management | Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edi… | Error: expect(locator).toHaveCount(expected) failed |
| 39 | `TC-OT-V3-007` | Attendance | 07 Overtime Management | Table card header strictly displays "Overtime List" and renders exactly 1 visible table [… | Error: expect(locator).toContainText(expected) failed |
| 40 | `TC-OT-V3-012` | Attendance | 07 Overtime Management | Edit->Create zero stale state leak, form data preserved on HTTP 400, double-submit lock, … | Test timeout of 60000ms exceeded. |
| 41 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Error: expect(locator).toBeDisabled() failed |
| 43 | `TC-MR-V3-007` | Attendance | 08 My Regularization Request | Strict table card header title displays "My Regularization Request List" with exactly 1 v… | Error: expect(locator).toBeVisible() failed |
| 44 | `TC-MR-V3-008` | Attendance | 08 My Regularization Request | Details page displays "Regularization Request Details" heading and all 3 section cards fo… | Error: expect(locator).toBeVisible() failed |
| 45 | `TC-AR-001` | Attendance | 09 Attendance Reports | Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report car… | Error: expect(locator).toBeVisible() failed |
| 46 | `TC-AR-005` | Attendance | 09 Attendance Reports | Report Filters start minimized by default and expand showing all expected fields and plac… | Error: Report Filters must start minimized (collapsed) by default. |
| 47 | `TC-AR-V3-008` | Attendance | 09 Attendance Reports | Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exac… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-007 — `2026-12-06 16:42:30` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 16:42:30` *(Run ID: `RUN-750171` | Duration: `12m 23s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **279** Total | **278** Passed | **1** Failed | **0** Skipped | **Pass Rate: 99.6%** (+0.3% 📈 vs `BATCH-005`)

#### Feature / Module Summary (`2026-12-06 16:42:30`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 278 | 1 | 0 | **99.6%** | +0.3% 📈 | ❌ FAILED | `TC-CH-V3-018` |

#### Sub-Module Breakdown (`2026-12-06 16:42:30`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 40 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 2 | Attendance | **02 Manual Attendance** | 33 | 33 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 3 | Attendance | **03 Attendance Settings** | 31 | 31 | 0 | 0 | **100.0%** | +3.2% 📈 | ✅ PASSED | None |
| 4 | Attendance | **04 Company Holiday** | 42 | 41 | 1 | 0 | **97.6%** | 0.0% ➖ | ❌ FAILED | `TC-CH-V3-018` |
| 5 | Attendance | **05 Employee Regularization** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 6 | Attendance | **06 Record Attendance** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 7 | Attendance | **07 Overtime Management** | 28 | 28 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 8 | Attendance | **08 My Regularization Request** | 27 | 27 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |
| 9 | Attendance | **09 Attendance Reports** | 22 | 22 | 0 | 0 | **100.0%** | 0.0% ➖ | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-005` @ `2026-12-06 15:20:48` → `BATCH-007` @ `2026-12-06 16:42:30`)

- **✅ Newly Fixed (1):** `TC-AS-V3-012`
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (1):** `TC-CH-V3-018`

#### Failed Test Cases List (`2026-12-06 16:42:30`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Error: expect(received).toBe(expected) // Object.is equality |

---

### 🕒 BATCH-006 — `2026-12-06 16:15:45` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 16:15:45` *(Run ID: `RUN-145913` | Duration: `22m 43s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09) — **Note:** New Refactored Frontend (TCL-HRM-SITE-TEST) - Full 279-test Suite
- **Batch Totals:** **279** Total | **236** Passed | **43** Failed | **0** Skipped | **Pass Rate: 84.6%** (+4.9% 📈 vs `BATCH-002`)

#### Feature / Module Summary (`2026-12-06 16:15:45`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 236 | 43 | 0 | **84.6%** | +4.9% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017`, `TC-MA-001`, `TC-MA-011` *+37 more* |

#### Sub-Module Breakdown (`2026-12-06 16:15:45`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 36 | 4 | 0 | **90.0%** | +0.5% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-017` |
| 2 | Attendance | **02 Manual Attendance** | 33 | 26 | 7 | 0 | **78.8%** | +1.4% 📈 | ❌ FAILED | `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007` *+1 more* |
| 3 | Attendance | **03 Attendance Settings** | 31 | 28 | 3 | 0 | **90.3%** | -3.0% 📉 | ❌ FAILED | `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-015` |
| 4 | Attendance | **04 Company Holiday** | 42 | 30 | 12 | 0 | **71.4%** | +6.4% 📈 | ❌ FAILED | `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004` *+6 more* |
| 5 | Attendance | **05 Employee Regularization** | 28 | 25 | 3 | 0 | **89.3%** | +4.1% 📈 | ❌ FAILED | `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008` |
| 6 | Attendance | **06 Record Attendance** | 28 | 25 | 3 | 0 | **89.3%** | +12.4% 📈 | ❌ FAILED | `TC-RA-001`, `TC-RA-004`, `TC-RA-V3-007` |
| 7 | Attendance | **07 Overtime Management** | 28 | 23 | 5 | 0 | **82.1%** | -3.1% 📉 | ❌ FAILED | `TC-OT-001`, `TC-OT-005`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-OT-V3-012` |
| 8 | Attendance | **08 My Regularization Request** | 27 | 23 | 4 | 0 | **85.2%** | +16.0% 📈 | ❌ FAILED | `TC-MR-001`, `TC-MR-008`, `TC-MR-V3-007`, `TC-MR-V3-008` |
| 9 | Attendance | **09 Attendance Reports** | 22 | 20 | 2 | 0 | **90.9%** | +14.7% 📈 | ❌ FAILED | `TC-AR-001`, `TC-AR-V3-008` |

#### Efficiency Delta vs. Previous Batch (`BATCH-002` @ `2026-12-06 11:18:17` → `BATCH-006` @ `2026-12-06 16:15:45`)

- **✅ Newly Fixed (15):** `TC-WS-V3-014`, `TC-CH-ESH-003`, `TC-CH-ESH-005`, `TC-CH-ESH-006`, `TC-ER-V3-012`, `TC-RA-008`, `TC-RA-V3-003`, `TC-RA-V3-011`, `TC-MR-005`, `TC-MR-007`, `TC-MR-V3-006`, `TC-MR-V3-012`, `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007`
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (13):** `TC-WS-V3-017` *(failed)*, `TC-WS-V3-018`, `TC-MA-V3-018`, `TC-MA-V3-019`, `TC-AS-V3-015` *(failed)*, `TC-CH-V3-018` *(failed)*, `TC-CH-ESH-007`, `TC-ER-V3-013`, `TC-RA-V3-012`, `TC-RA-V3-013`, `TC-OT-V3-012` *(failed)*, `TC-MR-V3-013`, `TC-AR-V3-013`
- **🔁 Still Failing (39):** `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007`, `TC-MA-V3-012`, `TC-AS-001`, `TC-AS-V3-012`, `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004`, `TC-CH-V3-005`, `TC-CH-V3-006`, `TC-CH-V3-012`, `TC-CH-V3-013`, `TC-CH-ESH-004`, `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008`, `TC-RA-001`, `TC-RA-004`, `TC-RA-V3-007`, `TC-OT-001`, `TC-OT-005`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-MR-001`, `TC-MR-008`, `TC-MR-V3-007`, `TC-MR-V3-008`, `TC-AR-001`, `TC-AR-V3-008`

#### Failed Test Cases List (`2026-12-06 16:15:45`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-WS-V3-006` | Attendance | 01 Work Shifts | WorkShifts main list table header displays exact title "Workshifts List" and renders exac… | Error: expect(locator).toContainText(expected) failed |
| 3 | `TC-WS-V3-012` | Attendance | 01 Work Shifts | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-WS-V3-017` | Attendance | 01 Work Shifts | Create Work Shift prevents double-submit on slow POST, preserves typed data on HTTP 400, … | Error: expect(received).toBe(expected) // Object.is equality |
| 5 | `TC-MA-001` | Attendance | 02 Manual Attendance | Page displays title "Manual Attendance", filters, and employee attendance table [Checklis… | Error: expect(locator).toBeVisible() failed |
| 6 | `TC-MA-011` | Attendance | 02 Manual Attendance | Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [C… | Error: expect(locator).toBeVisible() failed |
| 7 | `TC-MA-012` | Attendance | 02 Manual Attendance | Inline editing a new/absent employee row hits POST create API with valid payload [Checkli… | Error: expect(locator).toBeVisible() failed |
| 8 | `TC-MA-V3-002` | Attendance | 02 Manual Attendance | Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4] | Test timeout of 60000ms exceeded. |
| 9 | `TC-MA-V3-006` | Attendance | 02 Manual Attendance | Filter section is minimized (collapsed) by default on first page load and expands on clic… | Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance |
| 10 | `TC-MA-V3-007` | Attendance | 02 Manual Attendance | Manual Attendance table header displays exact title "Manual Attendance List" and renders … | Error: expect(locator).toContainText(expected) failed |
| 11 | `TC-MA-V3-012` | Attendance | 02 Manual Attendance | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 14 | `TC-AS-V3-015` | Attendance | 03 Attendance Settings | Edit Settings prevents double-submit, preserves values on 400 error, resets dirty fields … | Test timeout of 60000ms exceeded. |
| 15 | `TC-CH-001` | Attendance | 04 Company Holiday | Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filte… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-CH-006` | Attendance | 04 Company Holiday | Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty… | Error: expect(locator).toContainText(expected) failed |
| 17 | `TC-CH-010` | Attendance | 04 Company Holiday | Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/detai… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-CH-011` | Attendance | 04 Company Holiday | Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View ope… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-CH-016` | Attendance | 04 Company Holiday | Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears… | Error: expect(locator).toBeVisible() failed |
| 20 | `TC-CH-V3-004` | Attendance | 04 Company Holiday | Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are… | Error: expect(locator).toHaveCount(expected) failed |
| 21 | `TC-CH-V3-005` | Attendance | 04 Company Holiday | Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves … | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-CH-V3-006` | Attendance | 04 Company Holiday | Company Holiday table header displays exact title "Company Holidays List" and renders exa… | Error: expect(locator).toContainText(expected) failed |
| 23 | `TC-CH-V3-012` | Attendance | 04 Company Holiday | Modals close cleanly via keyboard Escape key and header close (x) button without submitti… | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-CH-V3-013` | Attendance | 04 Company Holiday | Loading spinners appear cleanly while list and holiday details API responses are pending … | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Test timeout of 60000ms exceeded. |
| 26 | `TC-CH-ESH-004` | Attendance | 04 Company Holiday | Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (G… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-ER-001` | Attendance | 05 Employee Regularization | Page displays "Employee Regularization Requests" heading, Filters minimized by default wi… | Error: expect(locator).toBeVisible() failed |
| 28 | `TC-ER-V3-007` | Attendance | 05 Employee Regularization | List table header strictly displays "Employee Regularization List" and renders exactly 1 … | Error: expect(locator).toContainText(expected) failed |
| 29 | `TC-ER-V3-008` | Attendance | 05 Employee Regularization | Details page displays "Employee Regularization Details" heading and exact 3 section cards… | Error: expect(locator).toBeVisible() failed |
| 30 | `TC-RA-001` | Attendance | 06 Record Attendance | Page displays "Attendance Records" heading, Filters minimized by default with expand opti… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-RA-004` | Attendance | 06 Record Attendance | Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading … | Error: expect(page).not.toHaveURL(expected) failed |
| 32 | `TC-RA-V3-007` | Attendance | 06 Record Attendance | Table card header strictly displays "Attendance Records" and renders exactly 1 visible ta… | Error: expect(locator).toContainText(expected) failed |
| 33 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: expect(locator).toBeVisible() failed |
| 34 | `TC-OT-005` | Attendance | 07 Overtime Management | Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View… | Error: expect(locator).toBeVisible() failed |
| 35 | `TC-OT-V3-006` | Attendance | 07 Overtime Management | Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edi… | Error: expect(locator).toHaveCount(expected) failed |
| 36 | `TC-OT-V3-007` | Attendance | 07 Overtime Management | Table card header strictly displays "Overtime List" and renders exactly 1 visible table [… | Error: expect(locator).toContainText(expected) failed |
| 37 | `TC-OT-V3-012` | Attendance | 07 Overtime Management | Edit->Create zero stale state leak, form data preserved on HTTP 400, double-submit lock, … | Test timeout of 60000ms exceeded. |
| 38 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: expect(locator).toBeVisible() failed |
| 39 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Error: expect(locator).toBeDisabled() failed |
| 40 | `TC-MR-V3-007` | Attendance | 08 My Regularization Request | Strict table card header title displays "My Regularization Request List" with exactly 1 v… | Error: expect(locator).toBeVisible() failed |
| 41 | `TC-MR-V3-008` | Attendance | 08 My Regularization Request | Details page displays "Regularization Request Details" heading and all 3 section cards fo… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-AR-001` | Attendance | 09 Attendance Reports | Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report car… | Error: expect(locator).toBeVisible() failed |
| 43 | `TC-AR-V3-008` | Attendance | 09 Attendance Reports | Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exac… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-005 — `2026-12-06 15:20:48` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 15:20:48` *(Run ID: `RUN-848742` | Duration: `13m 06s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09) — **Note:** Old Baseline Frontend (nexora-hrm-frontend/TCL-HRM-SITE) - Verified Full 279-test Suite
- **Batch Totals:** **279** Total | **277** Passed | **2** Failed | **0** Skipped | **Pass Rate: 99.3%** (+5.8% 📈 vs `BATCH-004`)

#### Feature / Module Summary (`2026-12-06 15:20:48`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 277 | 2 | 0 | **99.3%** | +5.8% 📈 | ❌ FAILED | `TC-AS-V3-012`, `TC-CH-V3-018` |

#### Sub-Module Breakdown (`2026-12-06 15:20:48`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 40 | 0 | 0 | **100.0%** | +5.0% 📈 | ✅ PASSED | None |
| 2 | Attendance | **02 Manual Attendance** | 33 | 33 | 0 | 0 | **100.0%** | +3.0% 📈 | ✅ PASSED | None |
| 3 | Attendance | **03 Attendance Settings** | 31 | 30 | 1 | 0 | **96.8%** | 0.0% ➖ | ❌ FAILED | `TC-AS-V3-012` |
| 4 | Attendance | **04 Company Holiday** | 42 | 41 | 1 | 0 | **97.6%** | -2.4% 📉 | ❌ FAILED | `TC-CH-V3-018` |
| 5 | Attendance | **05 Employee Regularization** | 28 | 28 | 0 | 0 | **100.0%** | +3.6% 📈 | ✅ PASSED | None |
| 6 | Attendance | **06 Record Attendance** | 28 | 28 | 0 | 0 | **100.0%** | +3.6% 📈 | ✅ PASSED | None |
| 7 | Attendance | **07 Overtime Management** | 28 | 28 | 0 | 0 | **100.0%** | +3.6% 📈 | ✅ PASSED | None |
| 8 | Attendance | **08 My Regularization Request** | 27 | 27 | 0 | 0 | **100.0%** | +29.6% 📈 | ✅ PASSED | None |
| 9 | Attendance | **09 Attendance Reports** | 22 | 22 | 0 | 0 | **100.0%** | +13.6% 📈 | ✅ PASSED | None |

#### Efficiency Delta vs. Previous Batch (`BATCH-004` @ `2026-12-06 14:11:32` → `BATCH-005` @ `2026-12-06 15:20:48`)

- **✅ Newly Fixed (18):** `TC-WS-V1-001`, `TC-WS-V3-014`, `TC-MA-V3-014`, `TC-AS-001`, `TC-ER-003`, `TC-RA-008`, `TC-OT-001`, `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-007`, `TC-MR-008`, `TC-MR-V3-006`, `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007`
- **🚨 New Regressions (2):** `TC-AS-V3-012`, `TC-CH-V3-018`
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (0):** None

#### Failed Test Cases List (`2026-12-06 15:20:48`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 2 | `TC-CH-V3-018` | Attendance | 04 Company Holiday | Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400… | Error: expect(received).toBe(expected) // Object.is equality |

---

### 🕒 BATCH-004 — `2026-12-06 14:11:32` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 14:11:32` *(Run ID: `RUN-692007` | Duration: `20m 18s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09) — **Note:** Old Baseline Frontend (nexora-hrm-frontend/TCL-HRM-SITE) - Full 279-test Suite
- **Batch Totals:** **279** Total | **261** Passed | **18** Failed | **0** Skipped | **Pass Rate: 93.5%** (+3.7% 📈 vs `BATCH-003`)

#### Feature / Module Summary (`2026-12-06 14:11:32`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **279** | 261 | 18 | 0 | **93.5%** | +3.7% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-014`, `TC-MA-V3-014`, `TC-AS-001`, `TC-ER-003`, `TC-RA-008` *+12 more* |

#### Sub-Module Breakdown (`2026-12-06 14:11:32`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 40 | 38 | 2 | 0 | **95.0%** | +0.3% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-014` |
| 2 | Attendance | **02 Manual Attendance** | 33 | 32 | 1 | 0 | **97.0%** | +0.2% 📈 | ❌ FAILED | `TC-MA-V3-014` |
| 3 | Attendance | **03 Attendance Settings** | 31 | 30 | 1 | 0 | **96.8%** | +6.8% 📈 | ❌ FAILED | `TC-AS-001` |
| 4 | Attendance | **04 Company Holiday** | 42 | 42 | 0 | 0 | **100.0%** | +10.0% 📈 | ✅ PASSED | None |
| 5 | Attendance | **05 Employee Regularization** | 28 | 27 | 1 | 0 | **96.4%** | +3.8% 📈 | ❌ FAILED | `TC-ER-003` |
| 6 | Attendance | **06 Record Attendance** | 28 | 27 | 1 | 0 | **96.4%** | +4.1% 📈 | ❌ FAILED | `TC-RA-008` |
| 7 | Attendance | **07 Overtime Management** | 28 | 27 | 1 | 0 | **96.4%** | +0.1% 📈 | ❌ FAILED | `TC-OT-001` |
| 8 | Attendance | **08 My Regularization Request** | 27 | 19 | 8 | 0 | **70.4%** | +5.0% 📈 | ❌ FAILED | `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-007` *+2 more* |
| 9 | Attendance | **09 Attendance Reports** | 22 | 19 | 3 | 0 | **86.4%** | +0.7% 📈 | ❌ FAILED | `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007` |

#### Efficiency Delta vs. Previous Batch (`BATCH-003` @ `2026-12-06 12:07:05` → `BATCH-004` @ `2026-12-06 14:11:32`)

- **✅ Newly Fixed (10):** `TC-AS-V3-012`, `TC-AS-V3-013`, `TC-CH-ESH-003`, `TC-CH-ESH-004`, `TC-CH-ESH-005`, `TC-CH-ESH-006`, `TC-ER-V3-012`, `TC-RA-V3-011`, `TC-OT-V3-011`, `TC-MR-V3-012`
- **🚨 New Regressions (1):** `TC-OT-001`
- **🆕 Newly Added Tests (13):** `TC-WS-V3-017`, `TC-WS-V3-018`, `TC-MA-V3-018`, `TC-MA-V3-019`, `TC-AS-V3-015`, `TC-CH-V3-018`, `TC-CH-ESH-007`, `TC-ER-V3-013`, `TC-RA-V3-012`, `TC-RA-V3-013`, `TC-OT-V3-012`, `TC-MR-V3-013`, `TC-AR-V3-013`
- **🔁 Still Failing (17):** `TC-WS-V1-001`, `TC-WS-V3-014`, `TC-MA-V3-014`, `TC-AS-001`, `TC-ER-003`, `TC-RA-008`, `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-007`, `TC-MR-008`, `TC-MR-V3-006`, `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007`

#### Failed Test Cases List (`2026-12-06 14:11:32`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(received).toBe(expected) // Object.is equality |
| 2 | `TC-WS-V3-014` | Attendance | 01 Work Shifts | Loading spinners appear cleanly while Work Shifts list and details API calls are pending … | ReferenceError: V1_WORKSHIFTS_PAGE_1 is not defined |
| 3 | `TC-MA-V3-014` | Attendance | 02 Manual Attendance | Loading spinner appears cleanly while list-employees API is pending and clears once rows … | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: Filter section must be minimized (collapsed) by default when first opening Attendance Settin… |
| 5 | `TC-ER-003` | Attendance | 05 Employee Regularization | Requested Status and Status filters load choices from /utils/ and filter table via exact … | Test timeout of 60000ms exceeded. |
| 6 | `TC-RA-008` | Attendance | 06 Record Attendance | Export Reports opens Select Company Report Type (4 cards), exports Daily PDF and queues M… | Test timeout of 60000ms exceeded. |
| 7 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: Filters must start minimized by default |
| 8 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: Filter section must be minimized (collapsed) by default on initial load. |
| 9 | `TC-MR-002` | Attendance | 08 My Regularization Request | Company (*) filter pre-selection, multi-company search, and switching Company hits fetch-… | Test timeout of 60000ms exceeded. |
| 10 | `TC-MR-003` | Attendance | 08 My Regularization Request | Requested Status & Status filters load options from /utils/ and filter table via exact qu… | Test timeout of 60000ms exceeded. |
| 11 | `TC-MR-004` | Attendance | 08 My Regularization Request | Start Date & End Date pickers select valid past dates and pass start_date & end_date to f… | Test timeout of 60000ms exceeded. |
| 12 | `TC-MR-005` | Attendance | 08 My Regularization Request | Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company swi… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-MR-007` | Attendance | 08 My Regularization Request | New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half… | Error: expect(locator).toBeVisible() failed |
| 14 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Test timeout of 60000ms exceeded. |
| 15 | `TC-MR-V3-006` | Attendance | 08 My Regularization Request | Read-only user (view=true only) sees table while New Request, Feature Audit History, and … | Test timeout of 60000ms exceeded. |
| 16 | `TC-AR-005` | Attendance | 09 Attendance Reports | Report Filters start minimized by default and expand showing all expected fields and plac… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-AR-006` | Attendance | 09 Attendance Reports | Applying Location, Department, Employee Search, and From/To Dates hits preview with exact… | Test timeout of 60000ms exceeded. |
| 18 | `TC-AR-V3-007` | Attendance | 09 Attendance Reports | Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Dow… | Error: expect(locator).toHaveCount(expected) failed |

---

### 🕒 BATCH-003 — `2026-12-06 12:07:05` | `http://localhost:3000` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 12:07:05` *(Run ID: `RUN-225332` | Duration: `25m 46s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **266** Total | **239** Passed | **27** Failed | **0** Skipped | **Pass Rate: 89.8%** (Initial Baseline)

#### Feature / Module Summary (`2026-12-06 12:07:05`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **266** | 239 | 27 | 0 | **89.8%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-014`, `TC-MA-V3-014`, `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-013` *+21 more* |

#### Sub-Module Breakdown (`2026-12-06 12:07:05`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 38 | 36 | 2 | 0 | **94.7%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-014` |
| 2 | Attendance | **02 Manual Attendance** | 31 | 30 | 1 | 0 | **96.8%** | Baseline | ❌ FAILED | `TC-MA-V3-014` |
| 3 | Attendance | **03 Attendance Settings** | 30 | 27 | 3 | 0 | **90.0%** | Baseline | ❌ FAILED | `TC-AS-001`, `TC-AS-V3-012`, `TC-AS-V3-013` |
| 4 | Attendance | **04 Company Holiday** | 40 | 36 | 4 | 0 | **90.0%** | Baseline | ❌ FAILED | `TC-CH-ESH-003`, `TC-CH-ESH-004`, `TC-CH-ESH-005`, `TC-CH-ESH-006` |
| 5 | Attendance | **05 Employee Regularization** | 27 | 25 | 2 | 0 | **92.6%** | Baseline | ❌ FAILED | `TC-ER-003`, `TC-ER-V3-012` |
| 6 | Attendance | **06 Record Attendance** | 26 | 24 | 2 | 0 | **92.3%** | Baseline | ❌ FAILED | `TC-RA-008`, `TC-RA-V3-011` |
| 7 | Attendance | **07 Overtime Management** | 27 | 26 | 1 | 0 | **96.3%** | Baseline | ❌ FAILED | `TC-OT-V3-011` |
| 8 | Attendance | **08 My Regularization Request** | 26 | 17 | 9 | 0 | **65.4%** | Baseline | ❌ FAILED | `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-007` *+3 more* |
| 9 | Attendance | **09 Attendance Reports** | 21 | 18 | 3 | 0 | **85.7%** | Baseline | ❌ FAILED | `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007` |

#### Failed Test Cases List (`2026-12-06 12:07:05`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(received).toBe(expected) // Object.is equality |
| 2 | `TC-WS-V3-014` | Attendance | 01 Work Shifts | Loading spinners appear cleanly while Work Shifts list and details API calls are pending … | ReferenceError: V1_WORKSHIFTS_PAGE_1 is not defined |
| 3 | `TC-MA-V3-014` | Attendance | 02 Manual Attendance | Loading spinner appears cleanly while list-employees API is pending and clears once rows … | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: Filter section must be minimized (collapsed) by default when first opening Attendance Settin… |
| 5 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 6 | `TC-AS-V3-013` | Attendance | 03 Attendance Settings | Loading spinner appears cleanly while Attendance Settings API is pending and clears once … | Error: expect(locator).toBeVisible() failed |
| 7 | `TC-CH-ESH-003` | Attendance | 04 Company Holiday | Add Employee Specific Holiday modal validates required Employee (*) & Holiday Days (*) an… | Test timeout of 60000ms exceeded. |
| 8 | `TC-CH-ESH-004` | Attendance | 04 Company Holiday | Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (G… | Test timeout of 60000ms exceeded. |
| 9 | `TC-CH-ESH-005` | Attendance | 04 Company Holiday | Employee Specific Holiday Bulk Update modal loads employees, selects days, and submits PO… | Test timeout of 60000ms exceeded. |
| 10 | `TC-CH-ESH-006` | Attendance | 04 Company Holiday | Employee Specific Holiday Feature Audit History, empty state, and HTTP 500 resilience wor… | Test timeout of 60000ms exceeded. |
| 11 | `TC-ER-003` | Attendance | 05 Employee Regularization | Requested Status and Status filters load choices from /utils/ and filter table via exact … | Test timeout of 60000ms exceeded. |
| 12 | `TC-ER-V3-012` | Attendance | 05 Employee Regularization | HR override review (can_hr_edit: true) enables Edit and populated signatory_history rende… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-RA-008` | Attendance | 06 Record Attendance | Export Reports opens Select Company Report Type (4 cards), exports Daily PDF and queues M… | Test timeout of 60000ms exceeded. |
| 14 | `TC-RA-V3-011` | Attendance | 06 Record Attendance | Company Custom Range export modal and Employee Weekly & Custom Range report tabs work cle… | Test timeout of 60000ms exceeded. |
| 15 | `TC-OT-V3-011` | Attendance | 07 Overtime Management | Overtime Record Details blocks whitespace-only Reject remarks and stays stable on PATCH 4… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: Filter section must be minimized (collapsed) by default on initial load. |
| 17 | `TC-MR-002` | Attendance | 08 My Regularization Request | Company (*) filter pre-selection, multi-company search, and switching Company hits fetch-… | Test timeout of 60000ms exceeded. |
| 18 | `TC-MR-003` | Attendance | 08 My Regularization Request | Requested Status & Status filters load options from /utils/ and filter table via exact qu… | Test timeout of 60000ms exceeded. |
| 19 | `TC-MR-004` | Attendance | 08 My Regularization Request | Start Date & End Date pickers select valid past dates and pass start_date & end_date to f… | Test timeout of 60000ms exceeded. |
| 20 | `TC-MR-005` | Attendance | 08 My Regularization Request | Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company swi… | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-MR-007` | Attendance | 08 My Regularization Request | New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half… | Error: expect(locator).toBeVisible() failed |
| 22 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Test timeout of 60000ms exceeded. |
| 23 | `TC-MR-V3-006` | Attendance | 08 My Regularization Request | Read-only user (view=true only) sees table while New Request, Feature Audit History, and … | Test timeout of 60000ms exceeded. |
| 24 | `TC-MR-V3-012` | Attendance | 08 My Regularization Request | Pending Details shows Signatory Approvals modal and Draft Details Delete redirects back t… | Error: expect(locator).toBeVisible() failed |
| 25 | `TC-AR-005` | Attendance | 09 Attendance Reports | Report Filters start minimized by default and expand showing all expected fields and plac… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-AR-006` | Attendance | 09 Attendance Reports | Applying Location, Department, Employee Search, and From/To Dates hits preview with exact… | Test timeout of 60000ms exceeded. |
| 27 | `TC-AR-V3-007` | Attendance | 09 Attendance Reports | Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Dow… | Error: expect(locator).toHaveCount(expected) failed |

---

### 🕒 BATCH-002 — `2026-12-06 11:18:17` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 11:18:17` *(Run ID: `RUN-297495` | Duration: `26m 02s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **266** Total | **212** Passed | **54** Failed | **0** Skipped | **Pass Rate: 79.7%** (+49.2% 📈 vs `BATCH-001`)

#### Feature / Module Summary (`2026-12-06 11:18:17`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **266** | 212 | 54 | 0 | **79.7%** | +49.2% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-014`, `TC-MA-001`, `TC-MA-011` *+48 more* |

#### Sub-Module Breakdown (`2026-12-06 11:18:17`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 38 | 34 | 4 | 0 | **89.5%** | +23.7% 📈 | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-014` |
| 2 | Attendance | **02 Manual Attendance** | 31 | 24 | 7 | 0 | **77.4%** | +29.0% 📈 | ❌ FAILED | `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007` *+1 more* |
| 3 | Attendance | **03 Attendance Settings** | 30 | 28 | 2 | 0 | **93.3%** | +30.0% 📈 | ❌ FAILED | `TC-AS-001`, `TC-AS-V3-012` |
| 4 | Attendance | **04 Company Holiday** | 40 | 26 | 14 | 0 | **65.0%** | +55.0% 📈 | ❌ FAILED | `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004` *+8 more* |
| 5 | Attendance | **05 Employee Regularization** | 27 | 23 | 4 | 0 | **85.2%** | +70.4% 📈 | ❌ FAILED | `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008`, `TC-ER-V3-012` |
| 6 | Attendance | **06 Record Attendance** | 26 | 20 | 6 | 0 | **76.9%** | +61.5% 📈 | ❌ FAILED | `TC-RA-001`, `TC-RA-004`, `TC-RA-008`, `TC-RA-V3-003`, `TC-RA-V3-007`, `TC-RA-V3-011` |
| 7 | Attendance | **07 Overtime Management** | 27 | 23 | 4 | 0 | **85.2%** | +70.4% 📈 | ❌ FAILED | `TC-OT-001`, `TC-OT-005`, `TC-OT-V3-006`, `TC-OT-V3-007` |
| 8 | Attendance | **08 My Regularization Request** | 26 | 18 | 8 | 0 | **69.2%** | +57.7% 📈 | ❌ FAILED | `TC-MR-001`, `TC-MR-005`, `TC-MR-007`, `TC-MR-008`, `TC-MR-V3-006`, `TC-MR-V3-007` *+2 more* |
| 9 | Attendance | **09 Attendance Reports** | 21 | 16 | 5 | 0 | **76.2%** | +61.9% 📈 | ❌ FAILED | `TC-AR-001`, `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007`, `TC-AR-V3-008` |

#### Efficiency Delta vs. Previous Batch (`BATCH-001` @ `2026-12-06 10:32:27` → `BATCH-002` @ `2026-12-06 11:18:17`)

- **✅ Newly Fixed (131):** `TC-WS-V1-014`, `TC-WS-V3-001`, `TC-WS-V3-005`, `TC-WS-V3-007`, `TC-WS-V3-008`, `TC-WS-V3-009`, `TC-WS-V3-010`, `TC-WS-V3-013`, `TC-WS-V3-015`, `TC-MA-014`, `TC-MA-V3-001`, `TC-MA-V3-005`, `TC-MA-V3-008`, `TC-MA-V3-009`, `TC-MA-V3-010`, `TC-MA-V3-013`, `TC-MA-V3-014`, `TC-MA-V3-015`, `TC-AS-016`, `TC-AS-V3-001`, `TC-AS-V3-002`, `TC-AS-V3-006`, `TC-AS-V3-007`, `TC-AS-V3-008`, `TC-AS-V3-009`, `TC-AS-V3-010`, `TC-AS-V3-013`, `TC-CH-002`, `TC-CH-003`, `TC-CH-004`, `TC-CH-005`, `TC-CH-007`, `TC-CH-008`, `TC-CH-009`, `TC-CH-012`, `TC-CH-013`, `TC-CH-014`, `TC-CH-015`, `TC-CH-017`, `TC-CH-V3-001`, `TC-CH-V3-007`, `TC-CH-V3-008`, `TC-CH-V3-009`, `TC-CH-V3-010`, `TC-CH-V3-011`, `TC-CH-V3-014`, `TC-CH-V3-017`, `TC-CH-ESH-001`, `TC-CH-ESH-002`, `TC-ER-002`, `TC-ER-003`, `TC-ER-004`, `TC-ER-005`, `TC-ER-006`, `TC-ER-007`, `TC-ER-008`, `TC-ER-009`, `TC-ER-010`, `TC-ER-011`, `TC-ER-012`, `TC-ER-013`, `TC-ER-014`, `TC-ER-015`, `TC-ER-V3-001`, `TC-ER-V3-003`, `TC-ER-V3-009`, `TC-ER-V3-010`, `TC-ER-V3-011`, `TC-RA-002`, `TC-RA-003`, `TC-RA-005`, `TC-RA-006`, `TC-RA-007`, `TC-RA-009`, `TC-RA-010`, `TC-RA-011`, `TC-RA-012`, `TC-RA-013`, `TC-RA-014`, `TC-RA-015`, `TC-RA-V3-001`, `TC-RA-V3-008`, `TC-RA-V3-009`, `TC-RA-V3-010`, `TC-OT-002`, `TC-OT-003`, `TC-OT-004`, `TC-OT-006`, `TC-OT-007`, `TC-OT-008`, `TC-OT-009`, `TC-OT-010`, `TC-OT-011`, `TC-OT-012`, `TC-OT-013`, `TC-OT-014`, `TC-OT-015`, `TC-OT-016`, `TC-OT-V3-001`, `TC-OT-V3-003`, `TC-OT-V3-008`, `TC-OT-V3-009`, `TC-OT-V3-010`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-006`, `TC-MR-009`, `TC-MR-010`, `TC-MR-011`, `TC-MR-012`, `TC-MR-013`, `TC-MR-014`, `TC-MR-V3-001`, `TC-MR-V3-003`, `TC-MR-V3-009`, `TC-MR-V3-010`, `TC-MR-V3-011`, `TC-AR-002`, `TC-AR-003`, `TC-AR-004`, `TC-AR-007`, `TC-AR-008`, `TC-AR-009`, `TC-AR-V3-001`, `TC-AR-V3-003`, `TC-AR-V3-004`, `TC-AR-V3-009`, `TC-AR-V3-010`, `TC-AR-V3-011`, `TC-AR-V3-012`
- **🚨 New Regressions (0):** None
- **🆕 Newly Added Tests (0):** None
- **🔁 Still Failing (54):** `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-014`, `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007`, `TC-MA-V3-012`, `TC-AS-001`, `TC-AS-V3-012`, `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004`, `TC-CH-V3-005`, `TC-CH-V3-006`, `TC-CH-V3-012`, `TC-CH-V3-013`, `TC-CH-ESH-003`, `TC-CH-ESH-004`, `TC-CH-ESH-005`, `TC-CH-ESH-006`, `TC-ER-001`, `TC-ER-V3-007`, `TC-ER-V3-008`, `TC-ER-V3-012`, `TC-RA-001`, `TC-RA-004`, `TC-RA-008`, `TC-RA-V3-003`, `TC-RA-V3-007`, `TC-RA-V3-011`, `TC-OT-001`, `TC-OT-005`, `TC-OT-V3-006`, `TC-OT-V3-007`, `TC-MR-001`, `TC-MR-005`, `TC-MR-007`, `TC-MR-008`, `TC-MR-V3-006`, `TC-MR-V3-007`, `TC-MR-V3-008`, `TC-MR-V3-012`, `TC-AR-001`, `TC-AR-005`, `TC-AR-006`, `TC-AR-V3-007`, `TC-AR-V3-008`

#### Failed Test Cases List (`2026-12-06 11:18:17`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-WS-V3-006` | Attendance | 01 Work Shifts | WorkShifts main list table header displays exact title "Workshifts List" and renders exac… | Error: expect(locator).toContainText(expected) failed |
| 3 | `TC-WS-V3-012` | Attendance | 01 Work Shifts | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 4 | `TC-WS-V3-014` | Attendance | 01 Work Shifts | Loading spinners appear cleanly while Work Shifts list and details API calls are pending … | Error: expect(locator).toBeVisible() failed |
| 5 | `TC-MA-001` | Attendance | 02 Manual Attendance | Page displays title "Manual Attendance", filters, and employee attendance table [Checklis… | Error: expect(locator).toBeVisible() failed |
| 6 | `TC-MA-011` | Attendance | 02 Manual Attendance | Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [C… | Error: expect(locator).toBeVisible() failed |
| 7 | `TC-MA-012` | Attendance | 02 Manual Attendance | Inline editing a new/absent employee row hits POST create API with valid payload [Checkli… | Error: expect(locator).toBeVisible() failed |
| 8 | `TC-MA-V3-002` | Attendance | 02 Manual Attendance | Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4] | Test timeout of 60000ms exceeded. |
| 9 | `TC-MA-V3-006` | Attendance | 02 Manual Attendance | Filter section is minimized (collapsed) by default on first page load and expands on clic… | Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance |
| 10 | `TC-MA-V3-007` | Attendance | 02 Manual Attendance | Manual Attendance table header displays exact title "Manual Attendance List" and renders … | Error: expect(locator).toContainText(expected) failed |
| 11 | `TC-MA-V3-012` | Attendance | 02 Manual Attendance | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 12 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: expect(locator).toBeVisible() failed |
| 13 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Test timeout of 60000ms exceeded. |
| 14 | `TC-CH-001` | Attendance | 04 Company Holiday | Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filte… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-CH-006` | Attendance | 04 Company Holiday | Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty… | Error: expect(locator).toContainText(expected) failed |
| 16 | `TC-CH-010` | Attendance | 04 Company Holiday | Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/detai… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-CH-011` | Attendance | 04 Company Holiday | Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View ope… | Error: expect(locator).toBeVisible() failed |
| 18 | `TC-CH-016` | Attendance | 04 Company Holiday | Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears… | Error: expect(locator).toBeVisible() failed |
| 19 | `TC-CH-V3-004` | Attendance | 04 Company Holiday | Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are… | Error: expect(locator).toHaveCount(expected) failed |
| 20 | `TC-CH-V3-005` | Attendance | 04 Company Holiday | Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves … | Error: expect(locator).toBeVisible() failed |
| 21 | `TC-CH-V3-006` | Attendance | 04 Company Holiday | Company Holiday table header displays exact title "Company Holidays List" and renders exa… | Error: expect(locator).toContainText(expected) failed |
| 22 | `TC-CH-V3-012` | Attendance | 04 Company Holiday | Modals close cleanly via keyboard Escape key and header close (x) button without submitti… | Error: expect(locator).toBeVisible() failed |
| 23 | `TC-CH-V3-013` | Attendance | 04 Company Holiday | Loading spinners appear cleanly while list and holiday details API responses are pending … | Error: expect(locator).toBeVisible() failed |
| 24 | `TC-CH-ESH-003` | Attendance | 04 Company Holiday | Add Employee Specific Holiday modal validates required Employee (*) & Holiday Days (*) an… | Test timeout of 60000ms exceeded. |
| 25 | `TC-CH-ESH-004` | Attendance | 04 Company Holiday | Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (G… | Error: expect(locator).toBeVisible() failed |
| 26 | `TC-CH-ESH-005` | Attendance | 04 Company Holiday | Employee Specific Holiday Bulk Update modal loads employees, selects days, and submits PO… | Test timeout of 60000ms exceeded. |
| 27 | `TC-CH-ESH-006` | Attendance | 04 Company Holiday | Employee Specific Holiday Feature Audit History, empty state, and HTTP 500 resilience wor… | Test timeout of 60000ms exceeded. |
| 28 | `TC-ER-001` | Attendance | 05 Employee Regularization | Page displays "Employee Regularization Requests" heading, Filters minimized by default wi… | Error: expect(locator).toBeVisible() failed |
| 29 | `TC-ER-V3-007` | Attendance | 05 Employee Regularization | List table header strictly displays "Employee Regularization List" and renders exactly 1 … | Error: expect(locator).toContainText(expected) failed |
| 30 | `TC-ER-V3-008` | Attendance | 05 Employee Regularization | Details page displays "Employee Regularization Details" heading and exact 3 section cards… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-ER-V3-012` | Attendance | 05 Employee Regularization | HR override review (can_hr_edit: true) enables Edit and populated signatory_history rende… | Error: expect(locator).toBeVisible() failed |
| 32 | `TC-RA-001` | Attendance | 06 Record Attendance | Page displays "Attendance Records" heading, Filters minimized by default with expand opti… | Error: expect(locator).toBeVisible() failed |
| 33 | `TC-RA-004` | Attendance | 06 Record Attendance | Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading … | Error: expect(page).not.toHaveURL(expected) failed |
| 34 | `TC-RA-008` | Attendance | 06 Record Attendance | Export Reports opens Select Company Report Type (4 cards), exports Daily PDF and queues M… | Test timeout of 60000ms exceeded. |
| 35 | `TC-RA-V3-003` | Attendance | 06 Record Attendance | Loading spinners appear cleanly while list and NotesModal detail APIs are pending and cle… | Error: expect(locator).toBeVisible() failed |
| 36 | `TC-RA-V3-007` | Attendance | 06 Record Attendance | Table card header strictly displays "Attendance Records" and renders exactly 1 visible ta… | Error: expect(locator).toContainText(expected) failed |
| 37 | `TC-RA-V3-011` | Attendance | 06 Record Attendance | Company Custom Range export modal and Employee Weekly & Custom Range report tabs work cle… | Test timeout of 60000ms exceeded. |
| 38 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: expect(locator).toBeVisible() failed |
| 39 | `TC-OT-005` | Attendance | 07 Overtime Management | Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View… | Error: expect(locator).toBeVisible() failed |
| 40 | `TC-OT-V3-006` | Attendance | 07 Overtime Management | Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edi… | Error: expect(locator).toHaveCount(expected) failed |
| 41 | `TC-OT-V3-007` | Attendance | 07 Overtime Management | Table card header strictly displays "Overtime List" and renders exactly 1 visible table [… | Error: expect(locator).toContainText(expected) failed |
| 42 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: expect(locator).toBeVisible() failed |
| 43 | `TC-MR-005` | Attendance | 08 My Regularization Request | Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company swi… | Error: expect(received).not.toContain(expected) // indexOf |
| 44 | `TC-MR-007` | Attendance | 08 My Regularization Request | New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half… | Error: expect(locator).toBeVisible() failed |
| 45 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Error: expect(locator).toBeDisabled() failed |
| 46 | `TC-MR-V3-006` | Attendance | 08 My Regularization Request | Read-only user (view=true only) sees table while New Request, Feature Audit History, and … | Test timeout of 60000ms exceeded. |
| 47 | `TC-MR-V3-007` | Attendance | 08 My Regularization Request | Strict table card header title displays "My Regularization Request List" with exactly 1 v… | Error: expect(locator).toBeVisible() failed |
| 48 | `TC-MR-V3-008` | Attendance | 08 My Regularization Request | Details page displays "Regularization Request Details" heading and all 3 section cards fo… | Error: expect(locator).toBeVisible() failed |
| 49 | `TC-MR-V3-012` | Attendance | 08 My Regularization Request | Pending Details shows Signatory Approvals modal and Draft Details Delete redirects back t… | Error: expect(locator).toBeVisible() failed |
| 50 | `TC-AR-001` | Attendance | 09 Attendance Reports | Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report car… | Error: expect(locator).toBeVisible() failed |
| 51 | `TC-AR-005` | Attendance | 09 Attendance Reports | Report Filters start minimized by default and expand showing all expected fields and plac… | Error: Report Filters must start minimized (collapsed) by default. |
| 52 | `TC-AR-006` | Attendance | 09 Attendance Reports | Applying Location, Department, Employee Search, and From/To Dates hits preview with exact… | Test timeout of 60000ms exceeded. |
| 53 | `TC-AR-V3-007` | Attendance | 09 Attendance Reports | Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Dow… | Error: expect(locator).toHaveCount(expected) failed |
| 54 | `TC-AR-V3-008` | Attendance | 09 Attendance Reports | Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exac… | Error: expect(locator).toBeVisible() failed |

---

### 🕒 BATCH-001 — `2026-12-06 10:32:27` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-06 10:32:27` *(Run ID: `RUN-547569` | Duration: `27m 11s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **266** Total | **81** Passed | **185** Failed | **0** Skipped | **Pass Rate: 30.5%** (Initial Baseline)

#### Feature / Module Summary (`2026-12-06 10:32:27`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **266** | 81 | 185 | 0 | **30.5%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V1-014`, `TC-WS-V3-001`, `TC-WS-V3-005`, `TC-WS-V3-006`, `TC-WS-V3-007` *+179 more* |

#### Sub-Module Breakdown (`2026-12-06 10:32:27`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 38 | 25 | 13 | 0 | **65.8%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V1-014`, `TC-WS-V3-001`, `TC-WS-V3-005`, `TC-WS-V3-006`, `TC-WS-V3-007` *+7 more* |
| 2 | Attendance | **02 Manual Attendance** | 31 | 15 | 16 | 0 | **48.4%** | Baseline | ❌ FAILED | `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-014`, `TC-MA-V3-001`, `TC-MA-V3-002` *+10 more* |
| 3 | Attendance | **03 Attendance Settings** | 30 | 19 | 11 | 0 | **63.3%** | Baseline | ❌ FAILED | `TC-AS-001`, `TC-AS-016`, `TC-AS-V3-001`, `TC-AS-V3-002`, `TC-AS-V3-006`, `TC-AS-V3-007` *+5 more* |
| 4 | Attendance | **04 Company Holiday** | 40 | 4 | 36 | 0 | **10.0%** | Baseline | ❌ FAILED | `TC-CH-001`, `TC-CH-002`, `TC-CH-003`, `TC-CH-004`, `TC-CH-005`, `TC-CH-006` *+30 more* |
| 5 | Attendance | **05 Employee Regularization** | 27 | 4 | 23 | 0 | **14.8%** | Baseline | ❌ FAILED | `TC-ER-001`, `TC-ER-002`, `TC-ER-003`, `TC-ER-004`, `TC-ER-005`, `TC-ER-006` *+17 more* |
| 6 | Attendance | **06 Record Attendance** | 26 | 4 | 22 | 0 | **15.4%** | Baseline | ❌ FAILED | `TC-RA-001`, `TC-RA-002`, `TC-RA-003`, `TC-RA-004`, `TC-RA-005`, `TC-RA-006` *+16 more* |
| 7 | Attendance | **07 Overtime Management** | 27 | 4 | 23 | 0 | **14.8%** | Baseline | ❌ FAILED | `TC-OT-001`, `TC-OT-002`, `TC-OT-003`, `TC-OT-004`, `TC-OT-005`, `TC-OT-006` *+17 more* |
| 8 | Attendance | **08 My Regularization Request** | 26 | 3 | 23 | 0 | **11.5%** | Baseline | ❌ FAILED | `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-006` *+17 more* |
| 9 | Attendance | **09 Attendance Reports** | 21 | 3 | 18 | 0 | **14.3%** | Baseline | ❌ FAILED | `TC-AR-001`, `TC-AR-002`, `TC-AR-003`, `TC-AR-004`, `TC-AR-005`, `TC-AR-006` *+12 more* |

#### Failed Test Cases List (`2026-12-06 10:32:27`)

| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `TC-WS-V1-001` | Attendance | 01 Work Shifts | Page displays title "Work Shifts" and Filter section is minimized by default with expand … | Error: expect(locator).toBeVisible() failed |
| 2 | `TC-WS-V1-014` | Attendance | 01 Work Shifts | Main list pagination hits page=2 API and zero critical console errors occur | Error: expect(received).toEqual(expected) // deep equality |
| 3 | `TC-WS-V3-001` | Attendance | 01 Work Shifts | Empty workshift list renders clean empty-state message without crashing [Checklist Cat 5] | Error: expect(received).toEqual(expected) // deep equality |
| 4 | `TC-WS-V3-005` | Attendance | 01 Work Shifts | WorkShifts page renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horizon… | Error: expect(received).toEqual(expected) // deep equality |
| 5 | `TC-WS-V3-006` | Attendance | 01 Work Shifts | WorkShifts main list table header displays exact title "Workshifts List" and renders exac… | Error: expect(locator).toContainText(expected) failed |
| 6 | `TC-WS-V3-007` | Attendance | 01 Work Shifts | WorkShifts details page displays exact 2 section cards ("Work Shift Specifications" & "As… | Error: expect(received).toEqual(expected) // deep equality |
| 7 | `TC-WS-V3-008` | Attendance | 01 Work Shifts | WorkShifts renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no… | Error: expect(received).toEqual(expected) // deep equality |
| 8 | `TC-WS-V3-009` | Attendance | 01 Work Shifts | WorkShifts renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no hori… | Error: expect(received).toEqual(expected) // deep equality |
| 9 | `TC-WS-V3-010` | Attendance | 01 Work Shifts | WorkShifts renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Moni… | Error: expect(received).toEqual(expected) // deep equality |
| 10 | `TC-WS-V3-012` | Attendance | 01 Work Shifts | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 11 | `TC-WS-V3-013` | Attendance | 01 Work Shifts | Create Work Shift modal displays exact placeholders and closes cleanly via Escape key and… | Error: expect(received).toEqual(expected) // deep equality |
| 12 | `TC-WS-V3-014` | Attendance | 01 Work Shifts | Loading spinners appear cleanly while Work Shifts list and details API calls are pending … | ReferenceError: V1_WORKSHIFTS_PAGE_1 is not defined |
| 13 | `TC-WS-V3-015` | Attendance | 01 Work Shifts | Create Work Shift Night Shift toggle sends is_night_shift: true and flexible_hours: false… | Error: expect(received).toEqual(expected) // deep equality |
| 14 | `TC-MA-001` | Attendance | 02 Manual Attendance | Page displays title "Manual Attendance", filters, and employee attendance table [Checklis… | Error: expect(locator).toBeVisible() failed |
| 15 | `TC-MA-011` | Attendance | 02 Manual Attendance | Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [C… | Error: expect(locator).toBeVisible() failed |
| 16 | `TC-MA-012` | Attendance | 02 Manual Attendance | Inline editing a new/absent employee row hits POST create API with valid payload [Checkli… | Error: expect(locator).toBeVisible() failed |
| 17 | `TC-MA-014` | Attendance | 02 Manual Attendance | Table pagination hits page=2 API and zero critical console errors occur [Checklist Cat 5,… | Error: expect(received).toEqual(expected) // deep equality |
| 18 | `TC-MA-V3-001` | Attendance | 02 Manual Attendance | Empty employee list renders clean empty-state message without crashing [Checklist Cat 5] | Error: expect(received).toEqual(expected) // deep equality |
| 19 | `TC-MA-V3-002` | Attendance | 02 Manual Attendance | Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4] | Test timeout of 60000ms exceeded. |
| 20 | `TC-MA-V3-005` | Attendance | 02 Manual Attendance | Manual Attendance renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horiz… | Error: expect(received).toEqual(expected) // deep equality |
| 21 | `TC-MA-V3-006` | Attendance | 02 Manual Attendance | Filter section is minimized (collapsed) by default on first page load and expands on clic… | Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance |
| 22 | `TC-MA-V3-007` | Attendance | 02 Manual Attendance | Manual Attendance table header displays exact title "Manual Attendance List" and renders … | Error: expect(locator).toContainText(expected) failed |
| 23 | `TC-MA-V3-008` | Attendance | 02 Manual Attendance | Manual Attendance renders cleanly across all Mobile & Tablet viewports (360px to 1024px) … | Error: expect(received).toEqual(expected) // deep equality |
| 24 | `TC-MA-V3-009` | Attendance | 02 Manual Attendance | Manual Attendance renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with … | Error: expect(received).toEqual(expected) // deep equality |
| 25 | `TC-MA-V3-010` | Attendance | 02 Manual Attendance | Manual Attendance renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Deskt… | Error: expect(received).toEqual(expected) // deep equality |
| 26 | `TC-MA-V3-012` | Attendance | 02 Manual Attendance | Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switc… | Error: expect(locator).toBeVisible() failed |
| 27 | `TC-MA-V3-013` | Attendance | 02 Manual Attendance | Bulk Update modal displays exact placeholders and closes cleanly via Escape key and heade… | Error: expect(received).toEqual(expected) // deep equality |
| 28 | `TC-MA-V3-014` | Attendance | 02 Manual Attendance | Loading spinner appears cleanly while list-employees API is pending and clears once rows … | Error: expect(received).toEqual(expected) // deep equality |
| 29 | `TC-MA-V3-015` | Attendance | 02 Manual Attendance | Locked attendance record (is_locked: true) hides Edit action and prevents inline editing … | Error: expect(received).toEqual(expected) // deep equality |
| 30 | `TC-AS-001` | Attendance | 03 Attendance Settings | Page displays title "Attendance Settings", Filters starts minimized by default with expan… | Error: expect(locator).toBeVisible() failed |
| 31 | `TC-AS-016` | Attendance | 03 Attendance Settings | Zero critical console or runtime errors occur across full Attendance Settings screen [Che… | Error: expect(received).toEqual(expected) // deep equality |
| 32 | `TC-AS-V3-001` | Attendance | 03 Attendance Settings | Empty company locations list renders "No locations for this company." cleanly without cra… | Error: expect(received).toEqual(expected) // deep equality |
| 33 | `TC-AS-V3-002` | Attendance | 03 Attendance Settings | Dashboard hides Lock Day of Month when Auto Lock is disabled and formats 0/null punch lim… | Error: expect(received).toEqual(expected) // deep equality |
| 34 | `TC-AS-V3-006` | Attendance | 03 Attendance Settings | Attendance Settings renders cleanly on Mobile (375x812) and Tablet (768x1024) with no hor… | Error: expect(received).toEqual(expected) // deep equality |
| 35 | `TC-AS-V3-007` | Attendance | 03 Attendance Settings | Attendance Settings renders cleanly across all Mobile & Tablet viewports (360px to 1024px… | Error: expect(received).toEqual(expected) // deep equality |
| 36 | `TC-AS-V3-008` | Attendance | 03 Attendance Settings | Attendance Settings renders cleanly across 12", 13", 14", 15", and 16" Laptop screens wit… | Error: expect(received).toEqual(expected) // deep equality |
| 37 | `TC-AS-V3-009` | Attendance | 03 Attendance Settings | Attendance Settings renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Des… | Error: expect(received).toEqual(expected) // deep equality |
| 38 | `TC-AS-V3-010` | Attendance | 03 Attendance Settings | Attendance Settings page displays all 5 exact section titles (4 configuration cards + 1 "… | Error: expect(received).toEqual(expected) // deep equality |
| 39 | `TC-AS-V3-012` | Attendance | 03 Attendance Settings | Edit Settings and Location Override modals close cleanly via Escape key and header close … | Error: expect(received).toEqual(expected) // deep equality |
| 40 | `TC-AS-V3-013` | Attendance | 03 Attendance Settings | Loading spinner appears cleanly while Attendance Settings API is pending and clears once … | Error: expect(received).toEqual(expected) // deep equality |
| 41 | `TC-CH-001` | Attendance | 04 Company Holiday | Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filte… | Error: expect(locator).toBeVisible() failed |
| 42 | `TC-CH-002` | Attendance | 04 Company Holiday | Company (*) filter pre-selects user company, lists & searches companies, and switches com… | Error: expect(received).toEqual(expected) // deep equality |
| 43 | `TC-CH-003` | Attendance | 04 Company Holiday | Location filter loads company locations, supports Load More & Search, and filters table v… | Error: expect(received).toEqual(expected) // deep equality |
| 44 | `TC-CH-004` | Attendance | 04 Company Holiday | Reset button is disabled by default, enables when Location is selected, and clears Locati… | Error: expect(received).toEqual(expected) // deep equality |
| 45 | `TC-CH-005` | Attendance | 04 Company Holiday | Feature Audit History button opens audit history modal and hits GET /company-holiday/mode… | Error: expect(received).toEqual(expected) // deep equality |
| 46 | `TC-CH-006` | Attendance | 04 Company Holiday | Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty… | Error: expect(locator).toContainText(expected) failed |
| 47 | `TC-CH-007` | Attendance | 04 Company Holiday | Create Holiday validates End Date >= Start Date, then submits valid Yearly holiday via PO… | Error: expect(received).toEqual(expected) // deep equality |
| 48 | `TC-CH-008` | Attendance | 04 Company Holiday | Checking Weekly hides Date pickers, shows Non-working Days (*) pills, enforces mutual exc… | Error: expect(received).toEqual(expected) // deep equality |
| 49 | `TC-CH-009` | Attendance | 04 Company Holiday | Table displays total count (25), all 8 required columns, holiday type badges, All Locatio… | Error: expect(received).toEqual(expected) // deep equality |
| 50 | `TC-CH-010` | Attendance | 04 Company Holiday | Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/detai… | Error: expect(locator).toBeVisible() failed |
| 51 | `TC-CH-011` | Attendance | 04 Company Holiday | Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View ope… | Error: expect(locator).toBeVisible() failed |
| 52 | `TC-CH-012` | Attendance | 04 Company Holiday | Row Actions -> Edit opens "Edit Company Holiday" pre-filled via GET /101/details/ and sav… | Error: expect(received).toEqual(expected) // deep equality |
| 53 | `TC-CH-013` | Attendance | 04 Company Holiday | Row Actions -> Record Audit History opens record history modal and hits GET /company-holi… | Error: expect(received).toEqual(expected) // deep equality |
| 54 | `TC-CH-014` | Attendance | 04 Company Holiday | Row Actions -> Delete opens confirmation modal, Cancel aborts cleanly, and Confirm hits D… | Error: expect(received).toEqual(expected) // deep equality |
| 55 | `TC-CH-015` | Attendance | 04 Company Holiday | Table pagination Page 2 and Rows-per-page selector hit GET /company-holiday/fetch-all/ wi… | Error: expect(received).toEqual(expected) // deep equality |
| 56 | `TC-CH-016` | Attendance | 04 Company Holiday | Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears… | Error: expect(locator).toBeVisible() failed |
| 57 | `TC-CH-017` | Attendance | 04 Company Holiday | Create Holiday supports both One-time (Default) and Monthly recurring submissions with ex… | Error: expect(received).toEqual(expected) // deep equality |
| 58 | `TC-CH-V3-001` | Attendance | 04 Company Holiday | Empty holiday list renders clean empty-state message without crashing [Checklist Cat 5] | Error: expect(received).toEqual(expected) // deep equality |
| 59 | `TC-CH-V3-004` | Attendance | 04 Company Holiday | Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are… | Error: expect(locator).toHaveCount(expected) failed |
| 60 | `TC-CH-V3-005` | Attendance | 04 Company Holiday | Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves … | Error: expect(locator).toBeVisible() failed |
| 61 | `TC-CH-V3-006` | Attendance | 04 Company Holiday | Company Holiday table header displays exact title "Company Holidays List" and renders exa… | Error: expect(locator).toContainText(expected) failed |
| 62 | `TC-CH-V3-007` | Attendance | 04 Company Holiday | Company Holiday renders cleanly across all Mobile & Tablet viewports (360px to 1024px) wi… | Error: expect(received).toEqual(expected) // deep equality |
| 63 | `TC-CH-V3-008` | Attendance | 04 Company Holiday | Company Holiday renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no… | Error: expect(received).toEqual(expected) // deep equality |
| 64 | `TC-CH-V3-009` | Attendance | 04 Company Holiday | Company Holiday renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop… | Error: expect(received).toEqual(expected) // deep equality |
| 65 | `TC-CH-V3-010` | Attendance | 04 Company Holiday | Hub tab navigation switches between "Company Holiday" and "Employee Specific Holiday" whi… | Error: expect(received).toEqual(expected) // deep equality |
| 66 | `TC-CH-V3-011` | Attendance | 04 Company Holiday | Create Holiday modal enforces maxLength caps (150 chars on Holiday Name, 500 chars on Des… | Error: expect(received).toEqual(expected) // deep equality |
| 67 | `TC-CH-V3-012` | Attendance | 04 Company Holiday | Modals close cleanly via keyboard Escape key and header close (x) button without submitti… | Error: expect(locator).toBeVisible() failed |
| 68 | `TC-CH-V3-013` | Attendance | 04 Company Holiday | Loading spinners appear cleanly while list and holiday details API responses are pending … | Error: expect(locator).toBeVisible() failed |
| 69 | `TC-CH-V3-014` | Attendance | 04 Company Holiday | Edit Holiday supports converting Dated <-> Weekly types with dynamic fields, validation, … | Error: expect(received).toEqual(expected) // deep equality |
| 70 | `TC-CH-V3-017` | Attendance | 04 Company Holiday | Clearing a saved Location inside Edit Modal restores "All Locations" placeholder and send… | Error: expect(received).toEqual(expected) // deep equality |
| 71 | `TC-CH-ESH-001` | Attendance | 04 Company Holiday | Employee Specific Holiday tab loads utils & list APIs, displays all columns & day badges,… | Error: expect(received).toEqual(expected) // deep equality |
| 72 | `TC-CH-ESH-002` | Attendance | 04 Company Holiday | Employee Specific Holiday Location filter, Search, and Reset hit exact list API query par… | Error: expect(received).toEqual(expected) // deep equality |
| 73 | `TC-CH-ESH-003` | Attendance | 04 Company Holiday | Add Employee Specific Holiday modal validates required Employee (*) & Holiday Days (*) an… | Test timeout of 60000ms exceeded. |
| 74 | `TC-CH-ESH-004` | Attendance | 04 Company Holiday | Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (G… | Error: expect(locator).toBeVisible() failed |
| 75 | `TC-CH-ESH-005` | Attendance | 04 Company Holiday | Employee Specific Holiday Bulk Update modal loads employees, selects days, and submits PO… | Test timeout of 60000ms exceeded. |
| 76 | `TC-CH-ESH-006` | Attendance | 04 Company Holiday | Employee Specific Holiday Feature Audit History, empty state, and HTTP 500 resilience wor… | Test timeout of 60000ms exceeded. |
| 77 | `TC-ER-001` | Attendance | 05 Employee Regularization | Page displays "Employee Regularization Requests" heading, Filters minimized by default wi… | Error: expect(locator).toBeVisible() failed |
| 78 | `TC-ER-002` | Attendance | 05 Employee Regularization | Company (*) filter pre-selects user company, lists & searches companies, and switches com… | Error: expect(received).toEqual(expected) // deep equality |
| 79 | `TC-ER-003` | Attendance | 05 Employee Regularization | Requested Status and Status filters load choices from /utils/ and filter table via exact … | Error: expect(received).toEqual(expected) // deep equality |
| 80 | `TC-ER-004` | Attendance | 05 Employee Regularization | Start Date and End Date filters select valid past dates and pass start_date & end_date to… | Error: expect(received).toEqual(expected) // deep equality |
| 81 | `TC-ER-005` | Attendance | 05 Employee Regularization | Reset button, collapsed filter chip (x) clear, and Company switch cascading reset all cle… | Error: expect(received).toEqual(expected) // deep equality |
| 82 | `TC-ER-006` | Attendance | 05 Employee Regularization | Feature Audit History button opens modal, hits GET /model-history/, displays history data… | Error: expect(received).toEqual(expected) // deep equality |
| 83 | `TC-ER-007` | Attendance | 05 Employee Regularization | Table displays count badge (25), all 8 columns, status badges, On Leave leave type, searc… | Error: expect(received).toEqual(expected) // deep equality |
| 84 | `TC-ER-008` | Attendance | 05 Employee Regularization | Pagination Page 2 and Rows-per-page selector (50) hit GET /fetch-all/ with exact page & p… | Error: expect(received).toEqual(expected) // deep equality |
| 85 | `TC-ER-009` | Attendance | 05 Employee Regularization | Clicking a table row navigates to Details page, hits GET /301/details/, displays specs ca… | Error: expect(received).toEqual(expected) // deep equality |
| 86 | `TC-ER-010` | Attendance | 05 Employee Regularization | Row Actions menu displays View & Record Audit History (no Delete) and opens Record Histor… | Error: expect(received).toEqual(expected) // deep equality |
| 87 | `TC-ER-011` | Attendance | 05 Employee Regularization | Approved Details page (id=302, can_edit: false) shows Approval & Review Details card and … | Error: expect(received).toEqual(expected) // deep equality |
| 88 | `TC-ER-012` | Attendance | 05 Employee Regularization | Details page Review modal verifies placeholders, Cancel/Esc/(x) dismiss, and submits Pres… | Error: expect(received).toEqual(expected) // deep equality |
| 89 | `TC-ER-013` | Attendance | 05 Employee Regularization | Review modal switching Approved Status to "On Leave" hides times, requires Leave Type (*)… | Error: expect(received).toEqual(expected) // deep equality |
| 90 | `TC-ER-014` | Attendance | 05 Employee Regularization | Signatory Approvals modal Approve (optional comment) and Reject (mandatory comment) hit e… | Error: expect(received).toEqual(expected) // deep equality |
| 91 | `TC-ER-015` | Attendance | 05 Employee Regularization | Signatory Override Approve, Override Reject & Signatory History modal work and hit exact … | Error: expect(received).toEqual(expected) // deep equality |
| 92 | `TC-ER-V3-001` | Attendance | 05 Employee Regularization | Empty regularization list renders clean empty-state message without crashing [Checklist C… | Error: expect(received).toEqual(expected) // deep equality |
| 93 | `TC-ER-V3-003` | Attendance | 05 Employee Regularization | Loading spinners appear cleanly while list and details APIs are pending and clear once re… | Error: expect(locator).toBeVisible() failed |
| 94 | `TC-ER-V3-007` | Attendance | 05 Employee Regularization | List table header strictly displays "Employee Regularization List" and renders exactly 1 … | Error: expect(locator).toContainText(expected) failed |
| 95 | `TC-ER-V3-008` | Attendance | 05 Employee Regularization | Details page displays "Employee Regularization Details" heading and exact 3 section cards… | Error: expect(locator).toBeVisible() failed |
| 96 | `TC-ER-V3-009` | Attendance | 05 Employee Regularization | Employee Regularization renders cleanly across all Mobile & Tablet viewports (360px to 10… | Error: expect(received).toEqual(expected) // deep equality |
| 97 | `TC-ER-V3-010` | Attendance | 05 Employee Regularization | Employee Regularization renders cleanly across 12", 13", 14", 15", and 16" Laptop screens… | Error: expect(received).toEqual(expected) // deep equality |
| 98 | `TC-ER-V3-011` | Attendance | 05 Employee Regularization | Employee Regularization renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K… | Error: expect(received).toEqual(expected) // deep equality |
| 99 | `TC-ER-V3-012` | Attendance | 05 Employee Regularization | HR override review (can_hr_edit: true) enables Edit and populated signatory_history rende… | Error: expect(locator).toBeVisible() failed |
| 100 | `TC-RA-001` | Attendance | 06 Record Attendance | Page displays "Attendance Records" heading, Filters minimized by default with expand opti… | Error: expect(locator).toBeVisible() failed |
| 101 | `TC-RA-002` | Attendance | 06 Record Attendance | Company (*) filter pre-selects user company, lists & searches companies, and switches com… | Error: expect(received).toEqual(expected) // deep equality |
| 102 | `TC-RA-003` | Attendance | 06 Record Attendance | Location, Department, and Status filters load dynamically and call list-attendance-record… | Error: expect(received).toEqual(expected) // deep equality |
| 103 | `TC-RA-004` | Attendance | 06 Record Attendance | Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading … | Error: expect(page).not.toHaveURL(expected) failed |
| 104 | `TC-RA-005` | Attendance | 06 Record Attendance | Show Analytics toggle hits GET /analytics/, renders all 6 KPI cards, and clicking Late ca… | Error: expect(received).toEqual(expected) // deep equality |
| 105 | `TC-RA-006` | Attendance | 06 Record Attendance | Sync BioTime modal opens via More Actions, supports Esc/(x)/Cancel dismiss, and submits P… | Error: expect(received).toEqual(expected) // deep equality |
| 106 | `TC-RA-007` | Attendance | 06 Record Attendance | Lock and Unlock Attendance modals hit exact PATCH /lock-attendance/ and /unlock-attendanc… | Error: expect(received).toEqual(expected) // deep equality |
| 107 | `TC-RA-008` | Attendance | 06 Record Attendance | Export Reports opens Select Company Report Type (4 cards), exports Daily PDF and queues M… | Test timeout of 60000ms exceeded. |
| 108 | `TC-RA-009` | Attendance | 06 Record Attendance | Audit History via More Actions opens Feature Audit History modal and hits GET /model-hist… | Error: expect(received).toEqual(expected) // deep equality |
| 109 | `TC-RA-010` | Attendance | 06 Record Attendance | Table displays count (25), all 10 columns, badges, search placeholder, and Search hits GE… | Error: expect(received).toEqual(expected) // deep equality |
| 110 | `TC-RA-011` | Attendance | 06 Record Attendance | Pagination Page 2 and Rows-per-page selector (50) hit GET /list-attendance-records/ with … | Error: expect(received).toEqual(expected) // deep equality |
| 111 | `TC-RA-012` | Attendance | 06 Record Attendance | Clicking Punches/Remarks View button opens NotesModal, hits GET /701/detail/, displays pu… | Error: expect(received).toEqual(expected) // deep equality |
| 112 | `TC-RA-013` | Attendance | 06 Record Attendance | Row Actions -> Employee Reports opens 4 report cards, views Daily Report & exports PDF, a… | Error: expect(received).toEqual(expected) // deep equality |
| 113 | `TC-RA-014` | Attendance | 06 Record Attendance | Row Actions -> Record Audit History opens modal, hits GET /701/history/, and renders audi… | Error: expect(received).toEqual(expected) // deep equality |
| 114 | `TC-RA-015` | Attendance | 06 Record Attendance | Unhealthy ingest-health response displays critical sync banner, expands Show details, and… | Error: expect(received).toEqual(expected) // deep equality |
| 115 | `TC-RA-V3-001` | Attendance | 06 Record Attendance | Empty attendance records list renders clean empty-state message without crashing [Checkli… | Error: expect(received).toEqual(expected) // deep equality |
| 116 | `TC-RA-V3-003` | Attendance | 06 Record Attendance | Loading spinners appear cleanly while list and NotesModal detail APIs are pending and cle… | Error: expect(received).toEqual(expected) // deep equality |
| 117 | `TC-RA-V3-007` | Attendance | 06 Record Attendance | Table card header strictly displays "Attendance Records" and renders exactly 1 visible ta… | Error: expect(locator).toContainText(expected) failed |
| 118 | `TC-RA-V3-008` | Attendance | 06 Record Attendance | Record Attendance renders cleanly across all Mobile & Tablet viewports (360px to 1024px) … | Error: expect(received).toEqual(expected) // deep equality |
| 119 | `TC-RA-V3-009` | Attendance | 06 Record Attendance | Record Attendance renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with … | Error: expect(received).toEqual(expected) // deep equality |
| 120 | `TC-RA-V3-010` | Attendance | 06 Record Attendance | Record Attendance renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Deskt… | Error: expect(received).toEqual(expected) // deep equality |
| 121 | `TC-RA-V3-011` | Attendance | 06 Record Attendance | Company Custom Range export modal and Employee Weekly & Custom Range report tabs work cle… | Test timeout of 60000ms exceeded. |
| 122 | `TC-OT-001` | Attendance | 07 Overtime Management | Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimize… | Error: expect(locator).toBeVisible() failed |
| 123 | `TC-OT-002` | Attendance | 07 Overtime Management | Overtime Type Company (*) filter switches company and Feature Audit History hits GET /ove… | Error: expect(received).toEqual(expected) // deep equality |
| 124 | `TC-OT-003` | Attendance | 07 Overtime Management | Add Overtime Type modal validates required fields, placeholders, Esc/(x) dismiss, rate_mu… | Error: expect(received).toEqual(expected) // deep equality |
| 125 | `TC-OT-004` | Attendance | 07 Overtime Management | Overtime Type table displays count (25), all 8 columns, calculation badges, multiplier, A… | Error: expect(received).toEqual(expected) // deep equality |
| 126 | `TC-OT-005` | Attendance | 07 Overtime Management | Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View… | Error: expect(locator).toBeVisible() failed |
| 127 | `TC-OT-006` | Attendance | 07 Overtime Management | Overtime Type Row Actions -> Edit submits PATCH /overtime-type/11/update/ and Record Audi… | Error: expect(received).toEqual(expected) // deep equality |
| 128 | `TC-OT-007` | Attendance | 07 Overtime Management | Overtime Type Delete confirms DELETE /11/delete/ (Cancel aborts) and Pagination Page 2 & … | Error: expect(received).toEqual(expected) // deep equality |
| 129 | `TC-OT-008` | Attendance | 07 Overtime Management | Switching between Overtime Type and Overtime Record hub tabs updates ?tab=, preserves com… | Error: expect(received).toEqual(expected) // deep equality |
| 130 | `TC-OT-009` | Attendance | 07 Overtime Management | Overtime Record tab filters (Overtime Type, Employee, Status), Reset, collapsed chip (x),… | Error: expect(received).toEqual(expected) // deep equality |
| 131 | `TC-OT-010` | Attendance | 07 Overtime Management | Overtime Record table shows count (25), all 9 columns, currency formatting, status badges… | Error: expect(received).toEqual(expected) // deep equality |
| 132 | `TC-OT-011` | Attendance | 07 Overtime Management | Add Overtime Record modal validates fields & numeric bounds (hours 0-24, rate >= 0) and s… | Error: expect(received).toEqual(expected) // deep equality |
| 133 | `TC-OT-012` | Attendance | 07 Overtime Management | Overtime Record Row Actions show Delete only on PENDING rows, hit DELETE /601/delete/, an… | Error: expect(received).toEqual(expected) // deep equality |
| 134 | `TC-OT-013` | Attendance | 07 Overtime Management | Clicking Overtime Record row navigates to /attendance/overtime-record/601, hits GET /601/… | Error: expect(received).toEqual(expected) // deep equality |
| 135 | `TC-OT-014` | Attendance | 07 Overtime Management | Overtime Record Details page Edit opens "Edit Overtime Record" with disabled employee fie… | Error: expect(received).toEqual(expected) // deep equality |
| 136 | `TC-OT-015` | Attendance | 07 Overtime Management | Overtime Record Details page Approve submits PATCH /601/approve/ with status APPROVED [Ch… | Error: expect(received).toEqual(expected) // deep equality |
| 137 | `TC-OT-016` | Attendance | 07 Overtime Management | Overtime Record Details page Reject enforces mandatory remarks and submits PATCH /601/app… | Error: expect(received).toEqual(expected) // deep equality |
| 138 | `TC-OT-V3-001` | Attendance | 07 Overtime Management | Empty lists on both Overtime Type and Overtime Record tabs render cleanly without crashin… | Error: expect(received).toEqual(expected) // deep equality |
| 139 | `TC-OT-V3-003` | Attendance | 07 Overtime Management | Loading spinners appear cleanly while Overtime Type list and Record details APIs are pend… | Error: expect(received).toEqual(expected) // deep equality |
| 140 | `TC-OT-V3-006` | Attendance | 07 Overtime Management | Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edi… | Error: expect(locator).toHaveCount(expected) failed |
| 141 | `TC-OT-V3-007` | Attendance | 07 Overtime Management | Table card header strictly displays "Overtime List" and renders exactly 1 visible table [… | Error: expect(locator).toContainText(expected) failed |
| 142 | `TC-OT-V3-008` | Attendance | 07 Overtime Management | Overtime Management renders cleanly across all Mobile & Tablet viewports (360px to 1024px… | Error: expect(received).toEqual(expected) // deep equality |
| 143 | `TC-OT-V3-009` | Attendance | 07 Overtime Management | Overtime Management renders cleanly across 12", 13", 14", 15", and 16" Laptop screens wit… | Error: expect(received).toEqual(expected) // deep equality |
| 144 | `TC-OT-V3-010` | Attendance | 07 Overtime Management | Overtime Management renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Des… | Error: expect(received).toEqual(expected) // deep equality |
| 145 | `TC-MR-001` | Attendance | 08 My Regularization Request | Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-… | Error: expect(locator).toBeVisible() failed |
| 146 | `TC-MR-002` | Attendance | 08 My Regularization Request | Company (*) filter pre-selection, multi-company search, and switching Company hits fetch-… | Error: expect(received).toEqual(expected) // deep equality |
| 147 | `TC-MR-003` | Attendance | 08 My Regularization Request | Requested Status & Status filters load options from /utils/ and filter table via exact qu… | Error: expect(received).toEqual(expected) // deep equality |
| 148 | `TC-MR-004` | Attendance | 08 My Regularization Request | Start Date & End Date pickers select valid past dates and pass start_date & end_date to f… | Error: expect(received).toEqual(expected) // deep equality |
| 149 | `TC-MR-005` | Attendance | 08 My Regularization Request | Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company swi… | Error: expect(received).not.toContain(expected) // indexOf |
| 150 | `TC-MR-006` | Attendance | 08 My Regularization Request | Feature Audit History opens modal, hits GET /model-history/, displays audit log, and clos… | Error: expect(received).toEqual(expected) // deep equality |
| 151 | `TC-MR-007` | Attendance | 08 My Regularization Request | New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half… | Error: expect(locator).toBeVisible() failed |
| 152 | `TC-MR-008` | Attendance | 08 My Regularization Request | New Request modal handles 404 attendance error, enforces required fields, and submits val… | Error: expect(locator).toBeDisabled() failed |
| 153 | `TC-MR-009` | Attendance | 08 My Regularization Request | Table shows count (25 records), all 8 columns, status badges, On Leave label, Page 2, and… | Error: expect(received).toEqual(expected) // deep equality |
| 154 | `TC-MR-010` | Attendance | 08 My Regularization Request | Row Actions shows Delete ONLY on can_delete=true Draft row (hidden on Approved), executes… | Error: expect(received).toEqual(expected) // deep equality |
| 155 | `TC-MR-011` | Attendance | 08 My Regularization Request | Clicking Draft row navigates to /attendance/my-regularization-request/401, renders both c… | Error: expect(received).toEqual(expected) // deep equality |
| 156 | `TC-MR-012` | Attendance | 08 My Regularization Request | Details Page (Draft id=401) Edit opens pre-filled modal, closes via Esc, validates empty … | Error: expect(received).toEqual(expected) // deep equality |
| 157 | `TC-MR-013` | Attendance | 08 My Regularization Request | Details Page (Draft id=401) Submit confirmation cancels cleanly then confirms via PATCH /… | Error: expect(received).toEqual(expected) // deep equality |
| 158 | `TC-MR-014` | Attendance | 08 My Regularization Request | Approved Details Page (id=402) displays Approval & Review Details card and hides Submit, … | Error: expect(received).toEqual(expected) // deep equality |
| 159 | `TC-MR-V3-001` | Attendance | 08 My Regularization Request | Empty list (results: []) renders clean empty-state message without crashing | Error: expect(received).toEqual(expected) // deep equality |
| 160 | `TC-MR-V3-003` | Attendance | 08 My Regularization Request | Loading spinners appear under delayed fetch-all and details API responses and clear once … | Error: expect(received).toEqual(expected) // deep equality |
| 161 | `TC-MR-V3-006` | Attendance | 08 My Regularization Request | Read-only user (view=true only) sees table while New Request, Feature Audit History, and … | Test timeout of 60000ms exceeded. |
| 162 | `TC-MR-V3-007` | Attendance | 08 My Regularization Request | Strict table card header title displays "My Regularization Request List" with exactly 1 v… | Error: expect(locator).toBeVisible() failed |
| 163 | `TC-MR-V3-008` | Attendance | 08 My Regularization Request | Details page displays "Regularization Request Details" heading and all 3 section cards fo… | Error: expect(locator).toBeVisible() failed |
| 164 | `TC-MR-V3-009` | Attendance | 08 My Regularization Request | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(received).toEqual(expected) // deep equality |
| 165 | `TC-MR-V3-010` | Attendance | 08 My Regularization Request | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(received).toEqual(expected) // deep equality |
| 166 | `TC-MR-V3-011` | Attendance | 08 My Regularization Request | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(received).toEqual(expected) // deep equality |
| 167 | `TC-MR-V3-012` | Attendance | 08 My Regularization Request | Pending Details shows Signatory Approvals modal and Draft Details Delete redirects back t… | Error: expect(locator).toBeVisible() failed |
| 168 | `TC-AR-001` | Attendance | 09 Attendance Reports | Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report car… | Error: expect(locator).toBeVisible() failed |
| 169 | `TC-AR-002` | Attendance | 09 Attendance Reports | Opening Attendance Register hits preview API, renders 7 KPI cards, Report Parameters, gro… | Error: expect(received).toEqual(expected) // deep equality |
| 170 | `TC-AR-003` | Attendance | 09 Attendance Reports | Opening Attendance Summary hits preview API and renders KPI cards, By Department, By Loca… | Error: expect(received).toEqual(expected) // deep equality |
| 171 | `TC-AR-004` | Attendance | 09 Attendance Reports | Opening Attendance Exceptions hits preview API, renders 6 KPI cards, By Exception Type wi… | Error: expect(received).toEqual(expected) // deep equality |
| 172 | `TC-AR-005` | Attendance | 09 Attendance Reports | Report Filters start minimized by default and expand showing all expected fields and plac… | Error: expect(locator).toBeVisible() failed |
| 173 | `TC-AR-006` | Attendance | 09 Attendance Reports | Applying Location, Department, Employee Search, and From/To Dates hits preview with exact… | Test timeout of 60000ms exceeded. |
| 174 | `TC-AR-007` | Attendance | 09 Attendance Reports | Exceptions filters (Exception Type & Late Threshold) pass exact params and Company switch… | Error: expect(received).toEqual(expected) // deep equality |
| 175 | `TC-AR-008` | Attendance | 09 Attendance Reports | Detail table server pagination Next & Prev buttons hit preview API with page=2 and page=1 | Error: expect(received).toEqual(expected) // deep equality |
| 176 | `TC-AR-009` | Attendance | 09 Attendance Reports | Download Excel hits GET /excel/ with Bearer token and View PDF posts to /api/pdf-preview … | Error: expect(received).toEqual(expected) // deep equality |
| 177 | `TC-AR-V3-001` | Attendance | 09 Attendance Reports | Empty report preview rows render "No records match the selected filters." cleanly | Error: expect(received).toEqual(expected) // deep equality |
| 178 | `TC-AR-V3-003` | Attendance | 09 Attendance Reports | Promise-gated preview displays "Building the report…" loading spinner and clears once res… | Error: expect(received).toEqual(expected) // deep equality |
| 179 | `TC-AR-V3-004` | Attendance | 09 Attendance Reports | Typing an impossible date (31-02-2026) in From Date reverts cleanly on blur without sendi… | Error: expect(received).toEqual(expected) // deep equality |
| 180 | `TC-AR-V3-007` | Attendance | 09 Attendance Reports | Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Dow… | Error: expect(locator).toHaveCount(expected) failed |
| 181 | `TC-AR-V3-008` | Attendance | 09 Attendance Reports | Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exac… | Error: expect(locator).toBeVisible() failed |
| 182 | `TC-AR-V3-009` | Attendance | 09 Attendance Reports | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal over… | Error: expect(received).toEqual(expected) // deep equality |
| 183 | `TC-AR-V3-010` | Attendance | 09 Attendance Reports | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overf… | Error: expect(received).toEqual(expected) // deep equality |
| 184 | `TC-AR-V3-011` | Attendance | 09 Attendance Reports | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero… | Error: expect(received).toEqual(expected) // deep equality |
| 185 | `TC-AR-V3-012` | Attendance | 09 Attendance Reports | HTTP 500 on initial /catalogue/list/ stays stable and breakdown chart spec renders cleanl… | Error: expect(received).toEqual(expected) // deep equality |

---

