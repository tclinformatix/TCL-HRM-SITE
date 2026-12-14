/**
 * Playwright Custom Reporter — Auto-Records Time-Wise Batches on Direct `npx playwright test` Runs
 *
 * Ensures that even when tests are executed directly via `npx playwright test` (e.g. running
 * 2+ features together across `tests/test_attendance` + `tests/employee-hierarchy.spec.js`),
 * a single-timestamp batch with full Module & Sub-Module breakdown is appended to:
 *   tests/document/report_timewise_summary.md
 *
 * Automatically skips `--list` dry runs and skips when `SKIP_TIMEWISE_REPORTER=1`
 * (used when `attendance_test_runner.js` records the batch directly with extra CLI metadata).
 */

const {
  classifySpecFile,
  formatLocalTimestamp,
  buildBatchRecord,
  loadHistory,
  saveHistoryAndSummary,
  DEFAULT_HISTORY_JSON_PATH,
  DEFAULT_SUMMARY_MD_PATH,
} = require('./timewise_report_generator');

class TimewiseBatchReporter {
  constructor(options = {}) {
    this.options = options || {};
    this.testCases = [];
    this.startedAt = null;
    this.serial = 0;
    this.baseURL = process.env.BASE_URL || 'http://localhost:3000';
    this.isListMode = false;
  }

  onBegin(config) {
    this.startedAt = new Date();
    this.isListMode = Array.isArray(config?.argv) && config.argv.includes('--list');
    if (config?.projects?.[0]?.use?.baseURL) {
      this.baseURL = process.env.BASE_URL || config.projects[0].use.baseURL;
    }
  }

  onTestEnd(test, result) {
    if (this.isListMode || process.env.SKIP_TIMEWISE_REPORTER === '1') return;

    this.serial += 1;
    const rawFile = test?.location?.file || 'unknown.spec.js';
    const classification = classifySpecFile(rawFile);
    const title = String(test?.title || `Test #${this.serial}`);
    const idMatch = title.match(/^(TC-[A-Z0-9-]+)/i);
    const testId = idMatch ? idMatch[1] : `TEST-${this.serial}`;

    const rawStatus = result?.status || 'failed';
    let outcome = 'failed';
    if (rawStatus === 'passed') outcome = 'passed';
    else if (rawStatus === 'skipped') outcome = 'skipped';

    let errorSummary = '';
    if (outcome === 'failed') {
      const msg = result?.error?.message || (result?.errors?.[0]?.message) || 'Assertion failed';
      errorSummary = String(msg).replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].trim().slice(0, 140);
    }

    this.testCases.push({
      serial: this.serial,
      testId,
      title,
      file: rawFile.replace(/\\/g, '/'),
      ...classification,
      outcome,
      durationMs: Number(result?.duration) || 0,
      error: errorSummary,
    });
  }

  onEnd() {
    if (this.isListMode || process.env.SKIP_TIMEWISE_REPORTER === '1') return;
    if (this.testCases.length === 0) return;

    const batchTimestamp = formatLocalTimestamp(this.startedAt || new Date());
    const durationMs = this.startedAt ? Date.now() - this.startedAt.getTime() : 0;
    const historyJsonPath = this.options.historyJsonPath || DEFAULT_HISTORY_JSON_PATH;
    const summaryMdPath = this.options.summaryMdPath || DEFAULT_SUMMARY_MD_PATH;

    const history = loadHistory(historyJsonPath);
    const batch = buildBatchRecord({
      batchNumber: history.batches.length + 1,
      runId: `RUN-${Date.now().toString().slice(-6)}`,
      timestamp: batchTimestamp,
      targetUrl: this.baseURL,
      scope: process.env.TIMEWISE_SCOPE || '',
      note: process.env.TIMEWISE_NOTE || '',
      durationMs,
      testCases: this.testCases,
    });

    history.batches.push(batch);
    saveHistoryAndSummary(history, { historyJsonPath, summaryMdPath });
    console.log(`\n📈 Time-Wise Batch Summary updated (${batch.batchId} @ ${batch.timestamp}):\n${summaryMdPath}`);
  }
}

module.exports = TimewiseBatchReporter;
