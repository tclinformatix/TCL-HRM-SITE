# Work Shifts — Manual & Automation Test Design

## 1. Page Header
- The top of the page must display the title **Work Shifts**.

## 2. Filter Section
- The filter section must load correctly.
- By default, the filter section must be minimized and provide an expand/collapse option.
- The search option inside filter dropdowns must work accurately.
- When a filter dropdown has a large dataset, a **Load More** option displaying the remaining/loaded record count must be available.
- **Company (`*`) Filter:**
  - Must be permanently marked as mandatory with `*`.
  - Must automatically select the logged-in user's company by default.
  - If multiple companies are available, the dropdown must list all available companies.
  - The search option inside the Company dropdown must work accurately.
- **Location Filter:**
  - Must load locations dynamically based on the selected company.
  - When the location list is large, a **Load More** option with the data count must be available.
- **Department Filter:**
  - Must load departments dynamically based on the selected company.

## 3. Button Section
- Every button must call the correct API endpoint or utility function.
- **Reset Button:**
  - Must be inactive by default when no filter is selected.
  - Must become active/visible when any filter is selected.
- **Feature Audit History Button:**
  - Must open the audit history modal and call the correct API endpoint:
    `GET http://localhost:8000/api/service_attendance/workshifts/model-history/?page=1`
- **Create Work Shift Button & Modal:**
  - Clicking the **Create** button must open the Create Work Shift modal containing the following fields and controls:
    - **Company (`*`)** dropdown (auto-selected with the employee's company by default)
    - **Location (`*`)** dropdown
    - **Department (`*`)** dropdown
    - **Shift Name (`*`)** text field
    - **Start Time (`*`)** time picker
    - **End Time (`*`)** time picker
    - **Grace Period (Minutes)** text field
    - **Break Duration (Minutes)** text field
    - **Repeat Late Schedule (Count)** text field
    - **Flexible Hours** checkbox
    - **Night Shift** checkbox
    - **Cancel** button
    - **Create Work Shift** button

## 4. List & Table Section
- The top of the table must display the table name, total row count, and search section.
- The table search must hit the correct API endpoints and utilities.
- The table must display the following columns:
  - `#`
  - `Shift Name`
  - `Company`
  - `Location`
  - `Department`
  - `Shift Time`
  - `Break`
  - `Grace Period`
  - `Created`
  - `Actions`
- Clicking on a table row/column must redirect to the **Work Shift Details** page.
- Clicking the **Actions** button on a row must display the following options:
  - **View**
  - **Record Audit History**
  - **Delete**
- Clicking **Record Audit History** must open the history modal and call the correct API endpoint:
  `GET http://localhost:8000/api/service_attendance/workshifts/31/history/` (using the selected record's ID).
- All other action buttons must hit their respective APIs and utilities accurately.

## 5. Details Page
- The top of the page must display the title **Work Shift Details**.
- The **Back** button must navigate back to the previous active page.
- The **Actions** menu must provide **Edit**, **Record Audit History**, and **Delete**, each calling the correct API endpoint or utility.
- **Work Shift Specifications Section:**
  - Must display all of the following specification items:
    - **Shift Name** (e.g., `Motijheel Children's Park`)
    - **Time Window** (e.g., `08:00 AM - 09:00 PM`)
    - **Company** (e.g., `Tanvir Constructions Limited`)
    - **Location** (e.g., `Motijheel Children's Park`)
    - **Department** (e.g., `Project Accounts`)
    - **Break Duration** (e.g., `60 minutes`)
    - **Grace Period** (e.g., `15 minutes`)
    - **Flexible Hours** (e.g., `Yes`)
    - **Night Shift** (e.g., `No`)
    - **Repeat Late Schedule** (e.g., `0 times`)
    - **24 Hour Shift** (e.g., `No`)
- **Assigned Employees Section:**
  - Displayed below the specifications section with the table title **Assigned Employees**, total record count, and a search bar at the top of the table.
  - Must display the following columns:
    - `#`
    - `Employee ID`
    - `Full Name`
    - `Department`
    - `Designation`
  - Must have properly working pagination.
