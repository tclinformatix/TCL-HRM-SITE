/**
 * Clean Live Terminal Reporter for Attendance Frontend SQA Suite
 *
 * Fixes Playwright's default `list` reporter left-truncating long suite/file paths
 * (which hid Test IDs like TC-AS-001 / TC-WS-V1-001 in narrow Windows terminals).
 *
 * Always prints every test on its own line starting with:
 *   #Serial  [TEST-ID]  Human-readable title  (duration)
 */

class CleanListReporter {
  constructor() {
    this.counter = 0;
    this.total = 0;
    this.failures = [];
  }

  onBegin(config, suite) {
    this.total = suite.allTests().length;
    const workers = config.workers || 1;
    console.log(`\nRunning ${this.total} tests using ${workers} worker${workers === 1 ? '' : 's'}\n`);
  }

  onTestEnd(test, result) {
    this.counter += 1;
    const serial = String(this.counter).padStart(String(this.total || 10).length, ' ');
    const fullTitle = test.title || '';
    const idMatch = fullTitle.match(/^(TC-[A-Z0-9-]+)/i);
    const testId = idMatch ? idMatch[1] : `TEST-${this.counter}`;
    const cleanTitle = fullTitle.replace(/^TC-[A-Z0-9-]+:\s*/i, '');

    const durationSec =
      result.duration >= 1000
        ? `${(result.duration / 1000).toFixed(1)}s`
        : `${result.duration}ms`;

    const isPassed = result.status === 'passed';
    const isSkipped = result.status === 'skipped';
    const icon = isPassed ? '✅' : isSkipped ? '⏭️' : '❌';
    const paddedId = `[${testId}]`.padEnd(15, ' ');

    // Keep line tidy without ever hiding the serial or Test ID
    const shortTitle = cleanTitle.length > 88 ? `${cleanTitle.slice(0, 85)}...` : cleanTitle;
    console.log(`  ${icon} #${serial}  ${paddedId} ${shortTitle} (${durationSec})`);

    if (!isPassed && !isSkipped) {
      const rawMsg = (result.error && result.error.message ? result.error.message : 'Assertion failed')
        .replace(/\u001b\[.*?m/g, '');
      const loc = test.location
        ? `${test.location.file.replace(/^.*[\\/](tests[\\/])/, '$1')}:${test.location.line}`
        : '';
      this.failures.push({
        serial: this.counter,
        testId,
        title: cleanTitle,
        loc,
        error: rawMsg,
      });
    }
  }

  onEnd(result) {
    if (this.failures.length > 0) {
      console.log('\n────────────────────────────────────────────────────');
      console.log(`❌ FAILED TEST DETAILS (${this.failures.length} of ${this.total})`);
      console.log('────────────────────────────────────────────────────');
      this.failures.forEach((f) => {
        const firstLines = f.error.split('\n').slice(0, 5).join('\n    ');
        console.log(`\n  Test #${f.serial}  [${f.testId}] — ${f.title}`);
        if (f.loc) console.log(`    File : ${f.loc}`);
        console.log(`    Error: ${firstLines}`);
      });
    }
    console.log('');
  }
}

module.exports = CleanListReporter;
