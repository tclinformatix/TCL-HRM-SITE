/**
 * Form layout of the open modal (or, with no modal, of the page). Runs in the browser and uses nothing
 * from outside itself. Returns { title, width, labels, misaligned, repeated }.
 */
function formLayout() {
  const shown = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const modal = [...document.querySelectorAll('.modal.show .modal-dialog')].pop();
  const root = modal || document.body;
  const clean = (text) => (text || '').trim().split('\n')[0].replace(/\s*[*:]\s*$/, '').trim();
  const isColumn = (el) => /(^|\s)col(-(sm|md|lg|xl|xxl))?(-(\d+|auto))?(\s|$)/.test(el.getAttribute('class') || '');
  const inputBoxOf = (col) => [...col.querySelectorAll('*')].find((el) => {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return box.height >= 20 && box.height <= 60 && box.width >= 60 && !['LABEL', 'BUTTON'].includes(el.tagName)
      && style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderBottomWidth) > 0;
  })?.getBoundingClientRect();

  // a label wrapped in another label reads as one on screen
  const outer = (el) => [...el.querySelectorAll('label')].filter((l) => !l.parentElement.closest('label'));

  const misaligned = [];
  for (const row of root.querySelectorAll('.row')) {
    const fields = [...row.children].filter((col) => isColumn(col) && shown(col) && outer(col).length === 1)
      .map((col) => ({ name: clean(col.querySelector('label').innerText), top: col.getBoundingClientRect().top, input: inputBoxOf(col) }))
      .filter((f) => f.input);
    for (const first of fields) {
      for (const other of fields.slice(fields.indexOf(first) + 1)) {
        if (Math.abs(first.top - other.top) > 8) continue; // not on the same line
        const down = Math.round(other.input.top - first.input.top);
        const tall = Math.round(other.input.height - first.input.height);
        if (Math.abs(down) > 3) misaligned.push(`"${first.name}" and "${other.name}" are on one line but their boxes are ${Math.abs(down)}px apart`);
        else if (Math.abs(tall) > 3) misaligned.push(`"${first.name}" and "${other.name}" are on one line but their boxes differ by ${Math.abs(tall)}px in height`);
      }
    }
  }

  const count = (items) => items.reduce((seen, item) => seen.set(item, (seen.get(item) || 0) + 1), new Map());
  const twice = (items) => [...count(items)].filter(([, n]) => n > 1);
  const labels = outer(root).filter(shown)
    .filter((l) => !l.control || !['checkbox', 'radio'].includes(l.control.type)).map((l) => clean(l.innerText)).filter(Boolean);
  // help lines and headings; table cells repeat by nature, so they are left out
  const texts = [...root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,small,.form-text,.alert')]
    .filter((el) => shown(el) && !el.closest('table') && !el.querySelector('p,small,.form-text'))
    .map((el) => el.innerText.trim().replace(/\s+/g, ' ')).filter((t) => t.length > 15);
  // a modal has each label once; a page may hold several forms, so only its texts are compared
  const repeated = [
    ...(modal ? twice(labels).map(([name, n]) => `the field "${name}" appears ${n} times`) : []),
    ...twice(texts).map(([text, n]) => `"${text.slice(0, 80)}" is written ${n} times`),
  ];
  return {
    title: clean(modal?.querySelector('.modal-title, .modal-header')?.innerText),
    width: modal ? Math.round(modal.getBoundingClientRect().width) : 0,
    labels, misaligned: [...new Set(misaligned)], repeated,
  };
}

module.exports = formLayout;
