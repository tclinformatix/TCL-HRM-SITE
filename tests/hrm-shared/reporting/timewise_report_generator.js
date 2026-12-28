/**
 * Time-Wise Batch Test Report Generator (Multi-Module & Multi-Sub-Module)
 *
 * Persists every test execution as an immutable timestamped batch in
 * `tests/report_timewise_history.json` and renders a rich, human-readable
 * `tests/report_timewise_summary.md` for longitudinal efficiency analysis.
 *
 * Features:
 *   - Single unified timestamp per batch (Batch System: BATCH-001, BATCH-002, ...)
 *   - Preserves ALL historical batches (old vs new results side-by-side)
 *   - Hierarchical breakdown: Batch Overall -> Feature / Module -> Sub-Module
 *   - Exact counts: Total, Passed, Failed, Skipped, Pass Rate, Delta vs Previous Batch
 *   - Exact failed test case IDs & concise error summaries per Module & Sub-Module
 *   - Batch-over-Batch Change Analysis (Newly Fixed, New Regressions, Newly Added, Still Failing)
 *   - Automatically separates comparison baselines per Target URL (e.g. :3000 vs :3001)
 *   - Works across 1 feature, 2+ features, or all modules automatically
 *
 * Programmatic usage:
 *   const { recordBatchFromPlaywrightJson } = require('../../hrm-shared/reporting/timewise_report_generator');
 *
 * CLI usage:
 *   node tests/hrm-shared/reporting/timewise_report_generator.js --json=tests/hrm-ui-functional/attendance/playwright-results.json --url=http://localhost:3001 --note="After header fix"
 */

const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '../../..');
const TESTS_ROOT = path.join(REPO_ROOT, 'tests', 'hrm-ui-functional');
const KEEP_BATCHES = 3;
const DOCUMENT_DIR = path.join(REPO_ROOT, 'reports'); // generated output, git-ignored
const DEFAULT_SUMMARY_MD_PATH = path.join(DOCUMENT_DIR, 'report_timewise_summary.md');
const DEFAULT_HISTORY_JSON_PATH = path.join(DOCUMENT_DIR, 'report_timewise_history.json');

// Known friendly names (any new future module/submodule auto-formats cleanly)
const MODULE_LABEL_MAP = {
  attendance: 'Attendance',
  business_company: 'Business & Company',
  core_hr: 'Core HR',
  dashboards: 'Dashboards',
  employee: 'Employee Management',
  employees: 'Employees',
  investment: 'Investment Management',
  leave: 'Leave Management',
  loan: 'Loan',
  mess_fooding: 'Mess Fooding',
  offboarding: 'Employee Offboarding',
  payroll: 'Payroll',
  promotion_appraisal: 'Promotion and Appraisal',
  recruitment: 'Recruitment',
  salary: 'Salary',
  salary_advance: 'Salary Advance',
  inventory: 'Inventory',
  sales: 'Sales & Production',
};

const SUBMODULE_LABEL_MAP = {
  '01_workshifts': '01 Work Shifts',
  '02_manual_attendance': '02 Manual Attendance',
  '03_attendance_settings': '03 Attendance Settings',
  '04_company_holiday': '04 Company Holiday',
  '05_employee_regularization': '05 Employee Regularization',
  '06_record_attendance': '06 Record Attendance',
  '07_overtime': '07 Overtime Management',
  '08_my_regularization_request': '08 My Regularization Request',
  '09_attendance_reports': '09 Attendance Reports',
  // Leave Management Sub-Modules (01 to 08)
  '01_leave_policy': '01 Leave Policy',
  '02_signatory_layers': '02 Signatory Layers',
  '03_leave_balance': '03 Leave Balance',
  '04_employee_leave_management': '04 Employee Leave Management',
  '05_my_leave_requests': '05 My Leave Requests',
  '06_employee_encashment': '06 Employee Encashment Management',
  '07_my_encashment_requests': '07 My Encashment Requests',
  '08_leave_reports': '08 Leave Reports',
  // Employee Offboarding Sub-Modules (01 to 05)
  '01_resignation_policy': '01 Resignation Policy',
  '02_termination_policy': '02 Termination Policy',
  '03_employee_resignation_management': '03 Employee Resignation Management',
  '04_my_resignation_requests': '04 My Resignation Requests',
  '05_employee_termination_management': '05 Employee Termination Management',
  // Business & Company Sub-Modules (01 to 09)
  '01_industry': '01 Industry',
  '02_company_group': '02 Company Group',
  '03_company': '03 Company',
  '04_company_location': '04 Company Location',
  '05_company_department_type': '05 Company Department Type',
  '06_company_department': '06 Company Department',
  '07_designation': '07 Designation',
  '08_employee_id_settings': '08 Employee ID Settings',
  '09_company_relationship': '09 Company Relationship',
  // Dashboards (HRM Scope — 01 to 04)
  '01_analytics': '01 Employee Workspace',
  '02_hr_analytics': '02 HR Analytics',
  '03_payroll_analytics': '03 Payroll Analytics',
  '04_approval_reports': '04 Approval Reports',
  // Core HR (01)
  '01_generate_documents': '01 Generate Documents',
  // Mess Fooding (01 to 02)
  '01_mess_fooding_config': '01 Mess Fooding Config',
  '02_mess_fooding_management': '02 Mess Fooding Management',
  // Employees (01 to 09)
  '01_employee_list': '01 Employee List & Profile',
  '02_add_employee': '02 Add Employee Wizard',
  '03_employee_salary_structures': '03 Employee Salary Structures',
  '04_employee_hierarchy': '04 Employee Hierarchy',
  '05_employee_reports': '05 Employee Reports',
  '06_location_transfer_management': '06 Location Transfer Management',
  '07_location_transfer_requests': '07 My Location Transfer Requests',
  '08_employee_benefits': '08 Employee Benefits',
  '09_employee_deductions': '09 Employee Deductions',
  // Investment Management (01 to 02)
  '01_employee_investment_management': '01 Employee Investment Management',
  '02_my_investment_requests': '02 My Investment Requests',
  // Promotion and Appraisal (01 to 05)
  '01_salary_appraisal_settings': '01 Salary Appraisal Settings',
  '02_my_increment_requests': '02 My Salary Increment Requests',
  '03_employee_increment_management': '03 Employee Salary Increment Management',
  '04_hr_salary_appraisal': '04 Employee Promotion & Appraisals',
  '05_automated_salary_appraisal': '05 Automated Salary Appraisals',
  // Salary (01 to 06)
  '01_salary_grades': '01 Salary Grades',
  '02_salary_structures': '02 Salary Structures',
  '03_salary_allowance_type': '03 Salary Allowance Types',
  '04_salary_deduction_type': '04 Salary Deduction Types',
  '05_bonus_types': '05 Bonus Types',
  '06_bonus_records': '06 Bonus Records',
  // Payroll (01 to 09)
  '01_payroll_settings': '01 Payroll Settings',
  '02_pay_period': '02 Pay Periods',
  '03_payroll_groups': '03 Payroll Groups',
  '04_payroll_run_management': '04 Payroll Run Management',
  '05_payroll_disbursement': '05 Payroll Disbursement',
  '06_payroll_record_management': '06 Payroll Record Management',
  '07_bank_advice': '07 Bank Advice & Templates',
  '08_payroll_reports': '08 Payroll Reports',
  '09_tax_management': '09 Tax Management',
  // Loan (01 to 07)
  '01_loan_management': '01 Loan Management',
  '02_loan_repayments': '02 Loan Repayments',
  '03_loan_types': '03 Loan Types',
  '04_loan_calculator': '04 Loan Calculator',
  '05_my_loans': '05 My Loans',
  '06_loan_reports': '06 Loan Reports',
  '07_loan_settings': '07 Loan Settings',
  // Salary Advance (01 to 08)
  '01_salary_advance_management': '01 Salary Advance Management',
  '02_my_advances': '02 My Advances',
  '03_salary_advance_reports': '03 Salary Advance Reports',
  '04_salary_advance_settings': '04 Salary Advance Settings',
  '05_early_payout_settings': '05 Early Payout Settings',
  '06_my_early_payouts': '06 My Early Payouts',
  '07_employee_early_payouts': '07 Employee Early Payouts',
  '08_emergency_advance_payouts': '08 Emergency Advance & Early Payouts',
};

function toTitleCase(raw) {
  return String(raw || '')
    .replace(/^test[_-]/i, '')
    .replace(/\.spec\.(js|ts|mjs|cjs)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Derive { moduleKey, moduleName, subModuleKey, subModuleName } from a Playwright spec file path.
 * Supports:
 *   - attendance/01_workshifts/workshifts.spec.js
 *   - payroll/02_pay_period/pay_period.spec.js
 *   - employee-hierarchy.spec.js (top-level spec)
 */
function classifySpecFile(filePath) {
  const normalized = String(filePath || '')
    .replace(/\\/g, '/')
    .replace(/^.*\/tests\//i, '')
    .replace(/^tests\//i, '')
    .replace(/^(hrm-ui-functional|frontend-dev)\//i, '')
    .replace(/^\/+/, '');

  const parts = normalized.split('/').filter(Boolean);

  if (parts.length >= 3) {
    const modFolder = parts[0];
    const subFolder = parts[1];
    const moduleName = MODULE_LABEL_MAP[modFolder] || toTitleCase(modFolder);
    const subModuleName = SUBMODULE_LABEL_MAP[subFolder] || toTitleCase(subFolder);
    return {
      moduleKey: modFolder,
      moduleName,
      subModuleKey: `${modFolder}/${subFolder}`,
      subModuleName,
    };
  }

  if (parts.length === 2) {
    const modFolder = parts[0];
    const fileStem = parts[1].replace(/\.spec\.(js|ts|mjs|cjs)$/i, '');
    const moduleName = MODULE_LABEL_MAP[modFolder] || toTitleCase(modFolder);
    const subModuleName = SUBMODULE_LABEL_MAP[fileStem] || toTitleCase(fileStem);
    return {
      moduleKey: modFolder,
      moduleName,
      subModuleKey: `${modFolder}/${fileStem}`,
      subModuleName,
    };
  }

  const fileStem = (parts[0] || 'general').replace(/\.spec\.(js|ts|mjs|cjs)$/i, '');
  const prefix = fileStem.split(/[-_]/)[0] || 'general';
  const moduleName = toTitleCase(prefix) || 'General';
  const subModuleName = toTitleCase(fileStem) || 'General Suite';
  return {
    moduleKey: prefix.toLowerCase(),
    moduleName,
    subModuleKey: `${prefix.toLowerCase()}/${fileStem.toLowerCase()}`,
    subModuleName,
  };
}

function formatLocalTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDuration(durationMs) {
  const ms = Number(durationMs) || 0;
  if (ms < 1000) return `${ms}ms`;
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(0).padStart(2, '0');
  return `${mins}m ${secs}s`;
}

function calcPassRate(passed, total) {
  if (!total || total <= 0) return 0;
  return Number(((passed / total) * 100).toFixed(1));
}

function formatPassRate(rate) {
  return `${Number(rate || 0).toFixed(1)}%`;
}

function formatDelta(current, previous) {
  if (previous === null || previous === undefined) return 'Baseline';
  const diff = Number((current - previous).toFixed(1));
  if (diff > 0) return `+${diff.toFixed(1)}% 📈`;
  if (diff < 0) return `${diff.toFixed(1)}% 📉`;
  return '0.0% ➖';
}

function formatCountDelta(current, previous) {
  if (previous === null || previous === undefined) return '—';
  const diff = current - previous;
  if (diff > 0) return `+${diff}`;
  if (diff < 0) return `${diff}`;
  return '0';
}

function formatFailedIdList(failedTests, maxInline = 6) {
  if (!failedTests || failedTests.length === 0) return 'None';
  const ids = failedTests.map((t) => `\`${t.testId}\``);
  if (ids.length <= maxInline) return ids.join(', ');
  return `${ids.slice(0, maxInline).join(', ')} *+${ids.length - maxInline} more*`;
}

function sanitizeMdCell(text, maxLen = 140) {
  const cleaned = String(text || '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

/**
 * Extract normalized test-case entries from a Playwright JSON report object.
 */
function extractTestCasesFromPlaywrightJson(jsonOutput) {
  const cases = [];
  let serial = 0;

  function traverse(suite, inheritedFile = '') {
    const currentFile = suite.file || inheritedFile || '';
    if (Array.isArray(suite.specs)) {
      suite.specs.forEach((spec) => {
        const specFile = spec.file || currentFile || 'unknown.spec.js';
        const classification = classifySpecFile(specFile);
        const idMatch = String(spec.title || '').match(/^(TC-[A-Z0-9-]+)/i);

        (spec.tests || []).forEach((t) => {
          serial += 1;
          const testId = idMatch ? idMatch[1] : `TEST-${serial}`;
          const lastResult = Array.isArray(t.results) && t.results.length > 0 ? t.results[t.results.length - 1] : null;
          const rawStatus = t.status || (lastResult ? lastResult.status : 'unknown');

          let outcome = 'failed';
          if (rawStatus === 'expected' || rawStatus === 'passed' || rawStatus === 'flaky') {
            outcome = 'passed';
          } else if (rawStatus === 'skipped') {
            outcome = 'skipped';
          } else {
            outcome = 'failed';
          }

          let errorSummary = '';
          if (outcome === 'failed') {
            const firstErr =
              (lastResult && lastResult.error && lastResult.error.message) ||
              (lastResult && Array.isArray(lastResult.errors) && lastResult.errors[0] && lastResult.errors[0].message) ||
              'Assertion failed';
            errorSummary = sanitizeMdCell(String(firstErr).split('\n')[0], 140);
          }

          cases.push({
            serial,
            testId,
            title: String(spec.title || `Test #${serial}`),
            file: specFile.replace(/\\/g, '/'),
            ...classification,
            outcome,
            durationMs: lastResult ? Number(lastResult.duration) || 0 : 0,
            error: errorSummary,
          });
        });
      });
    }

    if (Array.isArray(suite.suites)) {
      suite.suites.forEach((child) => traverse(child, currentFile));
    }
  }

  if (jsonOutput && Array.isArray(jsonOutput.suites)) {
    jsonOutput.suites.forEach((s) => traverse(s, s.file || ''));
  }

  return cases;
}

/**
 * Aggregate flat test case entries into a structured single-timestamp Batch record.
 */
function buildBatchRecord({
  batchNumber,
  runId,
  timestamp,
  targetUrl,
  scope,
  note,
  durationMs,
  testCases,
}) {
  const total = testCases.length;
  const passed = testCases.filter((t) => t.outcome === 'passed').length;
  const failed = testCases.filter((t) => t.outcome === 'failed').length;
  const skipped = testCases.filter((t) => t.outcome === 'skipped').length;
  const passRate = calcPassRate(passed, total);
  const status = total === 0 ? 'INCOMPLETE' : failed === 0 ? 'PASSED' : 'FAILED';

  // Group by Module and Sub-Module
  const moduleMap = new Map();
  const subModuleMap = new Map();

  testCases.forEach((tc) => {
    if (!moduleMap.has(tc.moduleKey)) {
      moduleMap.set(tc.moduleKey, {
        moduleKey: tc.moduleKey,
        moduleName: tc.moduleName,
        subModuleKeys: new Set(),
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        failedTests: [],
      });
    }
    const mod = moduleMap.get(tc.moduleKey);
    mod.subModuleKeys.add(tc.subModuleKey);
    mod.total += 1;
    if (tc.outcome === 'passed') mod.passed += 1;
    else if (tc.outcome === 'skipped') mod.skipped += 1;
    else {
      mod.failed += 1;
      mod.failedTests.push({
        testId: tc.testId,
        title: tc.title,
        subModuleName: tc.subModuleName,
        error: tc.error,
      });
    }

    if (!subModuleMap.has(tc.subModuleKey)) {
      subModuleMap.set(tc.subModuleKey, {
        moduleKey: tc.moduleKey,
        moduleName: tc.moduleName,
        subModuleKey: tc.subModuleKey,
        subModuleName: tc.subModuleName,
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        failedTests: [],
      });
    }
    const sub = subModuleMap.get(tc.subModuleKey);
    sub.total += 1;
    if (tc.outcome === 'passed') sub.passed += 1;
    else if (tc.outcome === 'skipped') sub.skipped += 1;
    else {
      sub.failed += 1;
      sub.failedTests.push({
        testId: tc.testId,
        title: tc.title,
        error: tc.error,
      });
    }
  });

  const modules = Array.from(moduleMap.values())
    .map((m) => ({
      moduleKey: m.moduleKey,
      moduleName: m.moduleName,
      subModuleCount: m.subModuleKeys.size,
      total: m.total,
      passed: m.passed,
      failed: m.failed,
      skipped: m.skipped,
      passRate: calcPassRate(m.passed, m.total),
      status: m.total === 0 ? 'INCOMPLETE' : m.failed === 0 ? 'PASSED' : 'FAILED',
      failedTests: m.failedTests,
    }))
    .sort((a, b) => a.moduleName.localeCompare(b.moduleName));

  const subModules = Array.from(subModuleMap.values())
    .map((s) => ({
      ...s,
      passRate: calcPassRate(s.passed, s.total),
      status: s.total === 0 ? 'INCOMPLETE' : s.failed === 0 ? 'PASSED' : 'FAILED',
    }))
    .sort((a, b) => a.moduleName.localeCompare(b.moduleName) || a.subModuleName.localeCompare(b.subModuleName));

  // Lightweight per-test outcome map (keyed by subModuleKey::testId) for accurate Old vs New delta analysis
  const testOutcomes = {};
  testCases.forEach((tc) => {
    testOutcomes[`${tc.subModuleKey}::${tc.testId}`] = {
      testId: tc.testId,
      moduleName: tc.moduleName,
      subModuleName: tc.subModuleName,
      outcome: tc.outcome,
    };
  });

  const resolvedScope =
    scope ||
    (modules.length === 1
      ? `${modules[0].moduleName} (${subModules.length} Sub-Module${subModules.length === 1 ? '' : 's'})`
      : `${modules.length} Modules (${subModules.length} Sub-Modules)`);

  return {
    batchId: `BATCH-${String(batchNumber).padStart(3, '0')}`,
    runId: runId || `RUN-${Date.now().toString().slice(-6)}`,
    timestamp,
    targetUrl: targetUrl || 'http://localhost:3000',
    scope: resolvedScope,
    note: note || '',
    durationMs: Number(durationMs) || 0,
    summary: {
      total,
      passed,
      failed,
      skipped,
      passRate,
      status,
    },
    modules,
    subModules,
    testOutcomes,
  };
}

/**
 * Find the most recent previous batch matching the same Target URL (so :3000 baseline and :3001 target compare cleanly).
 */
function findPreviousComparableBatch(batches, currentIndex) {
  const current = batches[currentIndex];
  for (let i = currentIndex - 1; i >= 0; i -= 1) {
    if (batches[i].targetUrl === current.targetUrl) {
      return batches[i];
    }
  }
  return null;
}

function computeBatchDelta(currentBatch, prevBatch) {
  if (!prevBatch) return null;
  const newlyFixed = [];
  const newRegressions = [];
  const stillFailing = [];
  const newlyAdded = [];

  const prevOutcomes = prevBatch.testOutcomes || {};
  const currOutcomes = currentBatch.testOutcomes || {};

  Object.entries(currOutcomes).forEach(([key, curr]) => {
    const prev = prevOutcomes[key];
    if (!prev) {
      newlyAdded.push(curr);
      return;
    }
    if (prev.outcome === 'failed' && curr.outcome === 'passed') {
      newlyFixed.push(curr);
    } else if (prev.outcome === 'passed' && curr.outcome === 'failed') {
      newRegressions.push(curr);
    } else if (prev.outcome === 'failed' && curr.outcome === 'failed') {
      stillFailing.push(curr);
    }
  });

  return {
    prevBatchId: prevBatch.batchId,
    prevTimestamp: prevBatch.timestamp,
    passRateDiff: Number((currentBatch.summary.passRate - prevBatch.summary.passRate).toFixed(1)),
    totalDiff: currentBatch.summary.total - prevBatch.summary.total,
    newlyFixed,
    newRegressions,
    stillFailing,
    newlyAdded,
  };
}

function statusBadge(status) {
  if (status === 'PASSED') return '✅ PASSED';
  if (status === 'FAILED') return '❌ FAILED';
  return '⚠️ INCOMPLETE';
}

/**
 * Render the complete `report_timewise_summary.md` from the full historical batches array.
 * Every old batch is preserved; newest batch is shown first for immediate visibility.
 */
function renderTimewiseSummaryMarkdown(history) {
  const batches = Array.isArray(history.batches) ? history.batches : [];
  const lastUpdated = batches.length > 0 ? batches[batches.length - 1].timestamp : formatLocalTimestamp();

  const lines = [];
  lines.push('# Time-Wise Test Execution Summary & System Efficiency Report');
  lines.push('');
  lines.push('> **Single-Timestamp Batch Log:** Every test run is stored as an immutable timestamped batch with **Batch Overall**, **Module / Feature**, and **Sub-Module** breakdowns (`Total`, `Passed`, `Failed`, `Skipped`, `Pass Rate`, `Efficiency Δ`, and exact `Failed Test Cases`).');
  lines.push('> Old batches are never overwritten — after editing code or adding new tests, compare old vs. new batches directly to track system efficiency over time.');
  lines.push('');
  lines.push(`- **Last Updated:** \`${lastUpdated}\``);
  lines.push(`- **Total Recorded Batches:** **${batches.length}**`);
  lines.push('');
  lines.push('---');
  lines.push('');

  if (batches.length === 0) {
    lines.push('## 1. Master Time-Wise Batch Efficiency Timeline');
    lines.push('');
    lines.push('| Batch ID | Batch Timestamp | Target URL | Scope / Features | Total | Passed | Failed | Skipped | Pass Rate | Efficiency Δ | Duration | Status |');
    lines.push('| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');
    lines.push('| *Pending* | *Awaiting first run* | `—` | `—` | `0` | `0` | `0` | `0` | `0.0%` | `Baseline` | `—` | ⏳ READY |');
    lines.push('');
    lines.push('Run any Attendance or Playwright test command to automatically append **BATCH-001** with full Module & Sub-Module breakdown.');
    lines.push('');
    return `${lines.join('\n')}\n`;
  }

  // ── Section 1: Master Time-Wise Batch Efficiency Timeline (Newest First) ──
  lines.push('## 1. Master Time-Wise Batch Efficiency Timeline (Newest First)');
  lines.push('');
  lines.push('| Batch ID | Batch Timestamp | Target URL | Scope / Features | Total | Passed | Failed | Skipped | Pass Rate | Efficiency Δ (vs Prev) | Duration | Status |');
  lines.push('| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');

  for (let i = batches.length - 1; i >= 0; i -= 1) {
    const b = batches[i];
    const prev = findPreviousComparableBatch(batches, i);
    const deltaLabel = prev ? formatDelta(b.summary.passRate, prev.summary.passRate) : 'Baseline';
    const noteSuffix = b.note ? ` *(${sanitizeMdCell(b.note, 45)})*` : '';
    lines.push(
      `| **${b.batchId}** | \`${b.timestamp}\` | \`${b.targetUrl}\` | ${sanitizeMdCell(b.scope, 60)}${noteSuffix} | **${b.summary.total}** | **${b.summary.passed}** | **${b.summary.failed}** | **${b.summary.skipped}** | **${formatPassRate(b.summary.passRate)}** | ${deltaLabel} | \`${formatDuration(b.durationMs)}\` | ${statusBadge(b.summary.status)} |`
    );
  }
  lines.push('');

  // ── Section 2: Old vs. New Efficiency Trend (Per Target URL) ──
  const uniqueUrls = Array.from(new Set(batches.map((b) => b.targetUrl)));
  lines.push('## 2. Old vs. New Efficiency Comparison (Latest vs. Previous Batch per Target URL)');
  lines.push('');

  uniqueUrls.forEach((url) => {
    const urlBatches = batches.filter((b) => b.targetUrl === url);
    const latest = urlBatches[urlBatches.length - 1];
    const previous = urlBatches.length >= 2 ? urlBatches[urlBatches.length - 2] : null;

    lines.push(`### Target: \`${url}\``);
    if (!previous) {
      lines.push(`- **Current Baseline:** \`${latest.batchId}\` (\`${latest.timestamp}\`) — **${formatPassRate(latest.summary.passRate)}** (${latest.summary.passed}/${latest.summary.total} passed, ${latest.summary.failed} failed, ${latest.summary.skipped} skipped). *Run a second batch on \`${url}\` to view Old vs. New efficiency deltas.*`);
      lines.push('');
      return;
    }

    const prevSubMap = new Map(previous.subModules.map((s) => [s.subModuleKey, s]));
    const latestSubMap = new Map(latest.subModules.map((s) => [s.subModuleKey, s]));
    const allSubKeys = Array.from(new Set([...prevSubMap.keys(), ...latestSubMap.keys()])).sort();

    lines.push(
      `- **Comparing:** Old \`${previous.batchId}\` (\`${previous.timestamp}\`) → New \`${latest.batchId}\` (\`${latest.timestamp}\`) | **Overall Pass Rate:** \`${formatPassRate(previous.summary.passRate)}\` → \`${formatPassRate(latest.summary.passRate)}\` (**${formatDelta(latest.summary.passRate, previous.summary.passRate)}**) | **Total Tests:** \`${previous.summary.total}\` → \`${latest.summary.total}\` (\`${formatCountDelta(latest.summary.total, previous.summary.total)}\`)`
    );
    lines.push('');
    lines.push(`| Module | Sub-Module | Old (${previous.batchId}) | New (${latest.batchId}) | Total Δ | Pass Rate Δ | Status |`);
    lines.push('| :--- | :--- | :---: | :---: | :---: | :---: | :---: |');

    allSubKeys.forEach((key) => {
      const oldSub = prevSubMap.get(key);
      const newSub = latestSubMap.get(key);
      const modName = (newSub || oldSub).moduleName;
      const subName = (newSub || oldSub).subModuleName;
      const oldCell = oldSub
        ? `${oldSub.passed}/${oldSub.total} (${formatPassRate(oldSub.passRate)})`
        : '*Not in batch*';
      const newCell = newSub
        ? `${newSub.passed}/${newSub.total} (${formatPassRate(newSub.passRate)})`
        : '*Not in batch*';
      const totalDelta = oldSub && newSub ? formatCountDelta(newSub.total, oldSub.total) : newSub ? `+${newSub.total} (New)` : '—';
      const rateDelta = oldSub && newSub ? formatDelta(newSub.passRate, oldSub.passRate) : newSub ? 'New' : '—';
      const st = newSub ? statusBadge(newSub.status) : '—';
      lines.push(`| ${modName} | ${subName} | ${oldCell} | ${newCell} | ${totalDelta} | ${rateDelta} | ${st} |`);
    });
    lines.push('');
  });

  lines.push('---');
  lines.push('');
  lines.push('## 3. Detailed Batch-by-Batch Breakdown (All Historical Batches Preserved)');
  lines.push('');

  // ── Section 3: Every Single Batch Preserved with Single Unified Timestamp ──
  for (let i = batches.length - 1; i >= 0; i -= 1) {
    const b = batches[i];
    const prev = findPreviousComparableBatch(batches, i);
    const delta = computeBatchDelta(b, prev);
    const prevModMap = prev ? new Map(prev.modules.map((m) => [m.moduleKey, m])) : new Map();
    const prevSubMap = prev ? new Map(prev.subModules.map((s) => [s.subModuleKey, s])) : new Map();

    lines.push(`### 🕒 ${b.batchId} — \`${b.timestamp}\` | \`${b.targetUrl}\` | ${statusBadge(b.summary.status)}`);
    lines.push('');
    lines.push(`- **Batch Timestamp:** \`${b.timestamp}\` *(Run ID: \`${b.runId}\` | Duration: \`${formatDuration(b.durationMs)}\`)*`);
    lines.push(`- **Scope:** ${b.scope}${b.note ? ` — **Note:** ${sanitizeMdCell(b.note, 120)}` : ''}`);
    lines.push(
      `- **Batch Totals:** **${b.summary.total}** Total | **${b.summary.passed}** Passed | **${b.summary.failed}** Failed | **${b.summary.skipped}** Skipped | **Pass Rate: ${formatPassRate(b.summary.passRate)}** (${prev ? `${formatDelta(b.summary.passRate, prev.summary.passRate)} vs \`${prev.batchId}\`` : 'Initial Baseline'})`
    );
    lines.push('');

    // 3A. Feature / Module Summary Table
    lines.push(`#### Feature / Module Summary (\`${b.timestamp}\`)`);
    lines.push('');
    lines.push('| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |');
    lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |');
    b.modules.forEach((m) => {
      const prevMod = prevModMap.get(m.moduleKey);
      const modDelta = prevMod ? formatDelta(m.passRate, prevMod.passRate) : prev ? 'New' : 'Baseline';
      lines.push(
        `| **${m.moduleName}** | ${m.subModuleCount} | **${m.total}** | ${m.passed} | ${m.failed} | ${m.skipped} | **${formatPassRate(m.passRate)}** | ${modDelta} | ${statusBadge(m.status)} | ${formatFailedIdList(m.failedTests, 6)} |`
      );
    });
    lines.push('');

    // 3B. Sub-Module Breakdown Table
    lines.push(`#### Sub-Module Breakdown (\`${b.timestamp}\`)`);
    lines.push('');
    lines.push('| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |');
    lines.push('| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |');
    b.subModules.forEach((s, idx) => {
      const prevSub = prevSubMap.get(s.subModuleKey);
      const subDelta = prevSub ? formatDelta(s.passRate, prevSub.passRate) : prev ? 'New' : 'Baseline';
      lines.push(
        `| ${idx + 1} | ${s.moduleName} | **${s.subModuleName}** | ${s.total} | ${s.passed} | ${s.failed} | ${s.skipped} | **${formatPassRate(s.passRate)}** | ${subDelta} | ${statusBadge(s.status)} | ${formatFailedIdList(s.failedTests, 6)} |`
      );
    });
    lines.push('');

    // 3C. Batch-over-Batch Change Analysis (when previous comparable batch exists)
    if (delta) {
      lines.push(`#### Efficiency Delta vs. Previous Batch (\`${delta.prevBatchId}\` @ \`${delta.prevTimestamp}\` → \`${b.batchId}\` @ \`${b.timestamp}\`)`);
      lines.push('');
      lines.push(`- **✅ Newly Fixed (${delta.newlyFixed.length}):** ${delta.newlyFixed.length ? delta.newlyFixed.map((t) => `\`${t.testId}\``).join(', ') : 'None'}`);
      lines.push(`- **🚨 New Regressions (${delta.newRegressions.length}):** ${delta.newRegressions.length ? delta.newRegressions.map((t) => `\`${t.testId}\``).join(', ') : 'None'}`);
      lines.push(`- **🆕 Newly Added Tests (${delta.newlyAdded.length}):** ${delta.newlyAdded.length ? delta.newlyAdded.map((t) => (t.outcome === 'failed' ? `\`${t.testId}\` *(failed)*` : `\`${t.testId}\``)).join(', ') : 'None'}`);
      lines.push(`- **🔁 Still Failing (${delta.stillFailing.length}):** ${delta.stillFailing.length ? delta.stillFailing.map((t) => `\`${t.testId}\``).join(', ') : 'None'}`);
      lines.push('');
    }

    // 3D. Failed Test Cases Table with Test ID, Module, and Sub-Module Name
    const failingSubs = b.subModules.filter((s) => s.failedTests.length > 0);
    if (failingSubs.length > 0) {
      lines.push(`#### Failed Test Cases List (\`${b.timestamp}\`)`);
      lines.push('');
      lines.push('| # | Test ID | Module | Sub-Module | Test Case | Failure Reason |');
      lines.push('| :---: | :--- | :--- | :--- | :--- | :--- |');
      let failIdx = 0;
      failingSubs.forEach((s) => {
        s.failedTests.forEach((ft) => {
          failIdx += 1;
          const cleanTitle = sanitizeMdCell(ft.title.replace(/^TC-[A-Z0-9-]+:\s*/i, ''), 90);
          lines.push(
            `| ${failIdx} | \`${ft.testId}\` | ${s.moduleName} | ${s.subModuleName} | ${cleanTitle} | ${sanitizeMdCell(ft.error, 100)} |`
          );
        });
      });
      lines.push('');
    } else {
      lines.push(`> ✅ **Zero Failed Test Cases in \`${b.batchId}\`** — All ${b.summary.passed} executed tests passed cleanly.`);
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

function loadHistory(historyJsonPath = DEFAULT_HISTORY_JSON_PATH) {
  if (fs.existsSync(historyJsonPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(historyJsonPath, 'utf-8'));
      if (parsed && Array.isArray(parsed.batches)) {
        return parsed;
      }
    } catch (e) {
      // Fall back cleanly if corrupted
    }
  }
  return { version: 1, batches: [] };
}

function saveHistoryAndSummary(
  history,
  {
    historyJsonPath = DEFAULT_HISTORY_JSON_PATH,
    summaryMdPath = DEFAULT_SUMMARY_MD_PATH,
  } = {}
) {
  fs.mkdirSync(path.dirname(historyJsonPath), { recursive: true });
  fs.mkdirSync(path.dirname(summaryMdPath), { recursive: true });
  history.batches = history.batches.slice(-KEEP_BATCHES); // only the last runs are kept
  fs.writeFileSync(historyJsonPath, JSON.stringify(history, null, 2), 'utf-8');
  const markdown = renderTimewiseSummaryMarkdown(history);
  fs.writeFileSync(summaryMdPath, markdown, 'utf-8');
  return { historyJsonPath, summaryMdPath };
}

/**
 * Append a new single-timestamp batch from a Playwright JSON output object and regenerate report_timewise_summary.md.
 */
function recordBatchFromPlaywrightJson({
  jsonOutput,
  targetUrl = process.env.BASE_URL || 'http://localhost:3000',
  scope = '',
  note = '',
  runId = '',
  batchTimestamp = formatLocalTimestamp(new Date()),
  durationMs = null,
  historyJsonPath = DEFAULT_HISTORY_JSON_PATH,
  summaryMdPath = DEFAULT_SUMMARY_MD_PATH,
}) {
  const testCases = extractTestCasesFromPlaywrightJson(jsonOutput);
  const resolvedDuration =
    durationMs !== null && durationMs !== undefined
      ? durationMs
      : (jsonOutput && jsonOutput.stats && Number(jsonOutput.stats.duration)) || 0;

  const history = loadHistory(historyJsonPath);
  const batchNumber = (history.batches.at(-1)?.batchNumber || 0) + 1;

  const batch = buildBatchRecord({
    batchNumber,
    runId,
    timestamp: batchTimestamp,
    targetUrl,
    scope,
    note,
    durationMs: resolvedDuration,
    testCases,
  });

  history.batches.push(batch);
  saveHistoryAndSummary(history, { historyJsonPath, summaryMdPath });

  return { batch, historyJsonPath, summaryMdPath };
}

/**
 * Ensure an empty initialized report_timewise_summary.md exists without adding fake batches.
 */
function initializeEmptyReport({
  historyJsonPath = DEFAULT_HISTORY_JSON_PATH,
  summaryMdPath = DEFAULT_SUMMARY_MD_PATH,
} = {}) {
  const history = loadHistory(historyJsonPath);
  return saveHistoryAndSummary(history, { historyJsonPath, summaryMdPath });
}

// Standalone CLI support: node tests/hrm-shared/reporting/timewise_report_generator.js --json=<path> --url=<url> [--note="..."]
if (require.main === module) {
  const args = process.argv.slice(2);
  let jsonPath = path.join(TESTS_ROOT, 'attendance', 'playwright-results.json');
  let targetUrl = process.env.BASE_URL || 'http://localhost:3000';
  let scope = '';
  let note = '';
  let initOnly = false;

  args.forEach((arg) => {
    if (arg.startsWith('--json=')) jsonPath = path.resolve(arg.slice('--json='.length));
    if (arg.startsWith('--url=')) targetUrl = arg.slice('--url='.length);
    if (arg.startsWith('--scope=')) scope = arg.slice('--scope='.length);
    if (arg.startsWith('--note=')) note = arg.slice('--note='.length);
    if (arg === '--init') initOnly = true;
  });

  if (initOnly) {
    const out = initializeEmptyReport();
    console.log(`✅ Initialized Time-Wise Summary Report:\n${out.summaryMdPath}`);
    process.exit(0);
  }

  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ Playwright JSON results file not found: ${jsonPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  const { batch, summaryMdPath } = recordBatchFromPlaywrightJson({
    jsonOutput: raw,
    targetUrl,
    scope,
    note,
  });
  console.log(
    `✅ Recorded ${batch.batchId} (${batch.timestamp}) — ${batch.summary.passed}/${batch.summary.total} passed (${formatPassRate(batch.summary.passRate)}) in:\n${summaryMdPath}`
  );
}

module.exports = {
  DEFAULT_SUMMARY_MD_PATH,
  DEFAULT_HISTORY_JSON_PATH,
  classifySpecFile,
  formatLocalTimestamp,
  extractTestCasesFromPlaywrightJson,
  buildBatchRecord,
  renderTimewiseSummaryMarkdown,
  recordBatchFromPlaywrightJson,
  initializeEmptyReport,
  loadHistory,
  saveHistoryAndSummary,
};
