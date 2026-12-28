# Salary Module — UI Automation Frontend Automation Checklist

Covers all **6 active Salary sub-modules** across **Old Stable (`:3000`)** and **New `@/core` (`:3001`)** with 100% network mocking (zero DB/backend dependency) and all 8 Official Frontend Checklist Categories:

| # | Sub-Module | Route | RBAC Key | Old vs New Details Architecture |
|---|---|---|---|---|
| 01 | Salary Grades | `/salary/salary-grades` | `salary-grade` | In-Modal (`SalaryGradeDetailsModal`) on BOTH |
| 02 | Salary Structures | `/salary/salary-structures` (+ `/[id]`) | `salary-structures` | Dedicated `[id]` page on BOTH |
| 03 | Salary Allowance Types | `/salary/salary-allowance-type` | `salary-allowance-type` | Old `[id]` page -> New In-Modal Archetype B |
| 04 | Salary Deduction Types | `/salary/salary-deduction-type` | `salary-deduction-type` | Old `[id]` page -> New In-Modal Archetype B (`Max Amount` -> `Max Limit`) |
| 05 | Bonus Types | `/salary/bonus-types` | `bonus-types` | Old `[id]` page -> New In-Modal Archetype B (`Bonus Code` -> `Code`) |
| 06 | Bonus Records | `/salary/bonus-records` (+ `/[id]`) | `bonus-records` | Dedicated `[id]` page on BOTH + Bulk Upload + Bulk Approve/Reject |
