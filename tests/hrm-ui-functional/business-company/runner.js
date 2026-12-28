/**
 * Business & Company Test Runner & 2-Document Report Generator
 *
 * Executes the Business & Company Playwright test suite and automatically updates:
 *   1. reports/report_timewise_summary.md
 *      — Single-timestamp historical batch log (Module & Sub-Module pass/fail/skip/rate,
 *        Old vs. New efficiency delta, and Failed Test Cases with Test ID, Module & Sub-Module).
 *   2. tests/hrm-ui-functional/business-company/<sub_module>/BUG_REPORT.md
 *      — Latest test result view for each executed sub-module with its own exact totals & plain-English bugs.
 *
 * Usage:
 *   node tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000
 *   node tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001
 *   node tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=01_industry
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
console.log('🚀 Running Business & Company Frontend Automation Suite');
console.log(`🌐 Target System: ${targetUrl}`);
console.log(`📂 Feature Scope: ${featureFilter || 'All 9 Business & Company Features (01-09)'}`);
console.log('====================================================\n');

const UNIFIED_ALL_SPECS = [
  'tests/hrm-ui-functional/business-company/01_industry/industry.spec.js',
  'tests/hrm-ui-functional/business-company/02_company_group/company_group.spec.js',
  'tests/hrm-ui-functional/business-company/03_company/company.spec.js',
  'tests/hrm-ui-functional/business-company/04_company_location/company_location.spec.js',
  'tests/hrm-ui-functional/business-company/05_company_department_type/company_department_type.spec.js',
  'tests/hrm-ui-functional/business-company/06_company_department/company_department.spec.js',
  'tests/hrm-ui-functional/business-company/07_designation/designation.spec.js',
  'tests/hrm-ui-functional/business-company/08_employee_id_settings/employee_id_settings.spec.js',
  'tests/hrm-ui-functional/business-company/09_company_relationship/company_relationship.spec.js',
].filter((rel) => fs.existsSync(path.resolve(__dirname, '../../..', rel)));

let testTargets = UNIFIED_ALL_SPECS;
if (featureFilter) {
  const normalizedFilter = featureFilter.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (normalizedFilter.endsWith('.spec.js')) {
    testTargets = [`tests/hrm-ui-functional/business-company/${normalizedFilter}`];
  } else {
    const matchedUnified = UNIFIED_ALL_SPECS.filter((s) => s.includes(`/${normalizedFilter}/`));
    testTargets = matchedUnified.length > 0 ? matchedUnified : [`tests/hrm-ui-functional/business-company/${normalizedFilter}`];
  }
}

if (testTargets.length === 0) {
  console.error('❌ No Business & Company spec files found to execute.');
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

// Document #1: Time-Wise Batch Summary
let recordedBatchId = '';
try {
  if (parsedJsonOutput && total > 0) {
    const { batch, summaryMdPath } = recordBatchFromPlaywrightJson({
      jsonOutput: parsedJsonOutput,
      targetUrl,
      scope: featureFilter || 'Business & Company (All 9 Sub-Modules: 01 to 09)',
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

// Document #2: Per Sub-Module Latest Bug Reports
const SUB_MODULES = [
  { folder: '01_industry', name: 'Industry' },
  { folder: '02_company_group', name: 'Company Group' },
  { folder: '03_company', name: 'Company' },
  { folder: '04_company_location', name: 'Company Location' },
  { folder: '05_company_department_type', name: 'Company Department Type' },
  { folder: '06_company_department', name: 'Company Department' },
  { folder: '07_designation', name: 'Designation' },
  { folder: '08_employee_id_settings', name: 'Employee ID Settings' },
  { folder: '09_company_relationship', name: 'Company Relationship' },
];

SUB_MODULES.forEach((sm) => {
  const subTests = allExecutedTests.filter((t) => (t.fullFile || '').includes(`/${sm.folder}/`));
  if (subTests.length === 0) return;

  const subFailures = failures.filter((f) => (f.fullFile || '').includes(`/${sm.folder}/`));
  const subPassed = subTests.filter((t) => t.outcome === 'passed').length;
  const subSkipped = subTests.filter((t) => t.outcome === 'skipped').length;
  const subFailed = subFailures.length;
  const subTotal = subTests.length;
  const subRate = `${((subPassed / subTotal) * 100).toFixed(1)}%`;

  const lines = [
    `# Business & Company — ${sm.name} (Latest Bug Report)`,
    '',
    `> **Batch:** ${recordedBatchId || runId} | **Timestamp:** ${batchTimestamp} | **Target:** \`${targetUrl}\``,
    `> **Totals:** ${subPassed} / ${subTotal} Passed (${subRate}) | ${subFailed} Failed | ${subSkipped} Skipped | **Status:** ${subFailed === 0 ? '✅ PASSED' : '❌ FAILED'}`,
    '',
    '---',
    '',
  ];

  if (subFailures.length === 0) {
    lines.push('✅ **Zero bugs detected in the latest execution for this sub-module.**');
  } else {
    lines.push(`## Active Defects (${subFailures.length})`);
    lines.push('');
    subFailures.forEach((f, idx) => {
      const cleanTitle = (f.title || '').replace(/^TC-[A-Z0-9-]+:\s*/i, '');
      lines.push(`### BUG-${String(idx + 1).padStart(2, '0')} | \`${f.testId}\` — ${cleanTitle}`);
      lines.push(`- **Spec File:** \`${f.fullFile}\``);
      lines.push(`- **Expected Behavior:** ${cleanTitle}`);
      lines.push(`- **Observed Failure:** ${f.error}`);
      lines.push('');
      lines.push('```text');
      lines.push((f.fullError || f.error || '').slice(0, 1200));
      lines.push('```');
      lines.push('');
    });
  }

  const bugReportPath = path.join(__dirname, sm.folder, `BUG_REPORT.md`);
  fs.writeFileSync(bugReportPath, lines.join('\n'), 'utf-8');
  console.log(`🐞 [Doc 2/2] Sub-Module Latest Bug Report updated (${sm.name}: ${subPassed}/${subTotal} passed):\n${bugReportPath}\n`);
});

process.exit(result.status ?? (failed > 0 ? 1 : 0));
