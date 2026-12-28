/**
 * Employee Offboarding Test Runner & 2-Document Report Generator
 *
 * Executes the Employee Offboarding Playwright test suite and automatically updates:
 *   1. reports/report_timewise_summary.md
 *      — Single-timestamp historical batch log (Module & Sub-Module pass/fail/skip/rate,
 *        Old vs. New efficiency delta, and Failed Test Cases with Test ID, Module & Sub-Module).
 *   2. tests/hrm-ui-functional/offboarding/<sub_module>/BUG_REPORT.md
 *      — Latest test result view for each executed sub-module with its own exact totals & plain-English bugs.
 *
 * Usage:
 *   node runner.js
 *   node runner.js --url=http://localhost:3001
 *   node runner.js --feature=01_resignation_policy
 *   node runner.js --url=http://localhost:3001 --note="Offboarding baseline" --workers=1
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  recordBatchFromPlaywrightJson,
  formatLocalTimestamp,
} = require('../../hrm-shared/reporting/timewise_report_generator');

const JSON_RESULTS_PATH = path.join(__dirname, 'playwright-results.json');

if (fs.existsSync(JSON_RESULTS_PATH)) {
  try {
    fs.unlinkSync(JSON_RESULTS_PATH);
  } catch (e) {}
}

// Parse CLI args
const args = process.argv.slice(2);
let targetUrl = require('../../hrm-shared/network/targets').baseUrl();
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
console.log('🚀 Running Employee Offboarding Frontend Automation Suite');
console.log(`🌐 Target System: ${targetUrl}`);
console.log(`📂 Feature Scope: ${featureFilter || 'All 5 Employee Offboarding Features (01-05)'}`);
console.log('====================================================\n');

const UNIFIED_ALL_SPECS = [
  'tests/hrm-ui-functional/offboarding/01_resignation_policy/resignation_policy.spec.js',
  'tests/hrm-ui-functional/offboarding/02_termination_policy/termination_policy.spec.js',
  'tests/hrm-ui-functional/offboarding/03_employee_resignation_management/employee_resignation_management.spec.js',
  'tests/hrm-ui-functional/offboarding/04_my_resignation_requests/my_resignation_requests.spec.js',
  'tests/hrm-ui-functional/offboarding/05_employee_termination_management/employee_termination_management.spec.js',
].filter((rel) => fs.existsSync(path.resolve(__dirname, '../../..', rel)));

let testTargets = UNIFIED_ALL_SPECS;
if (featureFilter) {
  const normalizedFilter = featureFilter.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (normalizedFilter.endsWith('.spec.js')) {
    testTargets = [`tests/hrm-ui-functional/offboarding/${normalizedFilter}`];
  } else {
    const matchedUnified = UNIFIED_ALL_SPECS.filter((s) => s.includes(`/${normalizedFilter}/`));
    testTargets = matchedUnified.length > 0 ? matchedUnified : [`tests/hrm-ui-functional/offboarding/${normalizedFilter}`];
  }
}

if (testTargets.length === 0) {
  console.error('❌ No Employee Offboarding spec files found to execute.');
  process.exit(1);
}

const startTime = new Date();
const batchTimestamp = formatLocalTimestamp(startTime);
const runId = `RUN-${Date.now().toString().slice(-6)}`;

const playwrightCli = path.resolve(__dirname, '../../../node_modules/@playwright/test/cli.js');
const env = {
  ...process.env,
  E2E_BASE_URL: targetUrl,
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
  '--reporter=./tests/hrm-ui-functional/attendance/helpers/clean_list_reporter.js,json',
];

const result = spawnSync(process.execPath, playwrightArgs, {
  cwd: path.resolve(__dirname, '../../..'),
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

// Document #1: Record Single-Timestamp Time-Wise Batch Summary
let recordedBatchId = '';
try {
  if (parsedJsonOutput && total > 0) {
    const { batch, summaryMdPath } = recordBatchFromPlaywrightJson({
      jsonOutput: parsedJsonOutput,
      targetUrl,
      scope: featureFilter || 'Employee Offboarding (All 5 Sub-Modules: 01 to 05)',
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

// Plain-English Expected Results for every Employee Offboarding test
const PLAIN_EXPECTED_BY_TEST_ID = {
  // 01 Resignation Policy (TC-RP-*)
  'TC-RP-001': 'Opening Resignation Policy should show the "Resignation Policy" heading, keep Filters minimized by default, and load initial utils and policy list APIs.',
  'TC-RP-002': 'The Company (*) filter should pre-select the active company, search companies, and fetch Company 2 resignation policies when switched.',
  'TC-RP-003': 'Clicking Feature Audit History should open the audit modal, hit GET /model-history/, exercise Search & Reset controls, and close cleanly.',
  'TC-RP-004': 'Create Resignation Policy modal should mark mandatory (*) vs optional fields, enforce keyboard focus, block empty/whitespace submissions, and dismiss cleanly via Cancel, Esc, and (x).',
  'TC-RP-005': 'Create Resignation Policy should accept 0 notice days, block negative notice days, and submit an exact POST /create/ payload (sending null for blank description).',
  'TC-RP-006': 'The Resignation Policies table should show total count (25 records), all 6 columns, Notice Period & Linked Resignations badges, debounced Search, Page 2, and Rows-per-page 50.',
  'TC-RP-007': 'Opening a Resignation Policy record should display its specifications & notes cleanly (Details modal on Old or Details page on New) with accurate notice duration and linked count.',
  'TC-RP-008': 'Editing a Resignation Policy should pre-fill existing values and submit updated fields via PATCH /101/update/.',
  'TC-RP-009': 'Record Audit History should fetch GET /101/history/ with Expand/Collapse/Refresh controls, and Delete should abort on Cancel and call DELETE /101/delete/ on Confirm.',
  'TC-RP-010': 'Zero-linked policy without description (id=103) should display 0 linked resignations and a clean empty-notes fallback without crashing.',
  'TC-RP-V3-001': 'An empty Resignation Policies list should render a clean empty-state message without crashing.',
  'TC-RP-V3-002': 'HTTP 500 on fetch, HTTP 400 on create, and aborted network requests should degrade safely with no white screen.',
  'TC-RP-V3-003': 'Loading spinners or skeletons should appear while list/detail API calls are pending and disappear once resolved.',
  'TC-RP-V3-004': 'An unauthenticated user accessing Resignation Policy should be redirected to /auth/sign-in.',
  'TC-RP-V3-005': 'A user without company-resignation-policy-settings view permission should see Access Denied and zero table rows.',
  'TC-RP-V3-006': 'A read-only user (view=true only) should see the list while Create, Feature Audit History, Edit, and Delete controls remain hidden.',
  'TC-RP-V3-007': 'The Resignation Policy page should render a single visible table card with a valid title.',
  'TC-RP-V3-008': 'Create Resignation Policy should preserve typed values on HTTP 400 and prevent duplicate POST calls under slow submit double-clicking.',
  'TC-RP-V3-009': 'Searching should reset Page 2 to Page 1, Hard Reload should preserve the list, and Edit -> Cancel -> Create should have zero stale state.',
  'TC-RP-V3-010': 'Resignation Policy should have zero horizontal overflow across Mobile and Tablet screens (360px to 1024px).',
  'TC-RP-V3-011': 'Resignation Policy should have zero horizontal overflow across 12" to 16" Laptop screens.',
  'TC-RP-V3-012': 'Resignation Policy should have zero horizontal overflow across 24" FHD to 32" 4K Desktop Monitors.',
  'TC-RP-V3-013': 'Zero critical console or runtime errors should occur across Resignation Policy list, modal, and detail flows.',
  'TC-RP-V3-014': 'HTTP 400 on Edit PATCH /101/update/ should preserve typed input, and HTTP 500 on Delete should stay crash-free.',
  'TC-RP-V3-015': 'Invalid detail ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry should degrade safely without crashing.',
  'TC-RP-V3-016': 'XSS payloads, Bengali Unicode, quotes, and boundary notice days/descriptions should execute safely with zero script injection.',

  // 02 Termination Policy (TC-TP-*)
  'TC-TP-001': 'Opening Termination Policy should display the "Termination Policy" heading, keep Filters minimized by default, and load initial utils and policy list APIs.',
  'TC-TP-002': 'The Company (*) filter should pre-select the user company, search companies, and load Company 2 termination policies when switched.',
  'TC-TP-003': 'Feature Audit History should open the modal, call GET /model-history/, exercise Search & Reset controls, and close cleanly.',
  'TC-TP-004': 'Create Termination Policy modal should mark mandatory (*) vs optional fields, verify keyboard focus, block empty/whitespace submissions, and dismiss via Cancel, Esc, and (x).',
  'TC-TP-005': 'Create Termination Policy should validate notice period bounds (0 allowed, negative blocked), submit exact POST /create/ payload, and redirect to Details (/205).',
  'TC-TP-006': 'The Termination Policies table should render all expected columns (including Created At parity), badges, debounced Search, Page 2, Rows-per-page 50, and Row Actions.',
  'TC-TP-007': 'Clicking a Termination Policy row should navigate to Details (/201), render Policy Specifications and Notes/Description, and return to list via Back.',
  'TC-TP-008': 'Details page Actions -> Edit should open pre-filled Edit Termination Policy and save updated fields via PATCH /201/update/.',
  'TC-TP-009': 'Details page Actions -> Record Audit History (GET /201/history/) and Delete (Cancel aborts, Confirm calls DELETE /201/delete/ and returns to list) should work cleanly.',
  'TC-TP-010': 'Zero-day Immediate Dismissal policy (/202) with blank description should display 0 Days and clean empty description fallback.',
  'TC-TP-V3-001': 'An empty Termination Policies list should render a clean empty-state message without crashing.',
  'TC-TP-V3-002': 'HTTP 500 on fetch, HTTP 400 on create, and network abort should stay crash-free.',
  'TC-TP-V3-003': 'Loading spinners or skeletons should appear while list and details API calls are pending and clear once loaded.',
  'TC-TP-V3-004': 'An unauthenticated user accessing Termination Policy should redirect to /auth/sign-in.',
  'TC-TP-V3-005': 'A user without company-termination-policy-settings view permission should see Access Denied and zero rows.',
  'TC-TP-V3-006': 'A read-only user (view=true only) should see list & details while Create, Feature Audit History, Edit, and Delete stay hidden.',
  'TC-TP-V3-007': 'Termination Policy list should render a single visible table card cleanly.',
  'TC-TP-V3-008': 'Create Termination Policy should preserve typed values on HTTP 400 and prevent duplicate POST calls under double-click.',
  'TC-TP-V3-009': 'Search resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit -> Create has zero stale state.',
  'TC-TP-V3-010': 'Termination Policy should have zero horizontal overflow across Mobile and Tablet viewports (360px to 1024px).',
  'TC-TP-V3-011': 'Termination Policy should have zero horizontal overflow across 12" to 16" Laptop screens.',
  'TC-TP-V3-012': 'Termination Policy should have zero horizontal overflow across 24" FHD to 32" 4K Desktop Monitors.',
  'TC-TP-V3-013': 'Zero critical console or runtime errors should occur across Termination Policy list, modals, and details flows.',
  'TC-TP-V3-014': 'HTTP 400 on Edit PATCH /201/update/ should preserve typed input, and HTTP 500 on Delete should stay crash-free.',
  'TC-TP-V3-015': 'Invalid Termination Policy ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry should degrade cleanly without infinite spinner or crash.',
  'TC-TP-V3-016': 'XSS payloads, Bengali Unicode, quotes, and boundary text should submit safely with zero script injection.',

  // 03 Employee Resignation Management (TC-ERM-*)
  'TC-ERM-001': 'Opening Employee Resignation Management should display the heading, keep Filters minimized by default, and load initial utils and resignation list APIs.',
  'TC-ERM-002': 'Company (*) filter should pre-select the user company, search companies, and fetch Company 2 resignations on switch.',
  'TC-ERM-003': 'Employee, Notice Period Policy/Type, and Status filters should pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset should work cleanly.',
  'TC-ERM-004': 'Feature Audit History should open the modal, hit GET /model-history/, exercise Search & Reset controls, and close cleanly.',
  'TC-ERM-005': 'Create Resignation modal should mark mandatory (*) vs optional fields, verify keyboard focus, block empty submit, calculate live Last Working Day & Exit Date, and dismiss cleanly.',
  'TC-ERM-006': 'Create Resignation modal should enforce conditional "Other" Reason Details and "Payment in Lieu" currency amount, upload a Resignation Letter via multipart FormData POST /create/, and redirect to Details.',
  'TC-ERM-007': 'The Resignation Requests table should display all 8 columns (#, Employee, Reason, Notice Type, Submission Date, Last Working Day, Status, Actions), Search API, Page 2, Rows-per-page 50, and Row Actions.',
  'TC-ERM-008': 'Clicking a resignation row should open Details (/301) showing Employee Profile, Resignation Terms & Timeline, Payment in Lieu, Statement & Comments, Letter download button, and Back navigation.',
  'TC-ERM-009': 'Details page Actions -> Edit should open pre-filled Edit Resignation modal, allow updating reason/comments/letter, and submit multipart PATCH /301/update/.',
  'TC-ERM-010': 'Details page Submit workflow should cancel cleanly on dismiss and call POST /301/submit/ on confirmation.',
  'TC-ERM-011': 'Details page Cancel workflow should cancel cleanly on dismiss and call PATCH /301/cancel/ on confirmation (and forward any required cancel reason cleanly).',
  'TC-ERM-012': 'Details page Signatory Approvals modal should open the multi-layer approval flow, require a comment for Reject & Override Reject, and hit Approve, Reject, Override Approve, and Override Reject endpoints.',
  'TC-ERM-013': 'Details page Record Audit History should hit GET /301/history/, and finalized record (/302 with can_edit/can_submit/can_cancel=false) should hide all workflow mutation buttons.',
  'TC-ERM-V3-001': 'An empty Resignation Requests list should render a clean empty-state message without crashing.',
  'TC-ERM-V3-002': 'HTTP 500 on fetch, HTTP 400 on create, and network abort should stay crash-free.',
  'TC-ERM-V3-003': 'Loading spinners or skeletons should appear while list and details API calls are pending and clear once resolved.',
  'TC-ERM-V3-004': 'An unauthenticated user accessing Employee Resignation Management should redirect to /auth/sign-in.',
  'TC-ERM-V3-005': 'A user without employee-resignation-management view permission should see Access Denied and zero rows.',
  'TC-ERM-V3-006': 'A read-only user (view=true only) should view list & details while Create, Audit History, Edit, Submit, and Cancel remain hidden.',
  'TC-ERM-V3-007': 'Employee Resignation Management list should render a single visible table cleanly.',
  'TC-ERM-V3-008': 'Create Resignation modal should preserve entered comments on HTTP 400 and prevent duplicate POST calls on slow submit.',
  'TC-ERM-V3-009': 'Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit -> Create has zero stale state.',
  'TC-ERM-V3-010': 'Employee Resignation Management should have zero horizontal overflow across Mobile and Tablet screens (360px to 1024px).',
  'TC-ERM-V3-011': 'Employee Resignation Management should have zero horizontal overflow across 12" to 16" Laptop screens.',
  'TC-ERM-V3-012': 'Employee Resignation Management should have zero horizontal overflow across 24" FHD to 32" 4K Desktop Monitors.',
  'TC-ERM-V3-013': 'Zero critical console or runtime errors should occur across Employee Resignation Management list, filters, modals, and details.',
  'TC-ERM-V3-014': 'HTTP 400 on Edit PATCH /301/update/ should preserve typed comments, and HTTP 500 on Submit/Cancel should stay crash-free.',
  'TC-ERM-V3-015': 'Invalid Resignation ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-ERM-V3-016': 'XSS payloads, Bengali Unicode, quotes, and long remarks should submit safely with zero script injection.',

  // 04 My Resignation Requests (TC-MRR-*)
  'TC-MRR-001': 'Opening My Resignation Requests should display the heading, keep Status Filter minimized (with NO Company filter or Audit History button), and hit GET /utils/ + GET /fetch/.',
  'TC-MRR-002': 'Status filter should pass exact status query param; Reset and collapsed chip (x) should clear the filter cleanly.',
  'TC-MRR-003': 'Create My Resignation Request modal should verify mandatory (*) vs optional fields, keyboard focus, empty submit block, live calculated Last Working Day, and clean dismiss via Cancel, Esc, and (x).',
  'TC-MRR-004': 'Self-service Create Resignation modal should lock Notice Period (Days) as read-only/disabled per company policy and block past dates (min=today).',
  'TC-MRR-005': 'Create My Resignation Request should validate "Other" Reason Details & "Payment in Lieu" amount, upload Resignation Letter via multipart POST /create/ (without employee/company), and redirect to Details.',
  'TC-MRR-006': 'My Resignation Requests table should display all 7 columns (#, Reason, Notice Type, Submission Date, Last Working Day, Status, Actions), Page 2, Rows-per-page 50, and Row Action View Details only.',
  'TC-MRR-007': 'Clicking a request row should open Details (/401), render Resignation Terms & Timeline, Statement & Comments, Letter download, Signatory Approvals modal, and Back navigation.',
  'TC-MRR-008': 'Details page Edit should open pre-filled Edit My Resignation Request modal, keep Notice Period (Days) policy-locked & past dates blocked, and submit multipart PATCH /401/update/.',
  'TC-MRR-009': 'Details page Submit (POST /401/submit/) and Cancel (PATCH /401/cancel/) workflows should cancel on dismiss and execute cleanly on confirmation.',
  'TC-MRR-010': 'Finalized Details (/402 with can_edit/can_submit/can_cancel=false) should hide Edit, Submit, and Cancel actions cleanly.',
  'TC-MRR-V3-001': 'An empty My Resignation Requests list should render a clean empty-state message without crashing.',
  'TC-MRR-V3-002': 'HTTP 500 on fetch, HTTP 400 on create, and network abort should stay crash-free.',
  'TC-MRR-V3-003': 'Loading spinners or skeletons should appear while list and details API calls are pending and clear once resolved.',
  'TC-MRR-V3-004': 'An unauthenticated user accessing My Resignation Requests should redirect to /auth/sign-in.',
  'TC-MRR-V3-005': 'A user without employee-resignation-request view permission should see Access Denied and zero rows.',
  'TC-MRR-V3-006': 'A read-only user (employee-resignation-request: view=true only) should view list & details while Create, Edit, Submit, and Cancel remain hidden.',
  'TC-MRR-V3-007': 'My Resignation Requests list should render a single visible table cleanly.',
  'TC-MRR-V3-008': 'Create modal should preserve typed comments on HTTP 400 and prevent duplicate POST calls under slow submit.',
  'TC-MRR-V3-009': 'Status filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit -> Create has zero stale state.',
  'TC-MRR-V3-010': 'My Resignation Requests should have zero horizontal overflow across Mobile and Tablet screens (360px to 1024px).',
  'TC-MRR-V3-011': 'My Resignation Requests should have zero horizontal overflow across 12" to 16" Laptop screens.',
  'TC-MRR-V3-012': 'My Resignation Requests should have zero horizontal overflow across 24" FHD to 32" 4K Desktop Monitors.',
  'TC-MRR-V3-013': 'Zero critical console or runtime errors should occur across My Resignation Requests list, filters, modals, and details.',
  'TC-MRR-V3-014': 'HTTP 400 on Edit PATCH /401/update/ should preserve typed remarks, and HTTP 500 on Submit/Cancel should stay crash-free.',
  'TC-MRR-V3-015': 'Invalid Request ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry should degrade gracefully without infinite spinner or crash.',
  'TC-MRR-V3-016': 'XSS payloads, Bengali Unicode, quotes, and boundary remarks should submit safely with zero script injection.',

  // 05 Employee Termination Management (TC-ETM-*)
  'TC-ETM-001': 'Opening Employee Termination Management should display the heading, keep Filters minimized by default, and load initial utils and termination list APIs.',
  'TC-ETM-002': 'Company (*) filter should pre-select the user company, search companies, and fetch Company 2 terminations on switch.',
  'TC-ETM-003': 'Employee, Termination Type, Reason, Notice Policy/Type, and Status filters should pass exact query params; Reset, collapsed chip (x), and Company cascade reset should work cleanly.',
  'TC-ETM-004': 'Feature Audit History should open the modal, hit GET /model-history/, exercise Search & Reset controls, and close cleanly.',
  'TC-ETM-005': 'Create Termination modal should check mandatory (*) vs optional fields, keyboard focus, block empty submit, calculate live Last Working Day & Exit Date, and dismiss cleanly.',
  'TC-ETM-006': 'Create Termination modal should submit a standard Company-Initiated Termination with dual multipart file uploads (termination_letter + supporting_documents) via POST /create/ -> Details.',
  'TC-ETM-007': 'Create Termination modal should enforce Mutual Agreement rules (requiring positive Settlement Amount AND Employee Mutual Agreement checkbox) plus "Other" Reason Details before allowing POST /create/.',
  'TC-ETM-008': 'The Termination Records table should render all 10 columns (#, Employee, Termination Type, Reason, Initiated By, Initiation Date, Notice Type, Last Working Day, Status, Actions), Search API, Page 2, Rows-per-page 50, and Row Actions.',
  'TC-ETM-009': 'Clicking a termination row should open Details (/501) rendering all 4 cards (Employee Profile, Termination Terms & Timeline, Financial & Agreement Overview, Statement/Comments & Dual Documents) and Back navigation.',
  'TC-ETM-010': 'Details page Actions -> Edit should open pre-filled Edit Termination Record modal, update fields & files, and submit multipart PATCH /501/update/.',
  'TC-ETM-011': 'Details page Submit (POST /501/submit/) and Cancel (PATCH /501/cancel/) workflows should cancel on dismiss and execute cleanly on confirmation.',
  'TC-ETM-012': 'Details page Signatory Approvals modal should open multi-layer flow, require comments for Reject & Override Reject, and hit Approve, Reject, Override Approve, and Override Reject endpoints.',
  'TC-ETM-013': 'Details page Record Audit History should hit GET /501/history/, and finalized record (/502 with can_edit/can_submit/can_cancel=false) should hide mutation buttons.',
  'TC-ETM-V3-001': 'An empty Termination Records list should render a clean empty-state message without crashing.',
  'TC-ETM-V3-002': 'HTTP 500 on fetch, HTTP 400 on create, and network abort should stay crash-free.',
  'TC-ETM-V3-003': 'Loading spinners or skeletons should appear while list and details API calls are pending and clear once resolved.',
  'TC-ETM-V3-004': 'An unauthenticated user accessing Employee Termination Management should redirect to /auth/sign-in.',
  'TC-ETM-V3-005': 'A user without employee-termination-management view permission should see Access Denied and zero rows.',
  'TC-ETM-V3-006': 'A read-only user (view=true only) should view list & details while Create, Audit History, Edit, Submit, and Cancel stay hidden.',
  'TC-ETM-V3-007': 'Employee Termination Management list should render a single visible table cleanly.',
  'TC-ETM-V3-008': 'Create Termination modal should preserve typed comments on HTTP 400 and prevent duplicate POST calls on slow submit.',
  'TC-ETM-V3-009': 'Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit -> Create has zero stale state.',
  'TC-ETM-V3-010': 'Employee Termination Management should have zero horizontal overflow across Mobile and Tablet screens (360px to 1024px).',
  'TC-ETM-V3-011': 'Employee Termination Management should have zero horizontal overflow across 12" to 16" Laptop screens.',
  'TC-ETM-V3-012': 'Employee Termination Management should have zero horizontal overflow across 24" FHD to 32" 4K Desktop Monitors.',
  'TC-ETM-V3-013': 'Zero critical console or runtime errors should occur across Employee Termination Management list, filters, modals, and details.',
  'TC-ETM-V3-014': 'HTTP 400 on Edit PATCH /501/update/ should preserve typed remarks, and HTTP 500 on Submit/Cancel should stay crash-free.',
  'TC-ETM-V3-015': 'Invalid Termination ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry should degrade gracefully without crashing.',
  'TC-ETM-V3-016': 'XSS payloads, Bengali Unicode, quotes, and boundary remarks should submit safely with zero script injection.',
};

function buildPlainLanguageResults(testId, cleanDesc, rawError) {
  const errText = String(rawError || '').trim();
  const expectedResult =
    PLAIN_EXPECTED_BY_TEST_ID[testId] ||
    (cleanDesc ? `${cleanDesc.replace(/\s*\[Checklist[^\]]*\]\s*$/i, '').trim()}.` : 'The feature should work as expected.');

  const expectedSub = errText.match(/Expected substring:\s*"([^"]+)"/i);
  const receivedStr = errText.match(/Received string:\s*"([^"]*)"/i);
  if (expectedSub && receivedStr) {
    return {
      expectedResult,
      actualResult: `The page showed "${receivedStr[1].slice(0, 140)}" instead of "${expectedSub[1]}".`,
    };
  }

  const colMatch = errText.match(/Expected (?:details table |)column "([^"]+)"/i);
  if (colMatch) {
    return {
      expectedResult,
      actualResult: `The "${colMatch[1]}" column was missing from the table header.`,
    };
  }

  if (/toBeDisabled/i.test(errText)) {
    return {
      expectedResult,
      actualResult: 'A field or button stayed editable/active when it should have been locked/disabled.',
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
      actualResult: 'The expected screen element or API response never appeared in time, so the test timed out.',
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

  const firstCleanLine = errText.split('\n')[0].replace(/^Error:\s*/i, '').trim();
  return {
    expectedResult,
    actualResult: firstCleanLine
      ? `The step did not work as expected (${firstCleanLine}).`
      : 'The page did not behave as expected during this check.',
  };
}

const SUBMODULE_BUG_REPORTS = [
  {
    folder: '01_resignation_policy',
    fileMatch: 'resignation_policy',
    title: 'Resignation Policy',
    bugPrefix: 'BUG-Offboarding - Resignation Policy',
    reportFile: 'BUG_REPORT.md',
  },
  {
    folder: '02_termination_policy',
    fileMatch: 'termination_policy',
    title: 'Termination Policy',
    bugPrefix: 'BUG-Offboarding - Termination Policy',
    reportFile: 'BUG_REPORT.md',
  },
  {
    folder: '03_employee_resignation_management',
    fileMatch: 'employee_resignation_management',
    title: 'Employee Resignation Management',
    bugPrefix: 'BUG-Offboarding - Employee Resignation Management',
    reportFile: 'BUG_REPORT.md',
  },
  {
    folder: '04_my_resignation_requests',
    fileMatch: 'my_resignation_requests',
    title: 'My Resignation Requests',
    bugPrefix: 'BUG-Offboarding - My Resignation Requests',
    reportFile: 'BUG_REPORT.md',
  },
  {
    folder: '05_employee_termination_management',
    fileMatch: 'employee_termination_management',
    title: 'Employee Termination Management',
    bugPrefix: 'BUG-Offboarding - Employee Termination Management',
    reportFile: 'BUG_REPORT.md',
  },
];

// Document #2: Auto-update per-submodule Latest Bug Report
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

  let bugDoc = `# Bug Report — Employee Offboarding (${mod.title})\n\n`;
  bugDoc += `**Batch / Run ID:** \`${recordedBatchId ? `${recordedBatchId} / ` : ''}${runId}\`  \n`;
  bugDoc += `**Run Date & Time:** \`${batchTimestamp}\`  \n`;
  bugDoc += `**Tested Target URL:** \`${targetUrl}\`  \n`;
  bugDoc += `**Sub-Module:** \`Employee Offboarding → ${mod.title}\` (\`${mod.folder}\`)  \n`;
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
