/**
 * Playwright's list output (green ✓, red ✘), with every failure kept on one line: file:line, title and
 * the whole error. Failures are listed again together at the end.
 * PW_FULL_ERRORS=1 brings back Playwright's own reporter, with code frames and call logs.
 */
const path = require('path');

const ANSI = /\u001b\[[0-9;]*m/g;
const colour = process.env.FORCE_COLOR !== '0' && !process.env.NO_COLOR && (process.stdout.isTTY || !!process.env.FORCE_COLOR);
const paint = (code, text) => (colour ? `\u001b[${code}m${text}\u001b[0m` : text);
const green = (text) => paint(32, text);
const red = (text) => paint(31, text);
const yellow = (text) => paint(33, text);
const grey = (text) => paint(90, text);

const oneLine = (error) => String(error?.message || error?.value || 'no message')
  .replace(ANSI, '').split(/\n\s*Call log:/)[0]
  .split('\n').map((line) => line.trim()).filter(Boolean).join(' ');

class LineReporter {
  constructor() {
    this.failures = [];
    this.done = 0;
    this.passed = 0;
    this.skipped = 0;
  }

  printsToStdio() {
    return true;
  }

  onBegin(config, suite) {
    this.started = Date.now();
    console.log(`\nRunning ${suite.allTests().length} tests using ${config.workers} worker(s)\n`);
    if (process.argv.includes('--list')) for (const test of suite.allTests()) console.log(`  ${this.name(test)}`);
  }

  name(test) {
    const [, project, , ...titles] = test.titlePath();
    const file = path.relative(process.cwd(), test.location.file);
    return `[${project}] › ${file}:${test.location.line}:${test.location.column} › ${titles.join(' › ')}`;
  }

  onTestEnd(test, result) {
    const number = String((this.done += 1)).padStart(3);
    const took = grey(`(${(result.duration / 1000).toFixed(1)}s)`);
    if (result.status === 'skipped') {
      this.skipped += 1;
      console.log(`  ${yellow('-')} ${number} ${grey(this.name(test))}`);
    } else if (result.status === test.expectedStatus) {
      this.passed += 1;
      console.log(`  ${green('✓')} ${number} ${grey(this.name(test))} ${took}`);
    } else {
      const errors = [...new Set(result.errors.map(oneLine))].join(' || ') || `ended as ${result.status}`;
      this.failed(`${this.name(test)} :: ${errors}`, number);
    }
  }

  failed(line, number = '   ') {
    this.failures.push(line);
    console.log(`  ${red('✘')} ${number} ${red(line)}`);
  }

  onError(error) {
    this.failed(`(outside any test) :: ${oneLine(error)}`);
  }

  onEnd() {
    if (process.argv.includes('--list')) return;
    console.log('');
    if (this.failures.length) {
      console.log(red(`  ${this.failures.length} failed`));
      for (const line of this.failures) console.log(`  ${red('✘')} ${line}`);
    }
    if (this.skipped) console.log(yellow(`  ${this.skipped} skipped`));
    console.log(green(`  ${this.passed} passed`) + grey(` (${((Date.now() - this.started) / 1000).toFixed(1)}s)`));
  }
}

module.exports = LineReporter;
