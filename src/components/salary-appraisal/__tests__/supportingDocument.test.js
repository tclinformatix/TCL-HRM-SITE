import { describe, it, expect } from 'vitest';
import { documentField, withDocument } from '../supportingDocument';
import { buildHrSalaryAppraisalDetailsSections } from '@/app/(admin)/salary-appraisal/hr-salary-appraisal/config/detail.config';

const file = (name, size = 1) => {
  const result = new File(['x'], name);
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('supporting document', () => {
  it('is optional, and limited to 10MB PDF, Word and image files', () => {
    expect(documentField.safeParse(null).success).toBe(true);
    expect(documentField.safeParse(undefined).success).toBe(true);
    expect(documentField.safeParse(file('Review.PDF')).success).toBe(true);
    expect(documentField.safeParse(file('sheet.xlsx')).error.issues[0].message).toContain('Only PDF');
    expect(documentField.safeParse(file('big.pdf', 10 * 1024 * 1024 + 1)).error.issues[0].message).toContain('10MB');
  });

  it('keeps the payload as JSON without a file', () => {
    const payload = { final_salary: '1.00' };
    expect(withDocument(payload, null)).toBe(payload);
  });

  it('builds FormData with a file, sending null as blank', () => {
    const body = withDocument({ final_salary: '1.00', effective_to: null, exclude: false }, file('a.pdf'));
    expect([body.get('final_salary'), body.get('effective_to'), body.get('exclude')]).toEqual(['1.00', '', 'false']);
    expect(body.get('document').name).toBe('a.pdf');
  });

  it('shows on the appraisal details only when there is one', () => {
    const field = (details) =>
      buildHrSalaryAppraisalDetailsSections(details)
        .flatMap((s) => s.fields)
        .find((f) => f.label === 'Supporting Document');
    expect(field({}).hidden).toBe(true);
    expect(field({ document: 'https://files.test/a.pdf' })).toMatchObject({ hidden: false, type: 'download' });
  });
});
