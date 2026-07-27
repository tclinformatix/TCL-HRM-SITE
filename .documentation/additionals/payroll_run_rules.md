# Payroll Run Validation and Calculation Rules

This document outlines the validation equations, dynamic calculation rules, and constraints that govern updating payroll runs in the HRM system. 

---

## 1. Attendance Balance Equation (Total Days Rule)
The system enforces strict day alignment to ensure that the number of days in the month is fully accounted for.

*   **Rule**: The total days in the month must exactly match the sum of all attendance and holiday/leave types.
*   **Formula**:
    $$\text{Total Days in Month} = \text{Total Working Days} + \text{Days Absent} + \text{Total Leave} + \text{Total Holidays}$$
*   **Definitions**:
    *   **Total Days in Month**: Calendar days for the payroll month (e.g., 31 for August).
    *   **Total Working Days**: Dynamically calculated as:
        $$\text{Total Working Days} = \text{Days Present} + \text{Days Half Day} + \text{Days Late}$$
    *   **Total Leave**: The sum of all leave category sub-types (e.g., Annual Leave, Casual Leave, Sick Leave).
    *   **Total Holidays**: The sum of Weekly Holidays and Special Holidays.
*   **Validation Error**: If the equation is unbalanced, fields like **Total Days**, **Absent**, **Holiday**, and **Total Leave** will show the validation warning: 
    `"Exceeds total days in month"` (highlighted with a red background/border).

---

## 2. Gross Salary and Allowances
Gross salary represents the total earnings before any deductions are applied.

*   **Gross Salary Formula**:
    $$\text{Gross Salary} = \text{Base Salary} + \text{Total Allowances}$$
*   **Total Allowances Formula**: Sum of all subcategories in the allowance grid:
    $$\text{Total Allowances} = \text{Allowances} + \text{Overtime} + \text{Bonuses} + \text{Remaining Tax Policy Amount}$$

---

## 3. Deductions and Penalties
Total deductions are subtracted from Gross Salary to compute Net Salary.

*   **Total Deductions Formula**:
    $$\text{Total Deductions} = \text{Regular Deductions} + \text{Tax Deductions} + \text{Loan Deductions} + \text{Advance Deductions} + \text{Attendance Deductions} + \text{Outstanding Deductions}$$

### A. Absent Deductions (Calculated Dynamically)
When a user updates **Days Absent**, the system dynamically computes the deduction amount:
1.  **Salary Per Day**:
    *   If **Use Fixed 30 Days** is enabled in Company Payroll Settings:
        $$\text{Daily Salary} = \text{Base Salary} / 30$$
    *   If disabled:
        $$\text{Daily Salary} = \text{Base Salary} / \text{Total Days in Month}$$
2.  **Absent Deduction**:
    $$\text{Absent Deduction} = \text{Daily Salary} \times \text{Days Absent} \quad (\text{Rounded to the nearest integer})$$

### B. Late Penalty Deductions (Calculated Dynamically)
If late penalties are enabled in Company Payroll Settings:
*   **Penalty Days**: 
    $$\text{Penalty Days} = \lfloor \text{Days Late} / \text{Late Days Threshold} \rfloor$$
*   **Late Deduction**:
    $$\text{Late Deduction} = \text{Daily Salary} \times \text{Late Days Amount} \times \left(\frac{\text{Late Penalty Percentage}}{100}\right) \times \text{Penalty Days}$$

---

## 4. Net Salary
Net salary is the final amount disbursed to the employee.

*   **Net Salary Formula**:
    $$\text{Net Salary} = \text{Gross Salary} - \text{Total Deductions}$$
*   **Rounding**: Both Gross Salary and Net Salary are rounded to **2 decimal places**.

---

## 5. Editing Restrictions & Permissions
*   **State Constraints**: Values cannot be edited if the payroll run has already been **Approved** or **Paid** (`isPaid` or `isApproved` is true).
*   **Access Constraints**: The user must have the write/update action permission (`uiPermissions.canUpdate`).

---

## 6. Navigation & Data Integrity Guards
To prevent accidental data loss and maintain consistency:

*   **Unsaved Changes Navigation Guard**: If the user tries to navigate away from the current payroll run (e.g., clicking the "Back" button) while there are unsaved changes in the table (`hasExcelChanges === true`), a warning banner is shown:
    `"You have unsaved changes. Are you sure you want to go back? All changes will be lost."`
    *   **Stay**: Closes the alert and remains on the current editing page.
    *   **Leave**: Discards all unsaved edits and returns the user to the list page.
*   **Export Restrictions**: Exporting data is restricted while edits are pending. The system will alert: 
    `"You have unsaved changes. Please save them before exporting."`

