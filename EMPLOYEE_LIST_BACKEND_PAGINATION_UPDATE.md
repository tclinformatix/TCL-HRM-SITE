# Employee List Update Summary (12 April 2026)

## What was requested

1. Fix key issues.
2. Update employee list to use backend pagination and include `page` in request URL.
3. Fix responsive issues.
4. Create a markdown document explaining all updates.

## Files updated

- `src/app/(admin)/employees/employee-list/page.jsx`
- `src/helpers/employeeData.js`
- `src/app/api/auth/[...nextauth]/options.js`

## 1) Employee list now uses backend pagination

### What changed

In `src/helpers/employeeData.js`:

- Added `getEmployeesPaginated({ page, companyId, pageSize })`.
- API endpoint used:
  - `/api/employee/employees/fetch-all-employees`
- Query params now include:
  - `company_id`
  - `page`
  - `page_size`
- Response normalization added to support both response shapes:
  - wrapped: `{ data: { ...paginationFields } }`
  - direct: `{ ...paginationFields }`

In `src/app/(admin)/employees/employee-list/page.jsx`:

- Replaced `getAllEmployees` usage with `getEmployeesPaginated`.
- `fetchEmployees(currentPage)` now sends backend page number.
- Added server pagination states:
  - `totalEmployeesCount`
  - `serverTotalPages`
  - `hasNextPage`
  - `hasPreviousPage`
- Pagination controls now use backend metadata (`next`/`previous`) and page numbers.

### Result

- The employee list request now includes `page` as requested.
- Page navigation now fetches each backend page instead of slicing one large local list.

## 2) Responsive improvements applied in Employee List UI

Updated in `src/app/(admin)/employees/employee-list/page.jsx`:

- Header action buttons now wrap on smaller screens.
- Filter controls changed from fixed `md` columns to responsive breakpoints:
  - `xs`, `sm`, `lg` widths for better stacking.
- Top controls are left-aligned on mobile and right-aligned on larger screens.
- Table action buttons in each row now wrap (`flex-wrap`) to prevent overflow.
- Footer pagination area now stacks vertically on smaller screens.
- Pagination list now wraps (`flex-wrap`) to avoid horizontal clipping.
- Removed forced table `text-nowrap` from the main employee table for better mobile behavior.

## 3) Security/config issue fixes applied

Updated in `src/app/api/auth/[...nextauth]/options.js`:

- Replaced hardcoded NextAuth secret with environment variable:
  - `secret: process.env.NEXTAUTH_SECRET`
- Fixed `session.maxAge`, `session.updateAge`, and `jwt.maxAge` units to seconds.

## Validation done

Checked diagnostics for modified files:

- No errors found in:
  - `src/app/(admin)/employees/employee-list/page.jsx`
  - `src/helpers/employeeData.js`
  - `src/app/api/auth/[...nextauth]/options.js`

## Important behavior note

- Current search and dropdown filters in employee list still run on the currently loaded page data.
- If you want global filtering across all records, backend filter params should be added and sent with each paginated request.

## Suggested next step (optional)

If you want, I can implement server-side filtering for these fields in the same page:

- search text
- status
- company
- location
- department
- designation

That will make filtering accurate across all pages, not only the current page.
