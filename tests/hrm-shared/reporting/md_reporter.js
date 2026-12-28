/**
 * Markdown results of a Playwright run. Nothing else is written.
 *
 * * tests/hrm-ui-functional/reports/<spec>.md  every test of that file in the last run.
 * * tests/full-test-result.md                  failed tests and known bugs only, "Browser tests"
 *                                              section. A run changes only the tests it ran.
 *
 * The system tests write the same files: tests/hrm-system-tests/core/report.py.
 */
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '../../..');
const TESTS_ROOT = path.join(REPO_ROOT, 'tests');
const REPORTS_DIR = path.join(TESTS_ROOT, 'hrm-ui-functional', 'reports');
const FULL_RESULT = path.join(TESTS_ROOT, 'full-test-result.md');
const START = '<!-- browser:start -->';
const END = '<!-- browser:end -->';
const INTRO = '# Full test result\n\nFailed tests and known bugs only. A test type appears once it has been run.';
const HEADER = '| Test ID | Status | Folder path | Expected result | Actual result |\n|---|---|---|---|---|';
const STATUS = { failed: 'Failed', xfailed: 'Known bug' };
const LABEL = { ...STATUS, skipped: 'Blocked' }; // per-file reports: not checked, with the reason
const MAIN_PROJECT = 'Desktop-1920x1080';

/** One line that cannot break a Markdown table. */
function cell(text, limit = 300) {
  let line = String(text ?? '').split(/\s+/).filter(Boolean).join(' ');
  if (line.length > limit) line = `${line.slice(0, limit - 3)}...`;
  return line.replace(/\|/g, '\\|');
}

/** The error without colours, code frame or call log. */
function message(error) {
  const text = String(error?.message || error?.value || '').replace(/\u001b\[[0-9;]*m/g, '');
  return text.split(/\n\s*Call log:/)[0].split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5).join(' ');
}

function outcomeOf(test, result) {
  if (result.status === 'skipped' || result.status === 'interrupted') return 'skipped';
  if (test.expectedStatus === 'failed') return result.status === 'passed' ? 'failed' : 'xfailed';
  return result.status === 'passed' ? 'passed' : 'failed';
}

function toRecord(test, result) {
  const project = test.parent.project()?.name || '';
  const [, id, rest] = test.title.match(/^(TC-[A-Za-z0-9-]+)\s*[:|\-–—]?\s*(.*)$/) || [null, '', test.title];
  const outcome = outcomeOf(test, result);
  const annotations = [...(result.annotations || []), ...test.annotations];
  const note = (type) => annotations.find((a) => a.type === type)?.description || '';
  let actual = 'As expected';
  if (outcome === 'failed') actual = message(result.error) || 'The test passed although it is marked as a known bug.';
  if (outcome === 'xfailed') actual = `${message(result.error)} ${note('fail')}`.trim();
  if (outcome === 'skipped') actual = note('skip') || note('fixme') || 'Not run';
  const suffix = project && project !== MAIN_PROJECT && project !== 'setup' ? ` [${project}]` : '';
  return {
    testId: `${id || test.title}${suffix}`,
    path: path.relative(REPO_ROOT, test.location.file).replace(/\\/g, '/'),
    outcome,
    url: note('url'),
    expected: rest || test.title,
    actual,
    setup: project === 'setup',
  };
}

function writeFileReports(records, folder = REPORTS_DIR) {
  const byFile = new Map();
  for (const r of records) byFile.set(r.path, [...(byFile.get(r.path) || []), r]);
  for (const [file, rows] of byFile) {
    const name = file.replace(/^tests\//, '').replace(/^hrm-ui-functional\//, '')
      .replace(/(\.spec)?\.js$/, '').replace(/\//g, '-');
    const counts = ['passed', 'failed', 'xfailed', 'skipped']
      .map((o) => [rows.filter((r) => r.outcome === o).length, o])
      .filter(([n]) => n).map(([n, o]) => `${n} ${o}`).join(', ');
    const lines = [
      `# ${file}`, '', counts, '',
      '| Test ID | Result | Link | Expected result | Actual result |', '|---|---|---|---|---|',
      ...rows.map((r) => `| ${cell(r.testId)} | ${LABEL[r.outcome] || r.outcome.replace(/^./, (c) => c.toUpperCase())} `
        + `| ${cell(r.url)} | ${cell(r.expected)} | ${cell(r.actual)} |`),
    ];
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, `${name}.md`), `${lines.join('\n')}\n`, 'utf-8');
  }
}

/** The table rows of a section, keyed by path and test id. */
function rowsOf(section) {
  const rows = new Map();
  for (const line of section.split('\n')) {
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    if (cells.length === 7 && !['Test ID', '---'].includes(cells[1])) rows.set(`${cells[3]}\n${cells[1]}`, line);
  }
  return rows;
}

function updateFullResult(records, target = FULL_RESULT) {
  const text = fs.existsSync(target) ? fs.readFileSync(target, 'utf-8') : `${INTRO}\n`;
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  const found = from >= 0 && to > from;
  const rows = found ? rowsOf(text.slice(from, to)) : new Map();

  for (const r of records) {
    const key = `${cell(r.path)}\n${cell(r.testId)}`;
    if (STATUS[r.outcome]) {
      rows.set(key, `| ${cell(r.testId)} | ${STATUS[r.outcome]} | ${cell(r.path)} | ${cell(r.expected)} | ${cell(r.actual)} |`);
    } else if (r.outcome === 'passed') rows.delete(key);
    // a skipped test was not checked: what was known about it stays
  }
  for (const key of rows.keys()) if (!fs.existsSync(path.join(REPO_ROOT, key.split('\n')[0]))) rows.delete(key);

  const body = rows.size
    ? [HEADER, ...[...rows.keys()].sort().map((k) => rows.get(k))].join('\n')
    : 'No failed tests or known bugs.';
  const block = `${START}\n## Browser tests\n\n${body}\n${END}`;
  const next = found
    ? text.slice(0, from) + block + text.slice(to + END.length)
    : `${text.trimEnd()}\n\n${block}\n`;
  fs.writeFileSync(target, next, 'utf-8');
}

class MarkdownReporter {
  constructor() {
    this.results = new Map();
  }

  printsToStdio() {
    return false;
  }

  onTestEnd(test, result) {
    this.results.set(test.id, toRecord(test, result));
  }

  onEnd() {
    // the sign-in step is only worth a row when it failed
    const records = [...this.results.values()].filter((r) => !r.setup || r.outcome !== 'passed');
    if (!records.length) return;
    writeFileReports(records);
    updateFullResult(records);
    console.log(`\nPer test file : ${REPORTS_DIR}\nFailed only   : ${FULL_RESULT}`);
  }
}

module.exports = MarkdownReporter;
Object.assign(module.exports, { toRecord, writeFileReports, updateFullResult, cell });
