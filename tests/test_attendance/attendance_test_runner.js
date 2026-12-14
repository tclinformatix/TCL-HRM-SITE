/**
 * Attendance Test Runner & 2-Document Report Generator
 *
 * Executes the Attendance Playwright test suite and automatically updates:
 *   1. tests/document/report_timewise_summary.md
 *      — Single-timestamp historical batch log (Module & Sub-Module pass/fail/skip/rate,
 *        Old vs. New efficiency delta, and Failed Test Cases with Test ID, Module & Sub-Module).
 *   2. tests/test_attendance/<sub_module>/BUG-Report-Attendence - <SubModule>.md
 *      — Latest test result view for each executed sub-module with its own exact totals & bugs.
 *
 * Usage:
 *   node attendance_test_runner.js
 *   node attendance_test_runner.js --url=http://localhost:3001
 *   node attendance_test_runner.js --feature=01_workshifts
 *   node attendance_test_runner.js --url=http://localhost:3001 --note="After header fix"
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  recordBatchFromPlaywrightJson,
  formatLocalTimestamp,
} = require('../helpers/timewise_report_generator');

// File paths
const JSON_RESULTS_PATH = path.join(__dirname, 'playwright-results.json');

// Remove stale JSON results from previous runs
if (fs.existsSync(JSON_RESULTS_PATH)) {
  try {
    fs.unlinkSync(JSON_RESULTS_PATH);
  } catch (e) {}
}

// Parse CLI args
const args = process.argv.slice(2);
let targetUrl = process.env.BASE_URL || 'http://localhost:3000';
let featureFilter = '';
let batchNote = process.env.TIMEWISE_NOTE || '';
let workersArg = '';

args.forEach((arg) => {
  if (arg.startsWith('--url=')) targetUrl = arg.slice('--url='.length);
  if (arg.startsWith('--feature=')) featureFilter = arg.slice('--feature='.length);
  if (arg.startsWith('--note=')) batchNote = arg.slice('--note='.length);
  if (arg.startsWith('--workers=')) workersArg = arg.slice('--workers='.length);
});

console.log('====================================================');
console.log('🚀 Running Attendance Frontend Automation Suite');
console.log(`🌐 Target System: ${targetUrl}`);
console.log(`📂 Feature Scope: ${featureFilter || 'All 9 Attendance Features (01-09)'}`);
console.log('====================================================\n');

const UNIFIED_ALL_SPECS = [
  'tests/test_attendance/01_workshifts/workshifts_all.spec.js',
  'tests/test_attendance/02_manual_attendance/manual_attendance_all.spec.js',
  'tests/test_attendance/03_attendance_settings/attendance_settings_all.spec.js',
  'tests/test_attendance/04_company_holiday/company_holiday_all.spec.js',
  'tests/test_attendance/05_employee_regularization/employee_regularization_all.spec.js',
  'tests/test_attendance/06_record_attendance/record_attendance_all.spec.js',
  'tests/test_attendance/07_overtime/overtime_all.spec.js',
  'tests/test_attendance/08_my_regularization_request/my_regularization_request_all.spec.js',
  'tests/test_attendance/09_attendance_reports/attendance_reports_all.spec.js',
];

let testTargets = UNIFIED_ALL_SPECS;
if (featureFilter) {
  const normalizedFilter = featureFilter.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (normalizedFilter.endsWith('.spec.js')) {
    testTargets = [`tests/test_attendance/${normalizedFilter}`];
  } else {
    const matchedUnified = UNIFIED_ALL_SPECS.filter((s) => s.includes(`/${normalizedFilter}/`));
    testTargets = matchedUnified.length > 0 ? matchedUnified : [`tests/test_attendance/${normalizedFilter}`];
  }
}

const startTime = new Date();
const batchTimestamp = formatLocalTimestamp(startTime);
const runId = `RUN-${Date.now().toString().slice(-6)}`;

// Run Playwright CLI directly via Node with live terminal streaming (stdio: inherit)
const playwrightCli = path.resolve(__dirname, '../../node_modules/@playwright/test/cli.js');
const env = {
  ...process.env,
  BASE_URL: targetUrl,
  PLAYWRIGHT_JSON_OUTPUT_NAME: JSON_RESULTS_PATH,
  SKIP_TIMEWISE_REPORTER: '1',
};

const playwrightArgs = [
  playwrightCli,
  'test',
  ...testTargets,
  '--project=Desktop-1920x1080',
  '--no-deps',
  ...(workersArg ? [`--workers=${workersArg}`] : []),
  '--reporter=./tests/test_attendance/helpers/clean_list_reporter.js,json',
];

const result = spawnSync(
  process.execPath,
  playwrightArgs,
  {
    cwd: path.resolve(__dirname, '../..'),
    env,
    stdio: 'inherit',
  }
);

let total = 0;
let passed = 0;
let failed = 0;
let skipped = 0;
let failures = [];
let allExecutedTests = [];
let parsedJsonOutput = null;

try {
  if (fs.existsSync(JSON_RESULTS_PATH)) {
    const rawJson = fs.readFileSync(JSON_RESULTS_PATH, 'utf-8');
    const jsonOutput = JSON.parse(rawJson || '{}');
    parsedJsonOutput = jsonOutput;
    if (jsonOutput.suites) {
      function traverse(suite, inheritedFile = '') {
        const currentFile = suite.file || inheritedFile || '';
        if (suite.specs) {
          suite.specs.forEach((spec) => {
            const specFileFull = (spec.file || currentFile || '').replace(/\\/g, '/');
            const specFileName = path.basename(specFileFull || 'unknown.spec.js');
            spec.tests.forEach((t) => {
              total++;
              const status = t.status || (t.results && t.results[0] ? t.results[0].status : 'unknown');
              const isPassed = status === 'expected' || status === 'passed' || status === 'flaky';
              const isSkipped = status === 'skipped';
              const outcome = isPassed ? 'passed' : isSkipped ? 'skipped' : 'failed';
              const idMatch = (spec.title || '').match(/^(TC-[A-Z0-9-]+)/i);
              const testId = idMatch ? idMatch[1] : `TEST-${total}`;

              allExecutedTests.push({
                globalSerial: total,
                testId,
                title: spec.title,
                file: specFileName,
                fullFile: specFileFull,
                outcome,
              });

              if (isPassed) {
                passed++;
              } else if (isSkipped) {
                skipped++;
              } else {
                failed++;
                const firstResult = t.results && t.results[0] ? t.results[0] : null;
                const rawErrorMessages = [];
                if (firstResult && firstResult.error && firstResult.error.message) {
                  rawErrorMessages.push(firstResult.error.message);
                }
                if (firstResult && Array.isArray(firstResult.errors)) {
                  firstResult.errors.forEach((errObj) => {
                    if (errObj && errObj.message) rawErrorMessages.push(errObj.message);
                  });
                }
                const fullError = (rawErrorMessages.join('\n') || 'Assertion failed').replace(/\u001b\[.*?m/g, '');
                failures.push({
                  testSerial: total,
                  testId,
                  title: spec.title,
                  file: specFileName,
                  fullFile: specFileFull,
                  error: fullError.split('\n')[0],
                  fullError,
                });
              }
            });
          });
        }
        if (suite.suites) {
          suite.suites.forEach((child) => traverse(child, currentFile));
        }
      }
      jsonOutput.suites.forEach((s) => traverse(s, s.file || ''));
    }
  } else if (result.status !== 0) {
    failed = 1;
    total = 1;
    failures.push({ testSerial: 1, testId: 'GLOBAL', title: 'Suite Execution', file: 'global', fullFile: 'global', error: 'Process exited abnormally before writing results', fullError: 'Process exited abnormally before writing results' });
  }
} catch (e) {
  if (result.status !== 0) {
    failed = 1;
    total = 1;
    failures.push({ testSerial: 1, testId: 'GLOBAL', title: 'Suite Execution', file: 'global', fullFile: 'global', error: e.message || 'Execution failed', fullError: e.message || 'Execution failed' });
  }
}

const passRate = total > 0 ? `${((passed / total) * 100).toFixed(1)}%` : '0.0%';
const statusBadge = failed === 0 && total > 0 ? '[PASSED]' : (failed > 0 ? '[FAILED]' : '[INCOMPLETE]');

console.log('----------------------------------------------------');
console.log(`📊 EXECUTION SUMMARY (${batchTimestamp})`);
console.log(`Total Tests : ${total}`);
console.log(`Passed      : ${passed}`);
console.log(`Failed      : ${failed}`);
console.log(`Skipped     : ${skipped}`);
console.log(`Pass Rate   : ${passRate}`);
console.log(`Status      : ${statusBadge}`);
if (failures.length > 0) {
  console.log('Failed Tests:');
  failures.forEach((f) => {
    const cleanDesc = (f.title || '').replace(/^TC-[A-Z0-9-]+:\s*/i, '');
    console.log(`  ❌ Test #${f.testSerial}  [${f.testId}] — ${cleanDesc}`);
  });
}
console.log('----------------------------------------------------\n');

// Document #1: Record Single-Timestamp Time-Wise Batch Summary in tests/document/report_timewise_summary.md
let recordedBatchId = '';
try {
  if (parsedJsonOutput && total > 0) {
    const { batch, summaryMdPath } = recordBatchFromPlaywrightJson({
      jsonOutput: parsedJsonOutput,
      targetUrl,
      scope: featureFilter || 'Attendance (All 9 Sub-Modules: 01 to 09)',
      note: batchNote,
      runId,
      batchTimestamp,
      durationMs: Date.now() - startTime.getTime(),
    });
    recordedBatchId = batch.batchId;
    console.log(
      `📈 [Doc 1/2] Time-Wise Batch Summary updated (${batch.batchId} @ ${batch.timestamp} | ${batch.summary.passRate.toFixed(1)}%):\n${summaryMdPath}\n`
    );
  }
} catch (twErr) {
  console.warn(`⚠️ Failed to update report_timewise_summary.md: ${twErr.message}`);
}

// Plain-English Expected Results for every Work Shifts & Manual Attendance test
const PLAIN_EXPECTED_BY_TEST_ID = {
  // Work Shifts (Baseline + V1 + V3)
  'TC-WS-001': 'When opening Work Shifts, the table should display the correct columns and shift records.',
  'TC-WS-002': 'When clicking Create, the Work Shift form should open and clearly mark required fields with a red asterisk (*).',
  'TC-WS-003': 'When submitting an empty Work Shift form, saving should be blocked and validation feedback should appear.',
  'TC-WS-004': 'When entering negative numbers for break or grace minutes, the form should block invalid values.',
  'TC-WS-005': 'When filling all required fields and clicking Save, the new Work Shift should be submitted and the popup should close.',
  'TC-WS-006': 'When opening Edit on an existing Work Shift, the form should open pre-filled with that shift\'s saved details.',
  'TC-WS-007': 'When clicking Delete on a Work Shift, a confirmation popup should appear before deleting.',
  'TC-WS-008': 'When using the Work Shifts page, no unexpected browser or runtime errors should occur.',
  'TC-WS-V1-001': 'When opening the Work Shifts page, the main "Work Shifts" heading should be visible at the top and the Filters section should start minimized (closed) with an option to expand it.',
  'TC-WS-V1-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed, and searching inside the dropdown should filter companies.',
  'TC-WS-V1-003': 'When opening the Location filter, company locations should load and both Search and Load More pagination should work.',
  'TC-WS-V1-004': 'When selecting a Department filter, the Work Shifts table should reload with filtered results for that department.',
  'TC-WS-V1-005': 'The Reset button should be inactive when no extra filter is chosen and become active once a filter is selected.',
  'TC-WS-V1-006': 'When clicking Feature Audit History, the audit history popup should open and load the change log.',
  'TC-WS-V1-007': 'When clicking Create, the popup should display all 11 fields, Cancel should close it, and Submit should save the new Work Shift.',
  'TC-WS-V1-008': 'The Work Shifts list should show the table title, total count, working search box, and all 10 required columns.',
  'TC-WS-V1-009': 'When clicking a Work Shift row in the table, the page should open the Work Shift Details page and load its specifications.',
  'TC-WS-V1-010': 'When opening a row\'s Actions menu, View, Record Audit History, and Delete should appear and trigger their respective actions.',
  'TC-WS-V1-011': 'On the Work Shift Details page, the title and all 11 shift specifications should be visible, and Back should return to the list.',
  'TC-WS-V1-012': 'On the Work Shift Details page, the Actions menu should open Edit, Record Audit History, and Delete properly.',
  'TC-WS-V1-013': 'On the Work Shift Details page, the Assigned Employees table should show its title, total count, 5 columns, search, and pagination.',
  'TC-WS-V1-014': 'When clicking Page 2 in the Work Shifts table, page 2 records should load with no browser errors.',
  'TC-WS-V3-001': 'When no Work Shifts exist, the page should display a clean empty-state message without crashing.',
  'TC-WS-V3-002': 'When the server returns an error on loading or creating a Work Shift, the page should stay stable and show a clear error message.',
  'TC-WS-V3-003': 'When an unauthenticated user opens the Work Shifts page, they should be redirected to the Sign-In page.',
  'TC-WS-V3-004': 'When a read-only user opens Work Shifts, they should see the list but should not see the Create button.',
  'TC-WS-V3-005': 'On mobile and tablet screens, the Work Shifts page should fit cleanly with no horizontal cutoff or overflow.',
  'TC-WS-V3-006': 'On the Work Shifts list page, the table header should display the exact title "Workshifts List" with 1 visible table.',
  'TC-WS-V3-007': 'On the Work Shift details page, both section cards ("Work Shift Specifications" and "Assigned Employees") should show their exact titles with 1 employees table.',
  'TC-WS-V3-008': 'On all mobile and tablet screens (360px to 1024px), the Work Shifts page should fit cleanly with no horizontal overflow.',
  'TC-WS-V3-009': 'On 12", 13", 14", 15", and 16" laptop screens, the Work Shifts page should fit cleanly with no horizontal overflow.',
  'TC-WS-V3-010': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, the Work Shifts page should fit cleanly with no horizontal overflow.',
  'TC-WS-V3-011': 'When an authenticated user without view permission opens Work Shifts, an Access Denied message should appear and zero workshift rows should be shown.',
  'TC-WS-V3-012': 'Changing Rows per page to 50 should pass page_size=50, clicking a collapsed Location filter chip (x) should clear it, and switching Company should cascade-clear active Location filters.',
  'TC-WS-V3-013': 'The Create Work Shift popup should show expected input placeholders and close cleanly via Escape key or the top-right close (x) button without submitting.',
  'TC-WS-V3-014': 'While Work Shifts list or details data is loading from the server, a loading indicator should appear and clear once loaded.',
  'TC-WS-V3-015': 'Checking Night Shift in Create Work Shift should submit is_night_shift as true and flexible_hours as false via POST.',
  'TC-WS-V3-016': 'When updating or deleting a Work Shift fails with a server error, the details page should stay stable without crashing.',
  'TC-WS-V3-017': 'Create Work Shift should block double-submit on slow POST, preserve typed input on HTTP 400, block whitespace-only Shift Name, and show feedback.',
  'TC-WS-V3-018': 'Opening Edit then Create New should clear stale fields, filtering should reset Page 2 to Page 1, Hard Reload should preserve URL filters, and Browser Back should return from Details.',

  // Manual Attendance (Complete + V3)
  'TC-MA-001': 'When opening the Manual Attendance page, the main "Manual Attendance" heading, filter section, and employee attendance table should be clearly visible.',
  'TC-MA-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed, and searching inside the dropdown should work.',
  'TC-MA-003': 'When opening the Location filter, company locations should load and both Load More and Search inside the dropdown should work.',
  'TC-MA-004': 'When selecting a Department or Status filter, the employee attendance table should reload with filtered results.',
  'TC-MA-005': 'When clicking Reset after choosing a filter, the chosen filter should clear while keeping the mandatory Date and employee list visible.',
  'TC-MA-006': 'When clicking Feature Audit History, the audit history popup should open and load the change log.',
  'TC-MA-007': 'When clicking Bulk Actions, the Bulk Update, Bulk Upload, and Upload History popups should each open and close cleanly.',
  'TC-MA-008': 'In the Bulk Update popup, required fields should be marked, empty submission should be blocked, and selecting an employee with remarks should save properly.',
  'TC-MA-009': 'In the Bulk Update popup, choosing "On Leave" as Status should hide check-in/out time fields and show the required Leave Type dropdown.',
  'TC-MA-010': 'The Manual Attendance table should display the total record count, all 10 columns, and filter visible rows when typing in Search.',
  'TC-MA-011': 'When clicking on an existing employee\'s name in the table, the inline edit fields (including the required Remarks box) should open and allow saving changes.',
  'TC-MA-012': 'When clicking on a new or absent employee\'s name in the table, the inline edit fields (including Remarks) should open so attendance can be created and saved.',
  'TC-MA-013': 'When opening a row\'s Actions menu and clicking Record Audit History, the employee\'s attendance history popup should open and load records.',
  'TC-MA-014': 'When clicking Page 2 in the Manual Attendance table, page 2 employees should load cleanly with no browser errors.',
  'TC-MA-V3-001': 'When no employees match the selected filters, the table should show a clean empty-state message without crashing.',
  'TC-MA-V3-002': 'When the server returns an error while loading the list or saving an inline edit, the page should stay stable and show a clear error message to the user.',
  'TC-MA-V3-003': 'When an unauthenticated user opens Manual Attendance, they should be redirected to the Sign-In page.',
  'TC-MA-V3-004': 'When a read-only user opens Manual Attendance, they should see the attendance table but should not be able to edit rows or run Bulk Update.',
  'TC-MA-V3-005': 'On mobile and tablet screens, the Manual Attendance page should fit cleanly with no horizontal cutoff or overflow.',
  'TC-MA-V3-006': 'When first opening the Manual Attendance page, the Filters section should start minimized (closed) and open only when the user clicks it.',
  'TC-MA-V3-007': 'On the Manual Attendance page, the table header should display the exact title "Manual Attendance List" with 1 visible table.',
  'TC-MA-V3-008': 'On all mobile and tablet screens (360px to 1024px), the Manual Attendance page should fit cleanly with no horizontal overflow.',
  'TC-MA-V3-009': 'On 12", 13", 14", 15", and 16" laptop screens, the Manual Attendance page should fit cleanly with no horizontal overflow.',
  'TC-MA-V3-010': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, the Manual Attendance page should fit cleanly with no horizontal overflow.',
  'TC-MA-V3-011': 'When an authenticated user without view permission opens Manual Attendance, an Access Denied message should appear and zero employee rows should be shown.',
  'TC-MA-V3-012': 'Changing Rows per page to 50 should pass page_size=50, clicking a collapsed Department filter chip (x) should clear it, and switching Company should cascade-clear active Department filters.',
  'TC-MA-V3-013': 'The Bulk Update popup should display expected fields/placeholders and close cleanly via Escape key or the top-right close (x) button without submitting.',
  'TC-MA-V3-014': 'While employee attendance records are loading from the server, a loading indicator should appear and clear once loaded.',
  'TC-MA-V3-015': 'For a locked attendance record, Edit Attendance should be hidden from Row Actions and clicking the row should not open inline editing.',
  'TC-MA-V3-016': 'Changing the Date filter should reload employees for that date, and a 400 error on Bulk Update should keep the popup open without crashing.',
  'TC-MA-V3-017': 'In Bulk Upload, selecting CSV and uploading a file should hit POST /bulk/upload/csv/, and opening Upload History should fetch and display past upload jobs via GET /bulk/history/.',
  'TC-MA-V3-018': 'When Bulk Update returns partial failures, the "Bulk Submission Summary" modal should open showing counts and failed employee errors and close cleanly.',
  'TC-MA-V3-019': 'A mid-session HTTP 401 should redirect cleanly, an aborted network request should stay crash-free, and rapid search input should avoid stale results.',

  // Attendance Settings (Complete + V3)
  'TC-AS-001': 'When opening Attendance Settings, the main "Attendance Settings" heading should appear, the Filters section should start minimized (closed) with an expand option, and initial company settings and locations should load.',
  'TC-AS-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed with search support, and switching companies should load that company\'s settings and locations.',
  'TC-AS-003': 'The Attendance Settings dashboard should display all 4 cards (General & Shifts, Tracking & Access, Rules & Control, Punch Window) with accurate formatted values and Enabled/Disabled badges.',
  'TC-AS-004': 'When a company has no attendance settings configured yet, the page should show the "Pending Configuration" badge and the "Initialize Attendance Settings" card with a "Configure Attendance Settings" button.',
  'TC-AS-005': 'When clicking "Configure Attendance Settings", the Create popup should show all 4 tabs, Cancel should close it, and submitting valid settings should save them properly.',
  'TC-AS-006': 'When clicking "Edit Settings", the Edit popup should open pre-filled with existing company settings across all 4 tabs and save changes when clicking "Update Settings".',
  'TC-AS-007': 'Inside the settings popup, turning "Auto Lock Enabled" off should hide "Lock Day of Month", and toggling "Any time" in Punch Window should hide/show the minutes input.',
  'TC-AS-008': 'When clicking "Reset Settings", a confirmation popup should appear, Cancel should keep existing settings, and Delete should reset settings back to the unconfigured empty state.',
  'TC-AS-009': 'When clicking "Feature Audit History", the audit history popup should open and load the change log.',
  'TC-AS-010': 'When clicking "Record Audit History", the record history popup should open and load the settings history.',
  'TC-AS-011': 'The "Punch Window by Location" table should show all 6 columns, "Company default" vs "Location override" badges, and the matching Override or Edit/Remove buttons.',
  'TC-AS-012': 'When clicking "Override" on a company-default location, the Punch Window popup should open and save the new location override.',
  'TC-AS-013': 'When clicking "Edit" on an overridden location, the Punch Window popup should open pre-filled with that location\'s override and save updates.',
  'TC-AS-014': 'When clicking "Remove" on an overridden location, a "Confirm Remove" popup should appear, Cancel should abort, and Remove should delete the override.',
  'TC-AS-015': 'Numeric fields in Attendance Settings should enforce valid ranges (1-24 work hours, 1-31 lock day, 0-1440 punch minutes) and reject out-of-range values.',
  'TC-AS-016': 'Using the Attendance Settings dashboard, filters, and popups should produce zero browser or runtime errors.',
  'TC-AS-V3-001': 'When a company has no locations, the "Punch Window by Location" card should display "No locations for this company." cleanly without crashing.',
  'TC-AS-V3-002': 'When Auto Lock is disabled, "Lock Day of Month" should be hidden on the dashboard, and 0 or empty punch limits should display as "From shift start", "Until shift end", or "Any time".',
  'TC-AS-V3-003': 'When the server returns an error while loading or updating Attendance Settings, the page should stay stable and show a clear error message.',
  'TC-AS-V3-004': 'When an unauthenticated user opens Attendance Settings, they should be redirected to the Sign-In page.',
  'TC-AS-V3-005': 'When a read-only user opens Attendance Settings, they should see the configuration cards and location table, while Edit, Reset, Override, and Remove buttons are hidden.',
  'TC-AS-V3-006': 'On mobile and tablet screens, the Attendance Settings page should fit cleanly with no horizontal cutoff or overflow.',
  'TC-AS-V3-007': 'On all mobile and tablet screens (360px to 1024px), the Attendance Settings page should fit cleanly with no horizontal overflow.',
  'TC-AS-V3-008': 'On 12", 13", 14", 15", and 16" laptop screens, the Attendance Settings page should fit cleanly with no horizontal overflow.',
  'TC-AS-V3-009': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, the Attendance Settings page should fit cleanly with no horizontal overflow.',
  'TC-AS-V3-010': 'On Attendance Settings, all 5 exact section titles (General & Shifts, Tracking & Access, Rules & Control, Punch Window, and Punch Window by Location) should appear with exactly 1 visible table.',
  'TC-AS-V3-011': 'When an authenticated user without view permission opens Attendance Settings, an Access Denied message should appear and zero settings cards or locations should be shown.',
  'TC-AS-V3-012': 'Pressing Escape or clicking the top-right close (x) button on Edit Settings or Location Override popups should close them cleanly without submitting.',
  'TC-AS-V3-013': 'While Attendance Settings are loading from the server, a loading indicator should appear and clear once cards render.',
  'TC-AS-V3-014': 'When saving a Location Override or resetting Attendance Settings fails with a server error, the page should stay stable without crashing.',
  'TC-AS-V3-015': 'Edit Settings should block double-submit, preserve edited values on HTTP 400, discard dirty fields after Cancel and Reopen, and preserve selected Company across Hard Reload.',

  // Company Holiday (Complete + V3)
  'TC-CH-001': 'When opening Holiday Management, the main "Holiday Management" heading and exactly 2 tabs ("Company Holiday" active, "Employee Specific Holiday" inactive) should appear, Filters should start minimized (closed), and initial holiday data should load.',
  'TC-CH-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed with search support, and switching companies should reload that company\'s holidays.',
  'TC-CH-003': 'When opening the Location filter, company locations should load with Load More and Search support, and selecting a location should filter the holiday table.',
  'TC-CH-004': 'The Reset button should be disabled when no location filter is chosen, become active once a location is picked, and clear the location filter back to the full holiday list.',
  'TC-CH-005': 'When clicking Feature Audit History, the audit history popup should open, hit the model-history API, and display the Company Holiday change log.',
  'TC-CH-006': 'When clicking Add Holiday, the popup should show all required fields marked with (*), pre-filled Company, default "All Locations", Cancel should close it, and submitting an empty form should be blocked with required-field errors.',
  'TC-CH-007': 'In the Add Holiday popup, selecting a specific Location from the modal dropdown should work, choosing an End Date earlier than Start Date should be blocked with an error, and submitting a valid Yearly holiday should save properly with the selected Location.',
  'TC-CH-008': 'In the Add Holiday popup, checking Weekly should hide date pickers, show required Non-working Days pills, uncheck other recurrence types, block empty weekday submit, and save selected weekdays.',
  'TC-CH-009': 'The Company Holiday table should show the total record count, all 8 columns, holiday type badges (One-time, Weekly, Monthly, Yearly), All Locations fallback, weekday subtitles, formatted dates, truncated descriptions, and working search.',
  'TC-CH-010': 'When clicking a holiday row in the table, the "Holiday Details" popup should open and display the full holiday specifications including Date Range and Description.',
  'TC-CH-011': 'When opening a row\'s Actions menu, View, Edit, Record Audit History, and Delete should appear, and clicking View should open the "Holiday Details" popup.',
  'TC-CH-012': 'When clicking Edit in a row\'s Actions menu, the "Edit Company Holiday" popup should open pre-filled, Cancel should close safely, clearing Holiday Name should be blocked, and updating Location, Name, and Description should save via PATCH.',
  'TC-CH-013': 'When clicking Record Audit History in a row\'s Actions menu, the record history popup should open and display the holiday\'s audit entry details (actor, summary, and change count).',
  'TC-CH-014': 'When clicking Delete in a row\'s Actions menu, a confirmation popup should appear, Cancel should abort safely, and Confirm should delete the holiday.',
  'TC-CH-015': 'Clicking Page 2 should load page 2 holidays, and changing the Rows-per-page selector to 50 should reload the table with page_size=50.',
  'TC-CH-016': 'Removing a Location filter chip (x) when Filters is collapsed should clear the filter, and switching Company should automatically cascade-clear any active Location filter.',
  'TC-CH-017': 'In the Add Holiday popup, both One-time (Default) and Monthly recurring holidays should submit with exact recurrence flags.',
  'TC-CH-V3-001': 'When no company holidays exist, the page should display a clean empty-state message without crashing.',
  'TC-CH-V3-002': 'When the server returns an error while loading holidays or creating a holiday, the page should stay stable and show a clear error message.',
  'TC-CH-V3-003': 'When an unauthenticated user opens Holiday Management, they should be redirected to the Sign-In page.',
  'TC-CH-V3-004': 'When a read-only user opens Company Holiday, they should see the holiday list while the unauthorized Employee Specific Holiday tab, Add Holiday button, and row Edit/Delete actions remain hidden.',
  'TC-CH-V3-005': 'Viewing a Weekly holiday should display its Non-Working Days, and editing it should pre-select those weekday pills and save updated weekdays.',
  'TC-CH-V3-006': 'On the Company Holiday tab, the table header should display the exact title "Company Holidays List" with 1 visible data table.',
  'TC-CH-V3-007': 'On all mobile and tablet screens (360px to 1024px), the Company Holiday page should fit cleanly with no horizontal overflow.',
  'TC-CH-V3-008': 'On 12", 13", 14", 15", and 16" laptop screens, the Company Holiday page should fit cleanly with no horizontal overflow.',
  'TC-CH-V3-009': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, the Company Holiday page should fit cleanly with no horizontal overflow.',
  'TC-CH-V3-010': 'Clicking between the "Company Holiday" and "Employee Specific Holiday" hub tabs should switch active tabs, update URL params, and preserve the selected company context.',
  'TC-CH-V3-011': 'In the Add Holiday popup, Holiday Name should enforce a 150-character maximum limit and Description should enforce a 500-character maximum limit.',
  'TC-CH-V3-012': 'Pressing the Escape key or clicking the top-right close (x) button on Add Holiday and View Details popups should close them cleanly without submitting data.',
  'TC-CH-V3-013': 'While the holiday list or holiday details are loading from the server, a loading indicator should appear and then clear once data finishes loading.',
  'TC-CH-V3-014': 'Inside the Edit Holiday popup, switching between Dated and Weekly holiday types should dynamically toggle Date pickers vs Non-working Days pills, enforce validation, and submit clean PATCH payloads.',
  'TC-CH-V3-015': 'When the server returns an error while updating or deleting a holiday, the page should remain stable without crashing or showing a blank screen.',
  'TC-CH-V3-016': 'When an authenticated user without view permission opens Holiday Management, an Access Denied message should appear and no holiday rows should be displayed.',
  'TC-CH-V3-017': 'Inside the Edit Holiday popup, clearing a saved Location should restore the "All Locations" placeholder and save location as null via PATCH.',
  'TC-CH-V3-018': 'Add/Edit Holiday should block double-submit, clear stale state between Edit and Create, block whitespace-only Name, preserve input on HTTP 400, and reset Page 2 to Page 1 on filter change.',
  'TC-CH-ESH-001': 'Opening the Employee Specific Holiday tab should hit utils and list APIs, render employee rows and weekday badges, and keep Filters minimized by default.',
  'TC-CH-ESH-002': 'On Employee Specific Holiday, Location filtering, Search, and Reset should pass exact query parameters and refresh the table cleanly.',
  'TC-CH-ESH-003': 'In Add Employee Specific Holiday, required Employee (*) and Holiday Days (*) should be validated and valid selections should submit via POST /create-employee-specific-holidays/.',
  'TC-CH-ESH-004': 'On Employee Specific Holiday, Row Actions should cleanly execute View, Edit (PATCH), Record Audit History (GET), and Delete (DELETE).',
  'TC-CH-ESH-005': 'On Employee Specific Holiday, Bulk Update should load employees, allow selecting days, and submit via POST /bulk-update/.',
  'TC-CH-ESH-006': 'On Employee Specific Holiday, Feature Audit History, empty state, and HTTP 500 error resilience should work cleanly without crashing.',
  'TC-CH-ESH-007': 'Employee Specific Holiday should only call whitelisted APIs and block an authenticated view=false user with zero rows exposed.',

  // Employee Regularization (05)
  'TC-ER-001': 'When opening Employee Regularization, the "Employee Regularization Requests" heading should appear, Filters should start minimized (closed) with an expand option, and initial utils and list data should load.',
  'TC-ER-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed with search support, and switching companies should reload that company\'s requests.',
  'TC-ER-003': 'When selecting Requested Status or Status filters, choices from /utils/ should load and filter the table using requested_status and status query parameters.',
  'TC-ER-004': 'When selecting Start Date and End Date filters, valid past dates should be picked and passed as start_date and end_date to the list API.',
  'TC-ER-005': 'The Reset button should activate only when extra filters are applied, removing a collapsed filter chip (x) should clear that filter, and switching Company should cascade-reset active filters.',
  'TC-ER-006': 'When clicking Feature Audit History, the audit history popup should open, fetch model-history data, display entries, and close cleanly.',
  'TC-ER-007': 'The Employee Regularization table should show the record count (25 records), all 8 columns, status badges, On Leave leave type labels, search placeholder, and working server search.',
  'TC-ER-008': 'Clicking Page 2 should load page 2 regularization requests and changing Rows per page to 50 should pass page_size=50.',
  'TC-ER-009': 'Clicking a table row should navigate to the Employee Regularization Details page, load full details, display cards, and Back should return to the list.',
  'TC-ER-010': 'Opening a row\'s Actions menu should show View and Record Audit History (without Delete), and Record Audit History should open and display audit entry details.',
  'TC-ER-011': 'On an approved record\'s Details page (can_edit=false), all 3 cards including Approval & Review Details should appear, Edit should be hidden, and Record Audit History should be accessible.',
  'TC-ER-012': 'In the Review modal, placeholders should match, Escape/x should dismiss without PATCH, and submitting a Present decision should send the exact PATCH update payload.',
  'TC-ER-013': 'In the Review modal, switching Approved Status to On Leave should hide check-in/out time inputs, require Leave Type (*), and submit the leave payload via PATCH.',
  'TC-ER-014': 'In the Signatory Approvals modal, Layer 1 should expand, rejecting without a comment should be blocked, and Reject/Approve should call the signatory endpoints.',
  'TC-ER-015': 'Signatory Override Approve, Override Reject, and Signatory History should call the override endpoints and open cleanly.',
  'TC-ER-V3-001': 'When no employee regularization requests exist, the table should display a clean empty-state message without crashing.',
  'TC-ER-V3-002': 'When the server returns an error on list load or PATCH update, the page should remain stable without a white-screen crash.',
  'TC-ER-V3-003': 'While Employee Regularization list or details data is loading from the server, loading spinners should appear and clear once loaded.',
  'TC-ER-V3-004': 'When an unauthenticated user opens Employee Regularization, they should be redirected to the Sign-In page.',
  'TC-ER-V3-005': 'When an authenticated user without view permission opens Employee Regularization, Access Denied should appear and zero rows should be shown.',
  'TC-ER-V3-006': 'When a read-only user opens Employee Regularization, they should see list and details while Feature Audit History and Edit actions stay hidden.',
  'TC-ER-V3-007': 'On Employee Regularization, the table card header should strictly display "Employee Regularization List" with exactly 1 visible table.',
  'TC-ER-V3-008': 'On Employee Regularization Details, the heading "Employee Regularization Details" and all 3 section cards should appear for an approved record.',
  'TC-ER-V3-009': 'On all mobile and tablet screens (360px to 1024px), Employee Regularization should fit cleanly with zero horizontal overflow.',
  'TC-ER-V3-010': 'On 12", 13", 14", 15", and 16" laptop screens, Employee Regularization should fit cleanly with zero horizontal overflow.',
  'TC-ER-V3-011': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Employee Regularization should fit cleanly with zero horizontal overflow.',
  'TC-ER-V3-012': 'When a regularization record grants HR override edit (can_hr_edit=true), Edit should remain accessible and populated signatory history entries should display cleanly.',
  'TC-ER-V3-013': 'On Employee Regularization, filtering should reset Page 2 to Page 1, Hard Reload should preserve URL filters, Browser Back should return from Details, and network abort should stay crash-free.',

  // Record Attendance (06)
  'TC-RA-001': 'When opening Record Attendance, the "Attendance Records" heading should appear, Filters should start minimized (closed) with an expand option, and initial utils, records, and ingest-health APIs should load.',
  'TC-RA-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed, and switching Company should reload records for company_id=2.',
  'TC-RA-003': 'When selecting Location, Department, or Status filters, choices from /utils/ should load and filter the table via location_id, department_id, and status.',
  'TC-RA-004': 'Changing the Date filter should reload records, Reset and collapsed chip (x) removal should clear extra filters, and switching Company should cascade-clear Location.',
  'TC-RA-005': 'Clicking Show Analytics should call GET /analytics/ and display all 6 KPI cards (Scheduled, Attended, Late, Absent, On Leave, Overtime), and Hide Analytics should collapse them.',
  'TC-RA-006': 'Opening Sync BioTime via More Actions should close cleanly via Esc/x, validate dates, and submit POST /sync-biotime/.',
  'TC-RA-007': 'Opening Lock should abort on Cancel and confirm via PATCH /lock-attendance/, and Unlock should confirm via PATCH /unlock-attendance/ when locked.',
  'TC-RA-008': 'Opening Export Reports should show all 4 Company report cards, download Daily PDF via GET /company-daily-pdf/, and queue Monthly Calendar Excel (202).',
  'TC-RA-009': 'Clicking Audit History via More Actions should open the Feature Audit History popup, hit GET /model-history/, and render change logs.',
  'TC-RA-010': 'The Record Attendance table should show the count (25 records), all 10 columns, status and method badges, search placeholder, and working server search.',
  'TC-RA-011': 'Clicking Page 2 should load page 2 attendance records and changing Rows per page to 50 should pass page_size=50.',
  'TC-RA-012': 'Clicking View in the Punches/Remarks column should open NotesModal, hit GET /701/detail/, display punch logs and remarks, and close via Escape.',
  'TC-RA-013': 'Opening Row Actions -> Employee Reports should display all 4 cards, load Daily Report with PDF export, and load Monthly Report.',
  'TC-RA-014': 'Opening Row Actions -> Record Audit History should open the modal, hit GET /701/history/, and render audit entry details.',
  'TC-RA-015': 'When ingest-health reports a critical status, the "Attendance sync is not running" banner should appear and expand on "Show details".',
  'TC-RA-V3-001': 'When no attendance records match, the table should display "No attendance records found." cleanly without crashing.',
  'TC-RA-V3-002': 'When the server returns HTTP 500 on list load or HTTP 400 on Lock, the page should stay stable without crashing.',
  'TC-RA-V3-003': 'While Record Attendance list or punch detail data is loading, loading spinners should appear and clear once loaded.',
  'TC-RA-V3-004': 'When an unauthenticated user opens Record Attendance, they should be redirected to the Sign-In page.',
  'TC-RA-V3-005': 'When an authenticated user without view permission opens Record Attendance, Access Denied should appear and zero rows should be exposed.',
  'TC-RA-V3-006': 'When a read-only user opens Record Attendance, they should see the table while Sync BioTime, Lock, and Export Reports are hidden.',
  'TC-RA-V3-007': 'On Record Attendance, the table card header should strictly display "Attendance Records" with exactly 1 visible table.',
  'TC-RA-V3-008': 'On all mobile and tablet screens (360px to 1024px), Record Attendance should fit cleanly with zero horizontal overflow.',
  'TC-RA-V3-009': 'On 12", 13", 14", 15", and 16" laptop screens, Record Attendance should fit cleanly with zero horizontal overflow.',
  'TC-RA-V3-010': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Record Attendance should fit cleanly with zero horizontal overflow.',
  'TC-RA-V3-011': 'On Record Attendance, the Company Custom Range export modal and Employee Weekly Report tab should open and call their exact APIs cleanly.',
  'TC-RA-V3-012': 'Secondary export formats (Company Daily Excel, Monthly Summarized PDF, Custom Range PDF, and Employee Monthly PDF) should trigger their exact backend endpoints.',
  'TC-RA-V3-013': 'On Record Attendance, filtering should reset Page 2 to Page 1, rapid search should remain stable, and Hard Reload should preserve URL filters.',

  // Overtime Management (07)
  'TC-OT-001': 'When opening Overtime Management, the heading and exact 2 tabs ("Overtime Type" active, "Overtime Record" inactive) should appear, Filters should start minimized, and initial APIs should load.',
  'TC-OT-002': 'On Overtime Type, switching Company (*) should reload for company_id=2 and Feature Audit History should open and hit GET /overtime-type/model-history/.',
  'TC-OT-003': 'In Add Overtime Type, fields and placeholders should match, Esc/x should dismiss, empty and rate_multiplier > 10 validation should block submit, and valid save should hit POST /overtime-type/create/.',
  'TC-OT-004': 'The Overtime Type table should show 25 records, all 8 columns, calculation badges, multiplier values, Active/Inactive badges, and working search.',
  'TC-OT-005': 'Clicking an Overtime Type row should open the "Overtime Type Details" modal and Row Actions should show View, Edit, Record Audit History, and Delete.',
  'TC-OT-006': 'Overtime Type Row Actions -> Edit should submit PATCH /11/update/ and Record Audit History should open and hit GET /11/history/.',
  'TC-OT-007': 'Overtime Type Delete should abort on Cancel and confirm via DELETE /11/delete/, and Page 2 and Rows per page 50 should pass exact pagination params.',
  'TC-OT-008': 'Clicking between "Overtime Type" and "Overtime Record" hub tabs should update ?tab=, swap active states, and load each tab\'s table.',
  'TC-OT-009': 'On Overtime Record, Filters should start minimized, Status filtering and collapsed chip (x) clearing should work, and Feature Audit History should hit GET /overtime-record/model-history/.',
  'TC-OT-010': 'The Overtime Record table should show 25 records, all 9 columns, currency formatting, status badges, working search, and Page 2 pagination.',
  'TC-OT-011': 'In Add Overtime Record, required fields and hours_worked > 24 validation should work, selecting Employee/Type/Pay Period should work, and saving should hit POST /overtime-record/create/.',
  'TC-OT-012': 'On Overtime Record, Delete should be hidden on APPROVED rows, execute DELETE /601/delete/ on PENDING rows, and open Record Audit History (GET /601/history/).',
  'TC-OT-013': 'Clicking an Overtime Record row should navigate to /attendance/overtime-record/601, hit GET /601/detail/, render details cards, and Back should return to the hub.',
  'TC-OT-014': 'On Overtime Record Details, clicking Edit should open the modal with the employee field disabled and save updates via PATCH /601/update/.',
  'TC-OT-015': 'On Overtime Record Details, clicking Approve should open the confirmation modal and submit { status: "APPROVED", remarks } via PATCH /601/approve/.',
  'TC-OT-016': 'On Overtime Record Details, Reject should require mandatory remarks via PATCH /601/approve/, and Approved records should display the "Action & Remarks Log" card.',
  'TC-OT-V3-001': 'When either Overtime Type or Overtime Record list is empty, a clean empty-state message should appear without crashing.',
  'TC-OT-V3-002': 'When the server returns HTTP 500 on list load or HTTP 400 on Create, the page should stay stable without crashing.',
  'TC-OT-V3-003': 'While Overtime list or detail data is loading from the server, loading spinners should appear and clear once loaded.',
  'TC-OT-V3-004': 'When an unauthenticated user opens Overtime Management, they should be redirected to the Sign-In page.',
  'TC-OT-V3-005': 'When an authenticated user with overtime: view=false opens Overtime Management, Access Denied should appear and zero rows should be shown.',
  'TC-OT-V3-006': 'When a read-only user opens Overtime Management, they should see Overtime Type rows while unauthorized Overtime Record tab and Add buttons stay hidden.',
  'TC-OT-V3-007': 'On Overtime Management, the table card header should strictly display "Overtime List" with exactly 1 visible table.',
  'TC-OT-V3-008': 'On all mobile and tablet screens (360px to 1024px), Overtime Management should fit cleanly with zero horizontal overflow.',
  'TC-OT-V3-009': 'On 12", 13", 14", 15", and 16" laptop screens, Overtime Management should fit cleanly with zero horizontal overflow.',
  'TC-OT-V3-010': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Overtime Management should fit cleanly with zero horizontal overflow.',
  'TC-OT-V3-011': 'On Overtime Record Details, rejecting with whitespace-only remarks should be blocked and an HTTP 400 error on Approve should keep the page stable without crashing.',
  'TC-OT-V3-012': 'On Overtime, opening Edit then Create New should clear stale state, HTTP 400 should preserve typed data, slow POST should block double-submit, and Browser Back should return from Details.',

  // My Regularization Request (08)
  'TC-MR-001': 'When opening My Regularization Request, the "My Regularization Request" heading should appear, Filters should start minimized (closed) with an expand toggle, and initial utils and list APIs should load.',
  'TC-MR-002': 'When opening the Company filter, the user\'s company should be pre-selected, all companies should be listed with search support, and switching Company should reload requests for company_id=2.',
  'TC-MR-003': 'When selecting Requested Status or Status filters, choices from /utils/ should load and filter the table via requested_status and status query parameters.',
  'TC-MR-004': 'When selecting Start Date and End Date filters, valid past dates should be picked and passed as start_date and end_date to the list API.',
  'TC-MR-005': 'The Reset button should activate only when filters are applied, collapsed chip (x) removal should clear that filter, and switching Company should cascade-clear active filters.',
  'TC-MR-006': 'When clicking Feature Audit History, the audit history modal should open, hit GET /model-history/, display audit entries, and close cleanly.',
  'TC-MR-007': 'In New Regularization Request, Submit Request should stay disabled until a Date is picked, picking Date should hit GET /fetch-attendance/, show Current Attendance, exclude on_leave/half_day, check placeholders, and close via Esc/x.',
  'TC-MR-008': 'In New Regularization Request, a 404 attendance lookup should show a danger alert, empty required fields should block submit, and valid submission should hit POST /create/ with exact payload and redirect to details.',
  'TC-MR-009': 'The My Regularization Request table should show 25 records, all 8 columns, Draft/Approved/Rejected badges, Casual Leave text, Page 2 pagination, and Rows per page 50.',
  'TC-MR-010': 'Row Actions should show Delete ONLY on Draft rows (can_delete=true) and hide it on Approved rows, execute DELETE /401/delete/, and open Record Audit History (GET /401/history/).',
  'TC-MR-011': 'Clicking a Draft row should navigate to /attendance/my-regularization-request/401, render Employee & Current Attendance and Requested Changes cards (with Reason), and Back should return to list.',
  'TC-MR-012': 'On Draft Details, clicking Edit should open pre-filled "Edit Regularization Request", close safely via Esc, block empty Reason, and save via PATCH /401/update/.',
  'TC-MR-013': 'On Draft Details, clicking Submit should open a confirmation popup, abort cleanly on Cancel, and confirm via PATCH /401/submit/.',
  'TC-MR-014': 'On Approved Details (id=402), the "Approval & Review Details" card should display Reviewed By and Reviewer Comments while hiding Submit, Edit, and Delete.',
  'TC-MR-V3-001': 'When no personal regularization requests exist, the table should display a clean empty-state message without crashing.',
  'TC-MR-V3-002': 'When the server returns HTTP 500 on list load or HTTP 400 on POST /create/, the page should stay stable without crashing.',
  'TC-MR-V3-003': 'While My Regularization Request list or details data is loading, loading spinners should appear and clear once loaded.',
  'TC-MR-V3-004': 'When an unauthenticated user opens My Regularization Request, they should be redirected to the Sign-In page.',
  'TC-MR-V3-005': 'When an authenticated user without view permission opens My Regularization Request, Access Denied should appear and zero rows should be shown.',
  'TC-MR-V3-006': 'When a read-only user opens My Regularization Request, they should see list and details while New Request, Feature Audit History, and Details Submit/Edit/Delete stay hidden.',
  'TC-MR-V3-007': 'On My Regularization Request, the table card header should strictly display "My Regularization Request List" with exactly 1 visible table.',
  'TC-MR-V3-008': 'On My Regularization Request Details, the heading "Regularization Request Details" and all 3 section cards should appear for an approved record.',
  'TC-MR-V3-009': 'On all mobile and tablet screens (360px to 1024px), My Regularization Request should fit cleanly with zero horizontal overflow.',
  'TC-MR-V3-010': 'On 12", 13", 14", 15", and 16" laptop screens, My Regularization Request should fit cleanly with zero horizontal overflow.',
  'TC-MR-V3-011': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, My Regularization Request should fit cleanly with zero horizontal overflow.',
  'TC-MR-V3-012': 'On Pending Details, Signatory Approvals should open and show approver details, and deleting a Draft record from Details Actions should delete and navigate back to the list.',
  'TC-MR-V3-013': 'New Regularization Request should reject whitespace-only Reason, preserve typed Reason on HTTP 400, survive Hard Reload on list, and support Browser Back from Details.',

  // Attendance Reports (09)
  'TC-AR-001': 'When opening Attendance Reports, the "Attendance Reports" and "Report Catalogue" headings, exact 3 groups, and 3 clickable report cards should load via /catalogue/list/ and /catalogue/utils/.',
  'TC-AR-002': 'Opening Attendance Register should hit /preview/, render 7 KPI cards, Report Parameters, grouped 11-column Daily Attendance table, How to read this note, and Back should return to Catalogue.',
  'TC-AR-003': 'Opening Attendance Summary should hit /preview/, render 7 KPI cards, By Department and By Location breakdowns, and the 18-column Attendance by Employee table.',
  'TC-AR-004': 'Opening Attendance Exceptions should hit /preview/?late_threshold=1, render 6 KPI cards, By Exception Type with auto Share column, Exceptions table, and default active chip.',
  'TC-AR-005': 'On an active report, Report Filters should start minimized (collapsed) by default and expand showing all fields and placeholders (Name or employee ID, DD-MM-YYYY).',
  'TC-AR-006': 'Applying Location, Department, Employee Search, and From/To Dates should hit /preview/ with exact query params and clicking a collapsed chip (x) should clear that filter.',
  'TC-AR-007': 'On Attendance Exceptions, Exception Type and Late From filters should send exact params, and switching Company should reload /catalogue/utils/ and /preview/ for company_id=2.',
  'TC-AR-008': 'Clicking Next and Prev pagination buttons on a multi-page report detail table should hit /preview/ with page=2 and page=1 and update visible rows.',
  'TC-AR-009': 'Clicking Download Excel should hit GET /reports/attendance-register/excel/ with Bearer token, and clicking View PDF should post to /api/pdf-preview with the exact report PDF path.',
  'TC-AR-V3-001': 'When a report preview returns zero detail rows, the page should display "No records match the selected filters." cleanly without crashing.',
  'TC-AR-V3-002': 'When the server returns HTTP 500 on report preview or Excel export, the page should show a clear error banner or stay stable without crashing.',
  'TC-AR-V3-003': 'While a report preview is loading from the server, the "Building the report…" loading spinner should appear and clear once loaded.',
  'TC-AR-V3-004': 'Typing an impossible calendar date (31-02-2026) into From Date should revert cleanly on blur without sending an invalid date_from query param.',
  'TC-AR-V3-005': 'When an unauthenticated user opens Attendance Reports, they should be redirected to the Sign-In page.',
  'TC-AR-V3-006': 'When an authenticated user without view permission opens Attendance Reports, Access Denied should appear and zero report cards should be shown.',
  'TC-AR-V3-007': 'When a read-only user (view=true, export=false) opens Attendance Reports, they should see the Catalogue and Preview while View PDF and Download Excel are hidden.',
  'TC-AR-V3-008': 'Attendance Reports should strictly display "Attendance Reports", "Report Catalogue", exact 3 report cards, and the active report title heading.',
  'TC-AR-V3-009': 'On all mobile and tablet screens (360px to 1024px), both Report Catalogue and Report Preview should fit cleanly with zero horizontal overflow.',
  'TC-AR-V3-010': 'On 12", 13", 14", 15", and 16" laptop screens, Attendance Reports should fit cleanly with zero horizontal overflow.',
  'TC-AR-V3-011': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Attendance Reports should fit cleanly with zero horizontal overflow.',
  'TC-AR-V3-012': 'When the Report Catalogue returns HTTP 500, the page should handle the error gracefully without crashing, and breakdown sections with chart specs should render cleanly with zero console errors.',
  'TC-AR-V3-013': 'On Attendance Reports, Hard Reload should preserve the active report view, Browser Back should return to Report Catalogue, and network abort on preview should stay crash-free.',
};

function buildPlainLanguageResults(testId, cleanDesc, fullError) {
  const errText = (fullError || '').trim();
  const cleanTitle = cleanDesc.replace(/\s*\[Checklist[^\]]*\]/gi, '').trim();
  const expectedResult =
    PLAIN_EXPECTED_BY_TEST_ID[testId] ||
    `The feature should work as expected: ${cleanTitle.charAt(0).toLowerCase()}${cleanTitle.slice(1)}.`;

  // 1. Heading / Page Title missing
  const headingMatch = errText.match(/getByRole\('heading',\s*\{\s*name:\s*\/([^/]+)\/i\s*\}\)/i);
  if (headingMatch) {
    const titleLabel = headingMatch[1]
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return {
      expectedResult,
      actualResult: `The page opened, but the main "${titleLabel}" heading did not appear at the top of the page.`,
    };
  }

  // 2. Filter section not minimized by default
  if (/Filter section must be minimized|collapsed.*by default/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'When first opening the page, the Filters section was already expanded (open) instead of starting minimized.',
    };
  }
  if (/Filter section should expand/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'When clicking the Filters header, the Filter section did not expand to show the filter fields.',
    };
  }

  // 3. Inline editing row did not open (clicking employee name in Manual Attendance)
  if (/table tbody tr/i.test(errText) && /textarea/i.test(errText)) {
    const empRowMatch = errText.match(/hasText:\s*'([^']+)'/i);
    const empHint =
      empRowMatch && empRowMatch[1] === 'TCL10001'
        ? ' ("Farhan Rahman")'
        : empRowMatch && empRowMatch[1] === 'TCL10002'
        ? ' ("Tanvir Hossain")'
        : '';
    if (testId === 'TC-MA-V3-002') {
      return {
        expectedResult,
        actualResult: `List-loading error worked, but when clicking on the employee's name${empHint} to test an inline save error, the inline edit fields and Remarks box never opened.`,
      };
    }
    return {
      expectedResult,
      actualResult: `When clicking on the employee's name${empHint} in the table, the inline edit fields and Remarks box did not open — nothing happened.`,
    };
  }

  // 4. Unexpected or wrong API called
  const unexpectedApiMatch = errText.match(/unexpected\/wrong Attendance API[^:]*:\s*([^\n]+)/i);
  if (unexpectedApiMatch) {
    return {
      expectedResult,
      actualResult: `The page sent a request to an unexpected or wrong backend address (${unexpectedApiMatch[1].trim()}).`,
    };
  }

  // 5. Expected API call never happened
  if (/Expected (GET|POST|PATCH|PUT|DELETE)/i.test(errText)) {
    const apiAction = errText.match(/Expected\s+(GET|POST|PATCH|PUT|DELETE)\s+([^\n]+)/i);
    return {
      expectedResult,
      actualResult: apiAction
        ? `The action was performed on screen, but the page did not send the expected request (${apiAction[1]} ${apiAction[2].trim()}).`
        : 'The action was performed on screen, but the expected server request was never sent.',
    };
  }

  // 6. Click blocked by another element
  if (/intercepts pointer events/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'Tried to click a button or menu item on screen, but another element or closed drawer blocked the click.',
    };
  }

  // 7. Text should have disappeared (e.g. after Reset or Search)
  const notContainMatch = errText.match(/Expected substring:\s*not\s*"([^"]+)"/i);
  if (notContainMatch) {
    return {
      expectedResult,
      actualResult: `Expected "${notContainMatch[1]}" to clear or disappear from the screen, but it was still showing.`,
    };
  }

  // 8. Expected text / pattern did not appear (with received value when available)
  const containMatch = errText.match(/Expected (?:substring|pattern):\s*(?:"([^"]+)"|\/([^/]+)\/[a-z]*)/i);
  if (containMatch) {
    const expectedText = containMatch[1] || containMatch[2];
    const receivedMatch = errText.match(/Received string:\s*"([^"]+)"/i);
    if (receivedMatch) {
      const receivedShort = receivedMatch[1].trim().slice(0, 60);
      return {
        expectedResult,
        actualResult: `Expected "${expectedText}" to appear on the screen, but the page showed "${receivedShort}" instead.`,
      };
    }
    return {
      expectedResult,
      actualResult: `Expected "${expectedText}" to appear on the screen, but it never showed up.`,
    };
  }

  // 9. URL navigation check failed
  if (/toHaveURL/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'The page did not navigate to the expected screen after the action.',
    };
  }

  // 10. Button enabled/disabled mismatch
  if (/toBeEnabled/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'A button stayed disabled (unclickable) when it should have become active.',
    };
  }
  if (/toBeDisabled/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'A button stayed active (clickable) when it should have been disabled.',
    };
  }

  // 11. Horizontal overflow on mobile, tablet, laptop, or desktop monitor
  const deviceOverflowMatch = errText.match(/Responsive horizontal overflow on ([^:\n]+):\s*([^\n]+)/i);
  if (deviceOverflowMatch) {
    return {
      expectedResult,
      actualResult: `The page did not fit cleanly on ${deviceOverflowMatch[1].trim()} and overflowed horizontally by ${deviceOverflowMatch[2].trim()}.`,
    };
  }
  const overflowMatch = errText.match(/(Mobile|Tablet) horizontal overflow detected:\s*([^\n]+)/i);
  if (overflowMatch) {
    return {
      expectedResult,
      actualResult: `The page did not fit cleanly on the ${overflowMatch[1].toLowerCase()} screen and overflowed horizontally (${overflowMatch[2].trim()}).`,
    };
  }

  // 12. Timeout fallback
  if (/Test timeout of \d+ms exceeded/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'The expected screen element or response never appeared in time, so the action timed out.',
    };
  }

  // 13. Visibility / generic element missing fallback
  if (/toBeVisible/i.test(errText)) {
    const labelMatch = errText.match(
      /getByText\('([^']+)'\)|getByText\("([^"]+)"\)|hasText:\s*\/\\b([^\\]+)\\b\/i|hasText:\s*'([^']+)'|name:\s*\/([^/]+)\/i/i
    );
    const itemName = labelMatch
      ? (labelMatch[1] || labelMatch[2] || labelMatch[3] || labelMatch[4] || labelMatch[5])
      : '';
    if (itemName) {
      return {
        expectedResult,
        actualResult: `Expected "${itemName}" to appear on the screen, but it was not visible.`,
      };
    }
    return {
      expectedResult,
      actualResult: 'An expected field, button, or section did not appear on the screen.',
    };
  }

  // 14. Clean plain-language catch-all (strip raw Error: prefix)
  const firstCleanLine = errText
    .split('\n')[0]
    .replace(/^Error:\s*/i, '')
    .trim();
  return {
    expectedResult,
    actualResult: firstCleanLine
      ? `The step did not work as expected (${firstCleanLine}).`
      : 'The page did not behave as expected during this check.',
  };
}

// Auto-update per-submodule Bug Reports whenever that submodule is included in the run
const SUBMODULE_BUG_REPORTS = [
  {
    folder: '01_workshifts',
    fileMatch: 'workshift',
    title: 'Work Shifts',
    bugPrefix: 'BUG-Attendance - Workshift',
    reportFile: 'BUG-Report-Attendence - Workshift.md',
  },
  {
    folder: '02_manual_attendance',
    fileMatch: 'manual_attendance',
    title: 'Manual Attendance',
    bugPrefix: 'BUG-Attendance - Manual Attendance',
    reportFile: 'BUG-Report-Attendence - Manual Attendance.md',
  },
  {
    folder: '03_attendance_settings',
    fileMatch: 'attendance_settings',
    title: 'Attendance Settings',
    bugPrefix: 'BUG-Attendance - Attendance Settings',
    reportFile: 'BUG-Report-Attendence - Attendance Settings.md',
  },
  {
    folder: '04_company_holiday',
    fileMatch: 'company_holiday',
    title: 'Company Holiday',
    bugPrefix: 'BUG-Attendance - Company Holiday',
    reportFile: 'BUG-Report-Attendence - Company Holiday.md',
  },
  {
    folder: '05_employee_regularization',
    fileMatch: 'employee_regularization',
    title: 'Employee Regularization',
    bugPrefix: 'BUG-Attendance - Employee Regularization',
    reportFile: 'BUG-Report-Attendence - Employee Regularization.md',
  },
  {
    folder: '06_record_attendance',
    fileMatch: 'record_attendance',
    title: 'Record Attendance',
    bugPrefix: 'BUG-Attendance - Record Attendance',
    reportFile: 'BUG-Report-Attendence - Record Attendance.md',
  },
  {
    folder: '07_overtime',
    fileMatch: 'overtime',
    title: 'Overtime',
    bugPrefix: 'BUG-Attendance - Overtime',
    reportFile: 'BUG-Report-Attendence - Overtime.md',
  },
  {
    folder: '08_my_regularization_request',
    fileMatch: 'my_regularization_request',
    title: 'My Regularization Request',
    bugPrefix: 'BUG-Attendance - My Regularization Request',
    reportFile: 'BUG-Report-Attendence - My Regularization Request.md',
  },
  {
    folder: '09_attendance_reports',
    fileMatch: 'attendance_reports',
    title: 'Attendance Reports',
    bugPrefix: 'BUG-Attendance - Attendance Reports',
    reportFile: 'BUG-Report-Attendence - Attendance Reports.md',
  },
];

// Document #2: Auto-update per-submodule Latest Bug Report with THAT sub-module's OWN exact counts
SUBMODULE_BUG_REPORTS.forEach((mod) => {
  const modTests = allExecutedTests.filter(
    (t) => t.fullFile.toLowerCase().includes(`/${mod.folder.toLowerCase()}/`) || t.file.toLowerCase().includes(mod.fileMatch)
  );
  const isIncluded =
    modTests.length > 0 ||
    (!featureFilter && total === 0) ||
    featureFilter.includes(mod.folder) ||
    featureFilter.toLowerCase().includes(mod.fileMatch);
  if (!isIncluded) return;

  const reportPath = path.join(__dirname, mod.folder, mod.reportFile);
  const modFailures = failures.filter(
    (f) =>
      (f.fullFile || '').toLowerCase().includes(`/${mod.folder.toLowerCase()}/`) ||
      f.file.toLowerCase().includes(mod.fileMatch) ||
      f.file === 'global'
  );

  // Per-submodule exact counts (so full 9-module runs never show 254 inside Work Shifts!)
  const modTotal = modTests.length > 0 ? modTests.length : modFailures.length;
  const modPassed = modTests.filter((t) => t.outcome === 'passed').length;
  const modSkipped = modTests.filter((t) => t.outcome === 'skipped').length;
  const modFailed = modTests.length > 0 ? modTests.filter((t) => t.outcome === 'failed').length : modFailures.length;
  const modPassRate = modTotal > 0 ? `${((modPassed / modTotal) * 100).toFixed(1)}%` : '0.0%';

  // Build local 1..N serial lookup inside this sub-module
  const localSerialByGlobal = new Map();
  modTests.forEach((t, idx) => localSerialByGlobal.set(t.globalSerial, idx + 1));

  let bugDoc = `# Bug Report — Attendance (${mod.title})\n\n`;
  bugDoc += `**Batch / Run ID:** \`${recordedBatchId ? `${recordedBatchId} / ` : ''}${runId}\`  \n`;
  bugDoc += `**Run Date & Time:** \`${batchTimestamp}\`  \n`;
  bugDoc += `**Tested Target URL:** \`${targetUrl}\`  \n`;
  bugDoc += `**Sub-Module:** \`Attendance → ${mod.title}\` (\`${mod.folder}\`)  \n`;
  bugDoc += `**Summary (Latest Run):** ${modTotal} Total Tests | **${modPassed} Passed** | **${modFailed} Failed** | **${modSkipped} Skipped** | **Pass Rate: ${modPassRate}**  \n\n`;
  bugDoc += `---\n\n`;

  if (modFailures.length === 0) {
    bugDoc += `## Status: ✅ No Bugs Found\n\n`;
    bugDoc += `All ${modTotal} executed ${mod.title} tests passed cleanly on \`${targetUrl}\` with zero UI or API-contract failures.\n`;
  } else {
    bugDoc += `## Bug List (Latest Run — ${modFailed} of ${modTotal} Failed)\n\n`;
    modFailures.forEach((f, idx) => {
      const localSerial = localSerialByGlobal.get(f.testSerial) || f.testSerial || (idx + 1);
      const idMatch = f.title.match(/^(TC-[A-Z0-9-]+)/i);
      const testId = f.testId || (idMatch ? idMatch[1] : `TEST-${localSerial}`);
      const cleanDesc = f.title.replace(/^TC-[A-Z0-9-]+:\s*/i, '');
      const { expectedResult, actualResult } = buildPlainLanguageResults(
        testId,
        cleanDesc,
        f.fullError || f.error
      );

      bugDoc += `### ${idx + 1}. ${mod.bugPrefix} - Test ${localSerial}\n`;
      bugDoc += `- **Test Serial:** \`Test #${localSerial}\` (out of ${modTotal})\n`;
      bugDoc += `- **Test ID:** \`${testId}\`\n`;
      bugDoc += `- **Spec File:** \`${f.file}\`\n`;
      bugDoc += `- **Expected Result:** ${expectedResult}\n`;
      bugDoc += `- **Actual Result:** ${actualResult}\n\n`;
      bugDoc += `---\n\n`;
    });
  }

  fs.writeFileSync(reportPath, bugDoc, 'utf-8');
  console.log(`🐞 [Doc 2/2] Sub-Module Latest Bug Report updated (${mod.title}: ${modPassed}/${modTotal} passed):\n${reportPath}\n`);
});

process.exit(failed > 0 ? 1 : 0);
