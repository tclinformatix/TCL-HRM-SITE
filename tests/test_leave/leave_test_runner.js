/**
 * Leave Management Test Runner & 2-Document Report Generator
 *
 * Executes the Leave Management Playwright test suite and automatically updates:
 *   1. tests/document/report_timewise_summary.md
 *      — Single-timestamp historical batch log (Module & Sub-Module pass/fail/skip/rate,
 *        Old vs. New efficiency delta, and Failed Test Cases with Test ID, Module & Sub-Module).
 *   2. tests/test_leave/<sub_module>/BUG-Report-Leave - <SubModule>.md
 *      — Latest test result view for each executed sub-module with its own exact totals & bugs.
 *
 * Usage:
 *   node leave_test_runner.js
 *   node leave_test_runner.js --url=http://localhost:3001
 *   node leave_test_runner.js --feature=01_leave_policy
 *   node leave_test_runner.js --url=http://localhost:3001 --note="Leave baseline run" --workers=1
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
console.log('🚀 Running Leave Management Frontend Automation Suite');
console.log(`🌐 Target System: ${targetUrl}`);
console.log(`📂 Feature Scope: ${featureFilter || 'All 8 Leave Management Features (01-08)'}`);
console.log('====================================================\n');

const UNIFIED_ALL_SPECS = [
  'tests/test_leave/01_leave_policy/leave_policy_all.spec.js',
  'tests/test_leave/02_signatory_layers/signatory_layers_all.spec.js',
  'tests/test_leave/03_leave_balance/leave_balance_all.spec.js',
  'tests/test_leave/04_employee_leave_management/employee_leave_management_all.spec.js',
  'tests/test_leave/05_my_leave_requests/my_leave_requests_all.spec.js',
  'tests/test_leave/06_employee_encashment/employee_encashment_all.spec.js',
  'tests/test_leave/07_my_encashment_requests/my_encashment_requests_all.spec.js',
  'tests/test_leave/08_leave_reports/leave_reports_all.spec.js',
].filter((rel) => fs.existsSync(path.resolve(__dirname, '../..', rel)));

let testTargets = UNIFIED_ALL_SPECS;
if (featureFilter) {
  const normalizedFilter = featureFilter.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (normalizedFilter.endsWith('.spec.js')) {
    testTargets = [`tests/test_leave/${normalizedFilter}`];
  } else {
    const matchedUnified = UNIFIED_ALL_SPECS.filter((s) => s.includes(`/${normalizedFilter}/`));
    testTargets = matchedUnified.length > 0 ? matchedUnified : [`tests/test_leave/${normalizedFilter}`];
  }
}

if (testTargets.length === 0) {
  console.error('❌ No Leave Management spec files found to execute.');
  process.exit(1);
}

const startTime = new Date();
const batchTimestamp = formatLocalTimestamp(startTime);
const runId = `RUN-${Date.now().toString().slice(-6)}`;

// Run Playwright CLI directly via Node with live terminal streaming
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

const result = spawnSync(process.execPath, playwrightArgs, {
  cwd: path.resolve(__dirname, '../..'),
  env,
  stdio: 'inherit',
});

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
    failures.push({
      testSerial: 1,
      testId: 'GLOBAL',
      title: 'Suite Execution',
      file: 'global',
      fullFile: 'global',
      error: 'Process exited abnormally before writing results',
      fullError: 'Process exited abnormally before writing results',
    });
  }
} catch (e) {
  if (result.status !== 0) {
    failed = 1;
    total = 1;
    failures.push({
      testSerial: 1,
      testId: 'GLOBAL',
      title: 'Suite Execution',
      file: 'global',
      fullFile: 'global',
      error: e.message || 'Execution failed',
      fullError: e.message || 'Execution failed',
    });
  }
}

const passRate = total > 0 ? `${((passed / total) * 100).toFixed(1)}%` : '0.0%';
const statusBadge = failed === 0 && total > 0 ? '[PASSED]' : failed > 0 ? '[FAILED]' : '[INCOMPLETE]';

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
      scope: featureFilter || 'Leave Management (All 8 Sub-Modules: 01 to 08)',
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

// Plain-English Expected Results for every Leave Management test (populated module-by-module)
const PLAIN_EXPECTED_BY_TEST_ID = {
  // 01 Leave Policy (TC-LP-*)
  'TC-LP-001': 'When opening Leave Policy, the "Leave Policies" heading should appear, Filters should start minimized (closed), and initial utils and policy list APIs should load.',
  'TC-LP-002': 'When opening the Company filter, the user\'s company should be pre-selected, companies should be searchable, and switching Company should reload policies for company_id=2.',
  'TC-LP-003': 'Filtering by Status (Active/Inactive), Reset, removing a collapsed filter chip (x), and switching Company to cascade-clear Status should all work cleanly.',
  'TC-LP-004': 'Clicking Feature Audit History should open the history modal, hit GET /leave-policies/model-history/, display change entries, and close cleanly.',
  'TC-LP-005': 'Create Leave Policy should mark mandatory fields with (*), block empty or whitespace-only Leave Type submission, and close cleanly via Cancel, Escape, and (x).',
  'TC-LP-006': 'Submitting a valid standard Paid Leave Policy should send the exact POST /leave-policies/create/ payload and redirect to its Details page.',
  'TC-LP-007': 'Special Leave and Earned Leave toggles should be mutually exclusive, and enabling Earned Leave should reveal and submit all 6 accrual and encashment fields.',
  'TC-LP-008': 'Approval Workflow Configuration should toggle Line Manager and Department Lead with conditional Skip options and submit exact boolean flags via POST.',
  'TC-LP-009': 'The Leave Policies table should show 25 records, all 6 columns, Paid/Unpaid/Special/Earned badges, working search, Page 2 pagination, and Rows per page 50.',
  'TC-LP-010': 'Clicking a policy row should open the Leave Policy Details page, load GET /101/detail/, display all cards including Accrual Ratio and Workflow, and Back should return to list.',
  'TC-LP-011': 'Row Actions should show View Details, Record Audit History (GET /101/history/), and Delete Policy (Cancel aborts, Confirm hits DELETE /101/delete/).',
  'TC-LP-012': 'On Leave Policy Details, Actions -> Edit should open pre-filled Edit Leave Policy and save updates via PATCH /101/update/ without sending company.',
  'TC-LP-013': 'On Leave Policy Details, Record Audit History should load history and Delete should abort on Cancel and delete & return to list on Confirm.',
  'TC-LP-014': 'Entering 0 for Max Earned Leave Balance when Earned Leave is enabled should be blocked client-side without sending POST /create/.',
  'TC-LP-V3-001': 'When no leave policies exist, the page should display a clean empty-state message without crashing.',
  'TC-LP-V3-002': 'When the server returns HTTP 500/400 or aborts a request across fetch, update, or delete, the page should remain stable without crashing.',
  'TC-LP-V3-003': 'While Leave Policy list or details API calls are pending, loading spinners or skeletons should appear and clear once loaded.',
  'TC-LP-V3-004': 'When an unauthenticated user opens Leave Policy, they should be redirected to the Sign-In page.',
  'TC-LP-V3-005': 'When an authenticated user without view permission opens Leave Policy, Access Denied should appear and zero policy rows should be shown.',
  'TC-LP-V3-006': 'When a read-only user opens Leave Policy, they should see list and details while Create, Feature Audit History, Edit, and Delete controls remain hidden.',
  'TC-LP-V3-007': 'On Leave Policy, the table card header should strictly display "Leave Policies" with exactly 1 visible table.',
  'TC-LP-V3-008': 'On a standard policy Details page without terms or earned leave, optional Terms and Conditions and Earned Leave cards should remain hidden.',
  'TC-LP-V3-009': 'Create Leave Policy should preserve user-typed text on HTTP 400 and lock against duplicate POST calls on slow submission.',
  'TC-LP-V3-010': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve the list, Browser Back should return from Details, and Edit->Create should not leak stale state.',
  'TC-LP-V3-011': 'On all mobile and tablet screens (360px to 1024px), Leave Policy should fit cleanly with zero horizontal overflow.',
  'TC-LP-V3-012': 'On 12", 13", 14", 15", and 16" laptop screens, Leave Policy should fit cleanly with zero horizontal overflow.',
  'TC-LP-V3-013': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Leave Policy should fit cleanly with zero horizontal overflow.',
  'TC-LP-V3-014': 'Using Leave Policy list, filters, modals, and details should produce zero critical console or runtime errors.',
  // 02 Signatory Layers (TC-SL-*)
  'TC-SL-001': 'Step 1 should display "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and hit GET /fetch-companies/.',
  'TC-SL-002': 'Step 1 Companies search, Page 2 pagination, and rows-per-page (50) should send exact query params and update the table.',
  'TC-SL-003': 'Drilling from Step 1 to Step 2 should hit GET /fetch-locations/?company_id=1, show "Locations — <company>", and support search and pagination.',
  'TC-SL-004': 'Drilling from Step 2 to Step 3 should hit GET /fetch-leave-types/, render the "Leave Types & Approval Workflows" accordion, and navigate back cleanly via Back or breadcrumb.',
  'TC-SL-005': 'Step 3 should expand/collapse policies, toggle Expand All/Collapse All, show "Add First Layer" on empty policies, and render the 6-column layers table.',
  'TC-SL-006': 'Clicking a signatory chip or "+1 more" badge should open SignatoryListModal with all assigned signatories and close via Close or Escape.',
  'TC-SL-007': 'Clicking Feature Audit History should open the modal, hit GET /model-history/, display change logs, and close cleanly.',
  'TC-SL-008': 'Create Signatory Layer modal should pre-select context, block empty signatories, dismiss via Cancel/Esc/(x), and submit POST /create/ with redirect to Details.',
  'TC-SL-009': 'Bulk Create Signatory Layers modal should validate policies and layers, add/remove Layer 2 dynamically, and submit POST /bulk-create/.',
  'TC-SL-010': 'Step 3 Row Actions should show View Details, Edit, Record Audit History, and Delete; Edit should load GET /201/detail/ and save via PATCH /201/update/.',
  'TC-SL-011': 'Step 3 Row Actions should open Record Audit History (GET /201/history/) and Delete should abort on Cancel and confirm via DELETE /201/delete/.',
  'TC-SL-012': 'Signatory Layer Details should display the title, "Signatory Layer Configuration", 7-column "Assigned Signatories" table, and Back should reconstruct the Step 3 URL.',
  'TC-SL-013': 'On Signatory Layer Details, Actions should complete Edit (PATCH), Record Audit History (GET), and Delete (Cancel + Confirm -> Step 3).',
  'TC-SL-V3-001': 'Empty states at Step 1 (Companies), Step 2 (Locations), and Step 3 (Leave Types) should display clean messages without crashing.',
  'TC-SL-V3-002': 'HTTP 500 fetch errors, HTTP 400 create/update errors, and network aborts should keep Signatory Layers stable without crashing.',
  'TC-SL-V3-003': 'Loading spinners should appear while Step 1, Step 3, policy layers, and Details API calls are pending and clear once loaded.',
  'TC-SL-V3-004': 'Unauthenticated users visiting Signatory Layers should be redirected to the Sign-In page.',
  'TC-SL-V3-005': 'Users without view permission on Signatory Layers should see Access Denied and zero records.',
  'TC-SL-V3-006': 'Read-only users should drill down to Step 3 and Details while Bulk Create, Add Layer, Feature Audit History, Edit, and Delete remain hidden.',
  'TC-SL-V3-007': 'Step 1 and Step 2 table headers should strictly display "Companies" and "Locations — <company>" with exactly 1 visible table.',
  'TC-SL-V3-008': 'Create Signatory Layer should preserve selected signatories on HTTP 400 and block duplicate POST requests on slow submission.',
  'TC-SL-V3-009': 'Hard Reload should preserve Step 3 URL, Browser Back should step back cleanly, and Edit->Create should not leak stale state.',
  'TC-SL-V3-010': 'On all mobile and tablet screens (360px to 1024px), Signatory Layers should fit cleanly with zero horizontal overflow.',
  'TC-SL-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, Signatory Layers should fit cleanly with zero horizontal overflow.',
  'TC-SL-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Signatory Layers should fit cleanly with zero horizontal overflow.',
  'TC-SL-V3-013': 'Using Signatory Layers across all 3 drill-down steps, modals, and details should produce zero critical console or runtime errors.',
  // 03 Leave Balance (TC-LB-*)
  'TC-LB-001': 'When opening Leave Balance, the "Leave Balances" heading should appear, Filters should start minimized, and initial utils and list APIs should load.',
  'TC-LB-002': 'Company (*) filter should pre-select user company, support search, and reload balances for company_id=2 when switched.',
  'TC-LB-003': 'Year, Leave Policy, and Employee filters should pass exact query params, and Reset, collapsed chip (x), and Company switch cascade reset should work cleanly.',
  'TC-LB-004': 'Clicking Feature Audit History should open the modal, hit GET /model-history/, display change logs, and close cleanly.',
  'TC-LB-005': 'Create Leave Balance should disable Submit until required fields are selected, dismiss via Cancel/Esc/(x), and submit POST /create/ -> Details.',
  'TC-LB-006': 'Bulk Carry Forward should show the warning alert, pre-select Company and Year, dismiss cleanly, and execute POST /bulk-carry-forward/.',
  'TC-LB-007': 'Leave Balance table should display all 10 columns, metric badges, working search, Page 2 pagination, and Rows per page 50.',
  'TC-LB-008': 'Row Actions should show View Details, Carry Forward, and Record Audit History (no Delete); Carry Forward should hit POST /301/carry-forward/ and refresh.',
  'TC-LB-009': 'Row Actions -> Record Audit History should open the history modal and hit GET /301/history/.',
  'TC-LB-010': 'Clicking a row should open Details (/301) showing Overview, Annual Entitlement Metrics, and 9-col "Leaves Taken" table, and Back should return to list.',
  'TC-LB-011': 'On Leave Balance Details, Actions -> Edit should open pre-filled Edit Leave Balance and save via PATCH /301/update/.',
  'TC-LB-012': 'On Leave Balance Details, Record Audit History (GET /301/history/) and Carry Forward (POST /301/carry-forward/ + reload) should work cleanly.',
  'TC-LB-013': 'Earned Leave Balance Details (/302) should show "Earned This Year" metric and clean empty state when zero leaves are taken.',
  'TC-LB-V3-001': 'When no leave balances exist, the page should display "No leave balances found." without crashing.',
  'TC-LB-V3-002': 'HTTP 500 fetch errors, HTTP 400 create/update/bulk-carry-forward errors, and network aborts should keep Leave Balance crash-free.',
  'TC-LB-V3-003': 'Loading spinners should appear while Leave Balance list and details API calls are pending and clear once loaded.',
  'TC-LB-V3-004': 'Unauthenticated users accessing Leave Balance should redirect to the Sign-In page.',
  'TC-LB-V3-005': 'Users without view permission on Leave Balance should see Access Denied and zero balance records.',
  'TC-LB-V3-006': 'Read-only users should see list and details while Create, Bulk Carry Forward, Feature Audit History, Edit, and Carry Forward remain hidden.',
  'TC-LB-V3-007': 'Leave Balance table card header should strictly display "Employee Leave Balances" with exactly 1 visible table.',
  'TC-LB-V3-008': 'Create Leave Balance should preserve values on HTTP 400 and block duplicate POST calls on slow submission.',
  'TC-LB-V3-009': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve list, Browser Back should return from Details, and Create should reopen clean.',
  'TC-LB-V3-010': 'On all mobile and tablet screens (360px to 1024px), Leave Balance should fit cleanly with zero horizontal overflow.',
  'TC-LB-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, Leave Balance should fit cleanly with zero horizontal overflow.',
  'TC-LB-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Leave Balance should fit cleanly with zero horizontal overflow.',
  'TC-LB-V3-013': 'Using Leave Balance list, filters, modals, and details should produce zero critical console or runtime errors.',
  // 04 Employee Leave Management (TC-ELM-*)
  'TC-ELM-001': 'When opening Employee Leave Management, the "Leave Management" heading should appear, Filters should start minimized, and initial utils and fetch APIs should load.',
  'TC-ELM-002': 'Company (*) filter should pre-select user company, support search, and reload requests for company_id=2 when switched.',
  'TC-ELM-003': 'Location, Employee, Leave Policy, Status, and Start/End Date filters should pass exact params, and Reset, chip (x), and Company switch cascade reset should work.',
  'TC-ELM-004': 'Clicking Feature Audit History should open the modal, hit GET /model-history/, display change logs, and close cleanly.',
  'TC-ELM-005': 'Create Leave Request should load eligible policies and breakdown, toggle Policy Terms, block 0-usable policy, dismiss cleanly, and submit POST /create/ -> Details.',
  'TC-ELM-006': 'Create Leave Request should block submission when leave-request-preview returns can_submit=false.',
  'TC-ELM-007': 'Export Leave Summary should disable date range when Specific Date is picked, support location selection, and hit GET /download_leave_request_summary/.',
  'TC-ELM-008': 'Employee Leave Management table should display all 9 columns, working search, Page 2 pagination, Rows per page 50, and Row Actions.',
  'TC-ELM-009': 'Multi-Select should disable Cancelled rows, require rejection comment, execute Bulk Approve and Bulk Reject via POST /bulk-action/, and display Results.',
  'TC-ELM-010': 'Clicking a request row should open Details (/701) displaying Employee Details, Leave Details, Documents, Leave History, and Availability with Totals.',
  'TC-ELM-011': 'Clicking a supporting document on Details should open LeaveDocumentPreviewModal, load the blob preview, show Download, and close via Esc.',
  'TC-ELM-012': 'Signatory Approvals modal should enforce Reject comments and complete Approve, Reject, Override Approve, and Override Reject endpoints.',
  'TC-ELM-013': 'On Details, Actions -> Edit should open pre-filled Edit Leave Request and save updates via PATCH /701/update/.',
  'TC-ELM-014': 'On Details, Export PDF, Record Audit History, and Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/) should work cleanly.',
  'TC-ELM-015': 'Details Back button should return to list and non-editable Cancelled records should hide Edit and Signatory Approvals.',
  'TC-ELM-V3-001': 'When no leave requests exist, the page should display a clean empty-state message without crashing.',
  'TC-ELM-V3-002': 'HTTP 500 fetch errors, HTTP 400 create/update/bulk-action errors, and network aborts should keep the page crash-free.',
  'TC-ELM-V3-003': 'Loading spinners should appear while list and details API calls are pending and clear once loaded.',
  'TC-ELM-V3-004': 'Unauthenticated users accessing Employee Leave Management should redirect to the Sign-In page.',
  'TC-ELM-V3-005': 'Users without view permission on Employee Leave Management should see Access Denied and zero rows.',
  'TC-ELM-V3-006': 'Read-only users should see list and details while Create, Export Summary, Multi-Select, Feature Audit History, Edit, and Export PDF remain hidden.',
  'TC-ELM-V3-007': 'Table card header should strictly display "Leave Requests" with exactly 1 visible table.',
  'TC-ELM-V3-008': 'Create Leave Request should preserve typed Reason on HTTP 400 and prevent duplicate POST calls on slow submission.',
  'TC-ELM-V3-009': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve list, and Browser Back should return from Details.',
  'TC-ELM-V3-010': 'On all mobile and tablet screens (360px to 1024px), Employee Leave Management should fit cleanly with zero horizontal overflow.',
  'TC-ELM-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, Employee Leave Management should fit cleanly with zero horizontal overflow.',
  'TC-ELM-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Employee Leave Management should fit cleanly with zero horizontal overflow.',
  'TC-ELM-V3-013': 'Using Employee Leave Management across list, filters, modals, and details should produce zero critical console or runtime errors.',
  // 05 My Leave Requests (TC-MLR-*)
  'TC-MLR-001': 'When opening My Leave Requests, the heading, 2 tabs ("My Requests" & "Leave Balance"), minimized Filters, and initial APIs should load cleanly.',
  'TC-MLR-002': 'Company (*) filter should pre-select user company, support search, and reload requests for company_id=2 when switched.',
  'TC-MLR-003': 'Leave Policy, Status, Start Date, and End Date filters should pass exact params, and Reset, chip (x), and Company switch cascade reset should work.',
  'TC-MLR-004': 'Leave Balance tab should load GET /leave-balance/, display 4 KPI cards, policy cards, 10-col Matrix, Refresh, and empty state.',
  'TC-MLR-005': 'Visiting ?action=apply should automatically open "Apply for Leave" modal and remove the action param from the URL.',
  'TC-MLR-006': 'Apply for Leave should load breakdown, toggle Policy Terms, block 0-usable policy, dismiss cleanly, and submit POST /create/ -> Details.',
  'TC-MLR-007': 'Apply for Leave should block submission when leave-request-preview returns can_submit=false.',
  'TC-MLR-008': 'My Requests table should render all 7 columns, working search, Page 2 pagination, Rows per page 50, and Row Actions (View & Export PDF).',
  'TC-MLR-009': 'Clicking a row should open Details (/801) showing 4 KPI tiles, Specifications, Reason, Policy Terms, and Supporting Documents (1).',
  'TC-MLR-010': 'Clicking an image attachment on Details should open the lightbox preview modal with Download Original and close via Esc.',
  'TC-MLR-011': 'Clicking Signatory Approvals on Details should open the multi-layer flow modal and close cleanly.',
  'TC-MLR-012': 'On Details, Actions -> Edit should open pre-filled Edit Leave Request (excluding current request in preview) and save via PATCH /801/update/.',
  'TC-MLR-013': 'On Details, Export PDF (GET /801/export/) and Cancel Request (Cancel + Confirm PATCH /801/cancel/) should work cleanly.',
  'TC-MLR-014': 'Completed Details (/802) without terms/docs should hide optional cards and Signatory Approvals, and Back should return to list.',
  'TC-MLR-V3-001': 'When no self-service leave requests exist, a clean empty state should render without crashing.',
  'TC-MLR-V3-002': 'HTTP 500 fetch/balance errors, HTTP 400 create/update errors, and network aborts should keep My Leave Requests crash-free.',
  'TC-MLR-V3-003': 'Loading spinners should appear while list, balance tab, and details API calls are pending and clear once loaded.',
  'TC-MLR-V3-004': 'Unauthenticated users accessing My Leave Requests should redirect to the Sign-In page.',
  'TC-MLR-V3-005': 'Users without view permission on My Leave Requests should see Access Denied and zero rows.',
  'TC-MLR-V3-006': 'Read-only users should see list and details while Apply for Leave, Export PDF, Edit, and Cancel remain hidden.',
  'TC-MLR-V3-007': 'Table card header should strictly display "Leave Requests" with exactly 1 visible table on My Requests tab.',
  'TC-MLR-V3-008': 'Apply for Leave should preserve typed Reason on HTTP 400 and prevent duplicate POST calls on slow submission.',
  'TC-MLR-V3-009': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve list, and Browser Back should return from Details.',
  'TC-MLR-V3-010': 'On all mobile and tablet screens (360px to 1024px), My Leave Requests should fit cleanly with zero horizontal overflow.',
  'TC-MLR-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, My Leave Requests should fit cleanly with zero horizontal overflow.',
  'TC-MLR-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, My Leave Requests should fit cleanly with zero horizontal overflow.',
  'TC-MLR-V3-013': 'Using My Leave Requests across tabs, filters, modals, and details should produce zero critical console or runtime errors.',
  // 06 Employee Encashment Management (TC-EE-*)
  'TC-EE-001': 'When opening Employee Encashment, the heading should appear, Filters should start minimized, and initial utils and fetch APIs should load.',
  'TC-EE-002': 'Company (*) filter should pre-select user company, support search, and reload records for company_id=2 when switched.',
  'TC-EE-003': 'Employee, Status, and Year filters should pass exact params, and Reset, collapsed chip (x), and Company switch cascade reset should work cleanly.',
  'TC-EE-004': 'Clicking Feature Audit History should open the modal, hit GET /model-history/, display change logs, and close cleanly.',
  'TC-EE-005': 'Create Encashment Request should load encashable metrics, compute live payout, enforce max days, dismiss cleanly, and submit POST /create/ -> Details.',
  'TC-EE-006': 'Create Encashment Request should lock inputs and disable submit when an employee is policy-ineligible.',
  'TC-EE-007': 'Employee Encashment table should render all 9 columns, Origin badges, working search, Page 2 pagination, and Rows per page 50.',
  'TC-EE-008': 'Row Actions should show View Details and Record Audit History (no Edit/Delete on list) and load GET /601/history/.',
  'TC-EE-009': 'Clicking a row should open Details (/601) showing Overview, Employee Information, and Remarks & Comments, and Back should return to list.',
  'TC-EE-010': 'On Details, Actions -> Edit should open pre-filled Edit Encashment modal, enforce max days, and save via PATCH /601/update/.',
  'TC-EE-011': 'On Details, Actions -> Submit should hit POST /601/submit/ and reload details cleanly.',
  'TC-EE-012': 'On Details, Record Audit History (GET /601/history/) and Cancel Request (Cancel + Confirm PATCH /601/cancel/) should work cleanly.',
  'TC-EE-013': 'Finalized Details (/602) should hide Edit, Submit, and Cancel and display "Employee Self-Service" origin.',
  'TC-EE-V3-001': 'When no encashment records exist, a clean empty state should render without crashing.',
  'TC-EE-V3-002': 'HTTP 500 fetch errors, HTTP 400 create/update errors, and network aborts should keep Employee Encashment crash-free.',
  'TC-EE-V3-003': 'Loading spinners should appear while list and details API calls are pending and clear once loaded.',
  'TC-EE-V3-004': 'Unauthenticated users accessing Employee Encashment should redirect to the Sign-In page.',
  'TC-EE-V3-005': 'Users without view permission on Employee Encashment should see Access Denied and zero rows.',
  'TC-EE-V3-006': 'Read-only users should see list and details while Create, Feature Audit History, Edit, Submit, and Cancel remain hidden.',
  'TC-EE-V3-007': 'Employee Encashment list should render exactly 1 visible table under the expected heading.',
  'TC-EE-V3-008': 'Create Encashment Request should preserve typed values on HTTP 400 and prevent duplicate POST calls on slow submission.',
  'TC-EE-V3-009': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve list, and Browser Back should return from Details.',
  'TC-EE-V3-010': 'On all mobile and tablet screens (360px to 1024px), Employee Encashment should fit cleanly with zero horizontal overflow.',
  'TC-EE-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, Employee Encashment should fit cleanly with zero horizontal overflow.',
  'TC-EE-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Employee Encashment should fit cleanly with zero horizontal overflow.',
  'TC-EE-V3-013': 'Using Employee Encashment across list, filters, modals, and details should produce zero critical console or runtime errors.',
  // 07 My Encashment Requests (TC-MER-*)
  'TC-MER-001': 'When opening My Encashment Requests, the heading, EncashableSummaryBanner (4 KPIs + Eligible badge), minimized Filters, and initial APIs should load cleanly.',
  'TC-MER-002': 'Ineligible encashable state should show "Policy Ineligible", open request alert link, Encashment Conditions list, and disable "Request Encashment".',
  'TC-MER-003': 'Status and Year filters should pass exact params, and Reset lifecycle and collapsed chip (x) clear should work cleanly.',
  'TC-MER-004': 'Request Leave Encashment should display policy context, compute live payout, enforce max days, dismiss cleanly, and submit POST /create/ -> Details.',
  'TC-MER-005': 'My Encashment Requests table should render all 8 columns, Origin badges, working search, Page 2 pagination, and Rows per page 50.',
  'TC-MER-006': 'Row Actions should show View Details only (no Edit/Delete on list) and open Details cleanly.',
  'TC-MER-007': 'Clicking a row should open Details (/901) showing Overview, Employee Information, and Employee Comments & Remarks, and Back should return to list.',
  'TC-MER-008': 'On Details, Actions -> Edit should open pre-filled Edit modal, enforce max days, and save via PATCH /901/update/.',
  'TC-MER-009': 'On Details, Actions -> Submit should hit POST /901/submit/ and reload details cleanly.',
  'TC-MER-010': 'On Details, Actions -> Cancel should abort on dismiss and hit PATCH /901/cancel/ on confirm.',
  'TC-MER-011': 'Finalized Details (/902) should hide Edit, Submit, and Cancel and display "HR Initiated" origin.',
  'TC-MER-V3-001': 'When no self-service encashment requests exist, a clean empty state should render without crashing.',
  'TC-MER-V3-002': 'HTTP 500 fetch/encashable errors, HTTP 400 create/update errors, and network aborts should keep My Encashment Requests crash-free.',
  'TC-MER-V3-003': 'Loading spinners should appear while banner, list, and details API calls are pending and clear once loaded.',
  'TC-MER-V3-004': 'Unauthenticated users accessing My Encashment Requests should redirect to the Sign-In page.',
  'TC-MER-V3-005': 'Users without view permission on My Encashment Requests should see Access Denied and zero rows.',
  'TC-MER-V3-006': 'Read-only users should see list and details while Request Encashment, Edit, Submit, and Cancel remain hidden.',
  'TC-MER-V3-007': 'My Encashment Requests list should render exactly 1 visible table under the expected heading.',
  'TC-MER-V3-008': 'Request Leave Encashment should preserve entered values on HTTP 400 and prevent duplicate POST calls on slow submission.',
  'TC-MER-V3-009': 'Applying a filter from Page 2 should reset to Page 1, Hard Reload should preserve list, and Browser Back should return from Details.',
  'TC-MER-V3-010': 'On all mobile and tablet screens (360px to 1024px), My Encashment Requests should fit cleanly with zero horizontal overflow.',
  'TC-MER-V3-011': 'On 12", 13", 14", 15", and 16" laptop screens, My Encashment Requests should fit cleanly with zero horizontal overflow.',
  'TC-MER-V3-012': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, My Encashment Requests should fit cleanly with zero horizontal overflow.',
  'TC-MER-V3-013': 'Using My Encashment Requests across banner, filters, modals, and details should produce zero critical console or runtime errors.',
  // 08 Leave Reports (TC-LR-*)
  'TC-LR-001': 'When opening Leave Reports, the heading, Report Catalogue (2 groups & 3 cards), and initial catalogue list and utils APIs should load.',
  'TC-LR-002': 'Selecting Leave Register should open the preview, render 7 KPIs, breakdowns, table, and note, and Back should return to catalogue.',
  'TC-LR-003': 'Selecting Leave Balance should render 7 balance KPIs, By Department breakdown, and Leave Balances table.',
  'TC-LR-004': 'Selecting Leave Liability should render 5 liability valuation KPIs, valuation table, and "How this is valued" note.',
  'TC-LR-005': 'Report Filters should start minimized inside ReportHub, expand on click, and pass Leave Type, Status, Location, and Employee Search query params.',
  'TC-LR-006': 'Removing a collapsed filter chip (x) and switching Company should reload filter options and preview for company_id=2.',
  'TC-LR-007': 'Server pagination should load Page 2 (page=2&page_size=25) and reset to Page 1 when a filter is changed.',
  'TC-LR-008': 'Download Excel should call GET /leave-register/excel/ and View PDF should call POST /api/pdf-preview cleanly.',
  'TC-LR-009': 'Changing the Year filter on Leave Balance should re-query preview API with year=2025.',
  'TC-LR-V3-001': 'When a report preview returns empty rows, "No records match the selected filters." should appear cleanly.',
  'TC-LR-V3-002': 'HTTP 500 on catalogue or preview and network aborts should keep Leave Reports crash-free.',
  'TC-LR-V3-003': 'Loading spinners should appear while catalogue and preview API calls are pending and clear once loaded.',
  'TC-LR-V3-004': 'Unauthenticated users accessing Leave Reports should redirect to the Sign-In page.',
  'TC-LR-V3-005': 'Users without view permission on Leave Reports should see Access Denied and zero report cards.',
  'TC-LR-V3-006': 'Read-only users without export permission should view previews while View PDF and Download Excel buttons stay hidden.',
  'TC-LR-V3-007': 'Hard Reload should preserve the active report preview and Browser Back should return cleanly to Report Catalogue.',
  'TC-LR-V3-008': 'On all mobile and tablet screens (360px to 1024px), Leave Reports should fit cleanly with zero horizontal overflow.',
  'TC-LR-V3-009': 'On 12", 13", 14", 15", and 16" laptop screens, Leave Reports should fit cleanly with zero horizontal overflow.',
  'TC-LR-V3-010': 'On 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K desktop monitors, Leave Reports should fit cleanly with zero horizontal overflow.',
  'TC-LR-V3-011': 'Navigating the Leave Reports catalogue and all 3 report previews should produce zero critical console or runtime errors.',
  // Hardened Edge Cases & Security Coverage across all 8 Leave Sub-Modules (30 additional tests)
  'TC-LP-015': 'Editing a Leave Policy should enforce Earned vs Special mutual exclusion, block max_earned_leave_balance === 0, and block whitespace-only Leave Type without calling PATCH.',
  'TC-LP-V3-015': 'Visiting an invalid Leave Policy ID (HTTP 404) or receiving a mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-LP-V3-016': 'Submitting XSS/Bengali/special-character Leave Policy inputs and 500+ char terms should stay safe with min="0" numeric bounds and zero script execution.',
  'TC-SL-V3-014': 'HTTP 400 on Signatory Layer Edit PATCH and HTTP 500 on Delete should keep the modal/page crash-free.',
  'TC-SL-V3-015': 'Visiting an invalid Signatory Layer ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-SL-V3-016': 'Typing XSS/quote/Bengali characters into Signatory Layers search should pass safely with zero script injection.',
  'TC-LB-V3-014': 'HTTP 400 on Leave Balance Edit PATCH should preserve typed values, and HTTP 500 on Carry Forward should stay crash-free.',
  'TC-LB-V3-015': 'Visiting an invalid Leave Balance ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-LB-V3-016': 'Typing XSS/quote/Bengali characters into Leave Balance search should pass safely with zero script injection.',
  'TC-ELM-016': 'Attaching supporting documents in Create & Edit Employee Leave modals should allow file removal and send multipart/form-data (FormData) requests.',
  'TC-ELM-017': 'When a leave range spans multiple years with a Year 2 shortfall, the Create Leave modal should display per-year day split ledgers, show the shortfall alert, and disable submission.',
  'TC-ELM-V3-014': 'HTTP 400 on Employee Leave Edit PATCH should preserve typed reason, and HTTP 500 on Cancel should stay crash-free.',
  'TC-ELM-V3-015': 'Visiting an invalid Employee Leave ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-ELM-V3-016': 'Submitting XSS/Bengali/500+ char Employee Leave reasons should stay safe with zero script execution.',
  'TC-MLR-015': 'When a leave policy disables backdated requests (allow_previous_date=false), past calendar days should be disabled while future dates remain submittable.',
  'TC-MLR-016': 'Attaching supporting documents in Apply for Leave & Edit Leave Request modals should allow file removal and submit multipart/form-data requests.',
  'TC-MLR-017': 'When a self-service leave range spans multiple years with a shortfall, Apply for Leave should display per-year split ledgers, show the blocking reason, and disable submission.',
  'TC-MLR-V3-014': 'HTTP 400 on My Leave Edit PATCH should preserve typed reason, and HTTP 500 on Cancel should stay crash-free.',
  'TC-MLR-V3-015': 'Visiting an invalid My Leave Request ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-MLR-V3-016': 'Submitting XSS/Bengali/500+ char self-service leave reasons should stay safe with zero script execution.',
  'TC-EE-V3-014': 'HTTP 400 on HR Encashment Edit PATCH should preserve typed remarks, and HTTP 500 on Submit or Cancel should stay crash-free.',
  'TC-EE-V3-015': 'Visiting an invalid HR Encashment ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-EE-V3-016': 'Submitting XSS/Bengali/500+ char HR Encashment remarks should stay safe with zero script execution.',
  'TC-MER-012': 'When annual encashment quota is exhausted (requests_remaining=0) or max_encashable_days=0, the banner should show Policy Ineligible and disable Request Encashment.',
  'TC-MER-V3-014': 'HTTP 400 on My Encashment Edit PATCH should preserve typed remarks, and HTTP 500 on Submit or Cancel should stay crash-free.',
  'TC-MER-V3-015': 'Visiting an invalid My Encashment ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-MER-V3-016': 'Submitting XSS/Bengali/500+ char self-service encashment remarks should stay safe with zero script execution.',
  'TC-LR-V3-012': 'Visiting an invalid report slug or receiving HTTP 500 on Excel export should degrade gracefully without crashing.',
  'TC-LR-V3-013': 'Encountering mid-session HTTP 401 expiry during Leave Reports preview refresh should degrade gracefully without crashing.',
  'TC-LR-V3-014': 'Typing XSS/quote/Bengali characters into Leave Reports Employee Search should pass safely with zero script injection.',
};

function buildPlainLanguageResults(testId, cleanDesc, fullError) {
  const errText = (fullError || '').trim();
  const cleanTitle = cleanDesc.replace(/\s*\[Checklist[^\]]*\]/gi, '').trim();
  const expectedResult =
    PLAIN_EXPECTED_BY_TEST_ID[testId] ||
    `The feature should work as expected: ${cleanTitle.charAt(0).toLowerCase()}${cleanTitle.slice(1)}.`;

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

  const unexpectedApiMatch = errText.match(/unexpected\/wrong Leave API[^:]*:\s*([^\n]+)/i);
  if (unexpectedApiMatch) {
    return {
      expectedResult,
      actualResult: `The page sent a request to an unexpected or wrong backend address (${unexpectedApiMatch[1].trim()}).`,
    };
  }

  if (/Expected (GET|POST|PATCH|PUT|DELETE)/i.test(errText)) {
    const apiAction = errText.match(/Expected\s+(GET|POST|PATCH|PUT|DELETE)\s+([^\n]+)/i);
    return {
      expectedResult,
      actualResult: apiAction
        ? `The action was performed on screen, but the page did not send the expected request (${apiAction[1]} ${apiAction[2].trim()}).`
        : 'The action was performed on screen, but the expected server request was never sent.',
    };
  }

  if (/intercepts pointer events/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'Tried to click a button or menu item on screen, but another element or closed drawer blocked the click.',
    };
  }

  const notContainMatch = errText.match(/Expected substring:\s*not\s*"([^"]+)"/i);
  if (notContainMatch) {
    return {
      expectedResult,
      actualResult: `Expected "${notContainMatch[1]}" to clear or disappear from the screen, but it was still showing.`,
    };
  }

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

  if (/toHaveURL/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'The page did not navigate to the expected screen after the action.',
    };
  }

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

  const deviceOverflowMatch = errText.match(/Responsive horizontal overflow on ([^:\n]+):\s*([^\n]+)/i);
  if (deviceOverflowMatch) {
    return {
      expectedResult,
      actualResult: `The page did not fit cleanly on ${deviceOverflowMatch[1].trim()} and overflowed horizontally by ${deviceOverflowMatch[2].trim()}.`,
    };
  }

  if (/Test timeout of \d+ms exceeded/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'The expected screen element or response never appeared in time, so the action timed out.',
    };
  }

  if (/toBeVisible/i.test(errText)) {
    const labelMatch = errText.match(
      /getByText\('([^']+)'\)|getByText\("([^"]+)"\)|hasText:\s*\/\\b([^\\]+)\\b\/i|hasText:\s*'([^']+)'|name:\s*\/([^/]+)\/i/i
    );
    const itemName = labelMatch
      ? labelMatch[1] || labelMatch[2] || labelMatch[3] || labelMatch[4] || labelMatch[5]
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
    folder: '01_leave_policy',
    fileMatch: 'leave_policy',
    title: 'Leave Policy',
    bugPrefix: 'BUG-Leave - Leave Policy',
    reportFile: 'BUG-Report-Leave - Leave Policy.md',
  },
  {
    folder: '02_signatory_layers',
    fileMatch: 'signatory_layers',
    title: 'Signatory Layers',
    bugPrefix: 'BUG-Leave - Signatory Layers',
    reportFile: 'BUG-Report-Leave - Signatory Layers.md',
  },
  {
    folder: '03_leave_balance',
    fileMatch: 'leave_balance',
    title: 'Leave Balance',
    bugPrefix: 'BUG-Leave - Leave Balance',
    reportFile: 'BUG-Report-Leave - Leave Balance.md',
  },
  {
    folder: '04_employee_leave_management',
    fileMatch: 'employee_leave_management',
    title: 'Employee Leave Management',
    bugPrefix: 'BUG-Leave - Employee Leave Management',
    reportFile: 'BUG-Report-Leave - Employee Leave Management.md',
  },
  {
    folder: '05_my_leave_requests',
    fileMatch: 'my_leave_requests',
    title: 'My Leave Requests',
    bugPrefix: 'BUG-Leave - My Leave Requests',
    reportFile: 'BUG-Report-Leave - My Leave Requests.md',
  },
  {
    folder: '06_employee_encashment',
    fileMatch: 'employee_encashment',
    title: 'Employee Encashment Management',
    bugPrefix: 'BUG-Leave - Employee Encashment',
    reportFile: 'BUG-Report-Leave - Employee Encashment.md',
  },
  {
    folder: '07_my_encashment_requests',
    fileMatch: 'my_encashment_requests',
    title: 'My Encashment Requests',
    bugPrefix: 'BUG-Leave - My Encashment Requests',
    reportFile: 'BUG-Report-Leave - My Encashment Requests.md',
  },
  {
    folder: '08_leave_reports',
    fileMatch: 'leave_reports',
    title: 'Leave Reports',
    bugPrefix: 'BUG-Leave - Leave Reports',
    reportFile: 'BUG-Report-Leave - Leave Reports.md',
  },
];

// Document #2: Auto-update per-submodule Latest Bug Report with THAT sub-module's OWN exact counts
SUBMODULE_BUG_REPORTS.forEach((mod) => {
  const modDir = path.join(__dirname, mod.folder);
  if (!fs.existsSync(modDir)) return;

  const modTests = allExecutedTests.filter(
    (t) => t.fullFile.toLowerCase().includes(`/${mod.folder.toLowerCase()}/`) || t.file.toLowerCase().includes(mod.fileMatch)
  );
  const isIncluded =
    modTests.length > 0 ||
    (!featureFilter && total === 0) ||
    featureFilter.includes(mod.folder) ||
    featureFilter.toLowerCase().includes(mod.fileMatch);
  if (!isIncluded) return;

  const reportPath = path.join(modDir, mod.reportFile);
  const modFailures = failures.filter(
    (f) =>
      (f.fullFile || '').toLowerCase().includes(`/${mod.folder.toLowerCase()}/`) ||
      f.file.toLowerCase().includes(mod.fileMatch) ||
      f.file === 'global'
  );

  const modTotal = modTests.length > 0 ? modTests.length : modFailures.length;
  const modPassed = modTests.filter((t) => t.outcome === 'passed').length;
  const modSkipped = modTests.filter((t) => t.outcome === 'skipped').length;
  const modFailed = modTests.length > 0 ? modTests.filter((t) => t.outcome === 'failed').length : modFailures.length;
  const modPassRate = modTotal > 0 ? `${((modPassed / modTotal) * 100).toFixed(1)}%` : '0.0%';

  const localSerialByGlobal = new Map();
  modTests.forEach((t, idx) => localSerialByGlobal.set(t.globalSerial, idx + 1));

  let bugDoc = `# Bug Report — Leave Management (${mod.title})\n\n`;
  bugDoc += `**Batch / Run ID:** \`${recordedBatchId ? `${recordedBatchId} / ` : ''}${runId}\`  \n`;
  bugDoc += `**Run Date & Time:** \`${batchTimestamp}\`  \n`;
  bugDoc += `**Tested Target URL:** \`${targetUrl}\`  \n`;
  bugDoc += `**Sub-Module:** \`Leave Management → ${mod.title}\` (\`${mod.folder}\`)  \n`;
  bugDoc += `**Summary (Latest Run):** ${modTotal} Total Tests | **${modPassed} Passed** | **${modFailed} Failed** | **${modSkipped} Skipped** | **Pass Rate: ${modPassRate}**  \n\n`;
  bugDoc += `---\n\n`;

  if (modFailures.length === 0) {
    bugDoc += `## Status: ✅ No Bugs Found\n\n`;
    bugDoc += `All ${modTotal} executed ${mod.title} tests passed cleanly on \`${targetUrl}\` with zero UI or API-contract failures.\n`;
  } else {
    bugDoc += `## Bug List (Latest Run — ${modFailed} of ${modTotal} Failed)\n\n`;
    modFailures.forEach((f, idx) => {
      const localSerial = localSerialByGlobal.get(f.testSerial) || f.testSerial || idx + 1;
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
