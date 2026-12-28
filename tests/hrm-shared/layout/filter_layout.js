/**
 * What is wrong with the layout of the page's "Filters" card, as a list of sentences (empty = fine).
 * Open the card first. Runs in the browser, so it uses nothing from outside itself; both suites load it
 * (Playwright specs by require, the Python page sweep by reading this file).
 */
function filterLayoutProblems() {
  const isColumn = (el) => /(^|\s)col(-(sm|md|lg|xl|xxl))?(-(\d+|auto))?(\s|$)/.test(el.getAttribute('class') || '');
  const nameOf = (el) => (el.querySelector('label')?.innerText || el.innerText || 'field').trim().split('\n')[0].replace(/\s*\*$/, '');
  // the box the user sees: the outermost bordered element of input size, whatever component drew it
  const inputBoxOf = (col) => [...col.querySelectorAll('*')].find((el) => {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return box.height >= 20 && box.height <= 80 && box.width >= 60 && el.tagName !== 'LABEL'
      && style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderBottomWidth) > 0;
  })?.getBoundingClientRect();
  const problems = [];
  const wide = window.innerWidth >= 1200;

  for (const header of document.querySelectorAll('.card-header')) {
    if (!/^\s*Filters/.test(header.innerText)) continue;
    const row = header.closest('.card')?.querySelector('.card-body .row');
    if (!row) continue;
    const columns = [...row.querySelectorAll('div')].filter(isColumn);

    // 1. Grid structure: a column belongs in a row. A column inside a column gets a fraction of a fraction.
    for (const col of columns) {
      for (let up = col.parentElement; up && up !== row; up = up.parentElement) {
        if (up.classList.contains('row')) break;
        if (isColumn(up)) { problems.push(`"${nameOf(col)}" is a grid column inside another column with no row`); break; }
      }
    }

    const fields = columns
      .filter((col) => !columns.some((other) => other !== col && col.contains(other)))
      .map((col) => ({ name: nameOf(col), box: col.getBoundingClientRect(), input: inputBoxOf(col) }))
      .filter((f) => f.box.width > 0 && f.box.height > 0);

    // 2. Every box has the same height.
    const boxed = fields.filter((f) => f.input);
    const heights = boxed.map((f) => f.input.height);
    if (boxed.length > 1 && Math.max(...heights) - Math.min(...heights) > 2) {
      problems.push(`filter boxes differ in height: ${boxed.map((f) => `${f.name} ${Math.round(f.input.height)}px`).join(', ')}`);
    }

    // 3. Size: on a desktop a filter narrower than this cuts off its own placeholder.
    if (wide) {
      for (const f of fields) {
        if (f.box.width < 150) problems.push(`"${f.name}" is only ${Math.round(f.box.width)}px wide`);
      }
      // 4. Alignment: up to four filters share one line.
      const bottoms = fields.map((f) => f.box.bottom);
      if (fields.length > 1 && fields.length <= 4 && Math.max(...bottoms) - Math.min(...bottoms) > 4) {
        problems.push(`filters are not on one line: ${fields.map((f) => `${f.name} at ${Math.round(f.box.bottom)}px`).join(', ')}`);
      }
    }
  }
  return problems;
}

/**
 * One sentence for several screen sizes: the same problem at many widths is said once, with the widths.
 * `found` is [[viewport name, problems], ...]. Returns '' when there is nothing wrong.
 */
filterLayoutProblems.summary = (found) => {
  const same = new Map();
  for (const [viewport, problems] of found) {
    for (const problem of problems) {
      const key = problem.replace(/\d+px/g, '#px');
      if (!same.has(key)) same.set(key, { example: problem, sizes: [] });
      same.get(key).sizes.push(viewport.match(/\((\d+x\d+)\)/)?.[1] || viewport);
    }
  }
  return [...same.values()].map((s) => `${s.example} [at ${s.sizes.join(', ')}]`).join('; ');
};

module.exports = filterLayoutProblems;
