/**
 * Pure formula builder & live preview evaluator for UOM Conversion expressions.
 * Validates expressions strictly against allowed variables, functions, and arithmetic
 * operators before evaluating with test values.
 */

export function applyMaxDecimals(value, decimals = 3) {
  const str = String(value ?? '');
  if (str === '' || str === '-') return str;
  const dotIndex = str.indexOf('.');
  if (dotIndex !== -1 && str.length - dotIndex - 1 > decimals) {
    return str.substring(0, dotIndex + decimals + 1);
  }
  return str;
}

export function extractSymbolFromLabel(label) {
  if (!label) return '';
  const match = String(label).match(/\(([^)]+)\)/);
  return match ? match[1] : String(label);
}

export function translateFloorDivision(expr) {
  let result = String(expr || '');
  let index = result.indexOf('//');
  while (index !== -1) {
    let leftStart = index - 1;
    let parenCount = 0;
    while (leftStart >= 0) {
      const char = result[leftStart];
      if (char === ')') {
        parenCount += 1;
      } else if (char === '(') {
        parenCount -= 1;
      } else if (parenCount === 0 && ['+', '-', '*', '/', '%', ','].includes(char)) {
        break;
      }
      leftStart -= 1;
    }
    leftStart += 1;

    let rightEnd = index + 2;
    parenCount = 0;
    while (rightEnd < result.length) {
      const char = result[rightEnd];
      if (char === '(') {
        parenCount += 1;
      } else if (char === ')') {
        parenCount -= 1;
      } else if (parenCount === 0 && ['+', '-', '*', '/', '%', ','].includes(char)) {
        break;
      }
      rightEnd += 1;
    }

    const leftOperand = result.substring(leftStart, index).trim();
    const rightOperand = result.substring(index + 2, rightEnd).trim();
    const replacement = `Math.floor((${leftOperand}) / (${rightOperand}))`;
    result = result.substring(0, leftStart) + replacement + result.substring(rightEnd);
    index = result.indexOf('//');
  }
  return result;
}

export function substituteTestValues(expr, testValues = {}) {
  if (!expr || !String(expr).trim()) return '';
  let replaced = String(expr);
  const keys = Object.keys(testValues || {}).sort((a, b) => b.length - a.length);
  keys.forEach((key) => {
    const regex = new RegExp(`\\b${key}\\b`, 'g');
    const raw = testValues[key];
    const val = raw !== '' && raw !== undefined && raw !== null ? String(raw) : '0';
    replaced = replaced.replace(regex, val);
  });
  return replaced;
}

export function isFormulaError(evalResult) {
  return evalResult === 'Invalid chars' || evalResult === 'Syntax error' || evalResult === 'Error';
}

export function evaluateFormula(
  expr,
  { variableTypes = {}, allowedFunctions = {}, testValues = {} } = {}
) {
  if (!expr || !String(expr).trim()) return '—';
  try {
    const allowedIdentifiers = new Set([
      ...Object.keys(variableTypes || {}),
      ...Object.keys(allowedFunctions || {}),
      'Math',
    ]);

    const identifiers = String(expr).match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    if (identifiers.some((token) => !allowedIdentifiers.has(token))) {
      return 'Invalid chars';
    }

    const sanitized = String(expr)
      .replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, '')
      .replace(/\s+/g, '');

    if (!/^[0-9.+\-*/%(),]*$/.test(sanitized)) {
      return 'Invalid chars';
    }

    const jsExpr = translateFloorDivision(String(expr));
    const varKeys = Object.keys(variableTypes || {});
    const varValues = varKeys.map((k) => parseFloat(testValues[k] ?? '1'));

    if (varValues.some((v) => Number.isNaN(v))) {
      return 'Input error';
    }

    const fnArgs = [...varKeys, 'min', 'max', 'abs', 'round', `return (${jsExpr})`];
    const runEval = new Function(...fnArgs);

    const min = Math.min;
    const max = Math.max;
    const abs = Math.abs;
    const round = (val, precision = 0) => {
      const factor = Math.pow(10, precision);
      return Math.round(val * factor) / factor;
    };

    const result = runEval(...varValues, min, max, abs, round);

    return typeof result === 'number' && Number.isFinite(result)
      ? result.toFixed(4).replace(/\.?0+$/, '')
      : 'Error';
  } catch {
    return 'Syntax error';
  }
}
