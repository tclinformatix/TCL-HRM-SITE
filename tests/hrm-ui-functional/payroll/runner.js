/**
 * Payroll Test Runner & 2-Document Report Generator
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
  try { fs.unlinkSync(JSON_RESULTS_PATH); } catch (e) {}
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
console.log('🚀 Running Payroll Frontend Automation Suite');
console.log(`🌐 Target System: ${targetUrl}`);
console.log(`📂 Feature Scope: ${featureFilter || 'All Payroll Features (01-11)'}`);
console.log('====================================================\n');

const UNIFIED_ALL_SPECS = [
  'tests/hrm-ui-functional/payroll/01_payroll_settings/payroll_settings.spec.js',
  'tests/hrm-ui-functional/payroll/02_pay_period/pay_period.spec.js',
  'tests/hrm-ui-functional/payroll/03_payroll_groups/payroll_groups.spec.js',
  'tests/hrm-ui-functional/payroll/04_payroll_run_management/payroll_run_management.spec.js',
  'tests/hrm-ui-functional/payroll/05_payroll_disbursement/payroll_disbursement.spec.js',
  'tests/hrm-ui-functional/payroll/06_payroll_record_management/payroll_record_management.spec.js',
  'tests/hrm-ui-functional/payroll/07_bank_advice/bank_advice.spec.js',
  'tests/hrm-ui-functional/payroll/08_payroll_reports/payroll_reports.spec.js',
  'tests/hrm-ui-functional/payroll/09_tax_management/tax_management.spec.js',
  'tests/hrm-ui-functional/payroll/10_design_review/payroll_design.spec.js',
  'tests/hrm-ui-functional/payroll/11_my_payroll/my_payroll.spec.js',
].filter((rel) => fs.existsSync(path.resolve(__dirname, '../../..', rel)));

let testTargets = UNIFIED_ALL_SPECS;
if (featureFilter) {
  const normalized = featureFilter.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const matched = UNIFIED_ALL_SPECS.filter((s) => s.includes(`/${normalized}/`));
  testTargets = matched.length > 0 ? matched : [`tests/hrm-ui-functional/payroll/${normalized}`];
}

const SUBMODULE_META = {
  '01_payroll_settings': { name: 'Payroll Settings', file: 'BUG_REPORT.md' },
  '02_pay_period': { name: 'Pay Periods', file: 'BUG_REPORT.md' },
  '03_payroll_groups': { name: 'Payroll Groups', file: 'BUG_REPORT.md' },
  '04_payroll_run_management': { name: 'Payroll Run Management', file: 'BUG_REPORT.md' },
  '05_payroll_disbursement': { name: 'Payroll Disbursement', file: 'BUG_REPORT.md' },
  '06_payroll_record_management': { name: 'Payroll Records', file: 'BUG_REPORT.md' },
  '07_bank_advice': { name: 'Bank Advice & Templates', file: 'BUG_REPORT.md' },
  '08_payroll_reports': { name: 'Payroll Reports', file: 'BUG_REPORT.md' },
  '09_tax_management': { name: 'Tax Management', file: 'BUG_REPORT.md' },
  '10_design_review': { name: 'Design Review', file: 'BUG_REPORT.md' },
  '11_my_payroll': { name: 'My Payroll', file: 'BUG_REPORT.md' },
};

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
let allExecutedTests = [];
let parsedJsonOutput = null;

try {
  if (fs.existsSync(JSON_RESULTS_PATH)) {
    const jsonOutput = JSON.parse(fs.readFileSync(JSON_RESULTS_PATH, 'utf-8') || '{}');
    parsedJsonOutput = jsonOutput;
    const processSuites = (suites, fileContext = '') => {
      for (const s of suites || []) {
        const currentFile = s.file || fileContext;
        for (const spec of s.specs || []) {
          total++;
          const ok = spec.ok;
          const testResult = spec.tests?.[0]?.results?.[0];
          const status = testResult?.status || (ok ? 'passed' : 'failed');
          const entry = { title: spec.title, file: currentFile, status };
          if (status === 'skipped') skipped++;
          else if (ok) passed++;
          else {
            failed++;
            entry.error = (testResult?.error?.message || 'Test failed without error message').replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '');
          }
          allExecutedTests.push(entry);
        }
        processSuites(s.suites, currentFile);
      }
    };
    processSuites(jsonOutput.suites);
  }
} catch (err) {
  console.error('⚠️ Error parsing Playwright JSON results:', err.message);
}

const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';

if (parsedJsonOutput && total > 0) {
  try {
    const batchResult = recordBatchFromPlaywrightJson(parsedJsonOutput, {
      targetUrl,
      runId,
      scope: featureFilter || 'All Payroll Features (01-11)',
      note: batchNote || 'Payroll runner execution',
      startedAt: startTime,
    });
    if (batchResult) {
      console.log(`\n📈 [Doc 1/2] Time-Wise Batch Summary updated (${batchResult.batch?.batchId || batchResult.batchId} @ ${batchResult.batch?.timestamp || batchTimestamp} | ${batchResult.batch?.passRate ?? passRate}%):`);
      console.log(`${batchResult.summaryFilePath || batchResult.summaryPath || 'reports/report_timewise_summary.md'}`);
    }
  } catch (err) {
    console.error('⚠️ Failed to update report_timewise_summary.md:', err.message);
  }
}

for (const [subKey, meta] of Object.entries(SUBMODULE_META)) {
  const subTests = allExecutedTests.filter((t) => (t.file || '').replace(/\\/g, '/').includes(`/${subKey}/`));
  if (subTests.length === 0) continue;
  const subPassed = subTests.filter((t) => t.status === 'passed').length;
  const subFailed = subTests.filter((t) => t.status !== 'passed' && t.status !== 'skipped');
  const subRate = ((subPassed / subTests.length) * 100).toFixed(1);
  const reportPath = path.join(__dirname, subKey, meta.file);
  const lines = [
    `# Payroll — ${meta.name} Automated Bug Report`,
    '',
    `- **Execution Time:** \`${batchTimestamp}\``,
    `- **Target System:** \`${targetUrl}\``,
    `- **Summary:** **${subPassed}/${subTests.length} Passed** (${subRate}%) | **${subFailed.length} Failed**`,
    '',
    ...(subFailed.length === 0
      ? ['✅ **All automated tests passed — zero defects detected in this run.**']
      : [
          '## Failed Test Cases',
          '',
          ...subFailed.map((f, idx) => `### ${idx + 1}. ${f.title}\n- **File:** \`${f.file}\`\n- **Error:**\n\`\`\`\n${(f.error || '').slice(0, 600)}\n\`\`\`\n`),
        ]),
  ];
  fs.writeFileSync(reportPath, `${lines.join('\n')}\n`, 'utf-8');
  console.log(`🐞 [Doc 2/2] Sub-Module Latest Bug Report updated (${meta.name}: ${subPassed}/${subTests.length} passed): ${reportPath}`);
}

process.exit(result.status ?? (failed > 0 ? 1 : 0));
