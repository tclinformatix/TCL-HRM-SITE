import { describe, it, expect } from 'vitest';
import { smartHumanizeLabel, parseDropdownOptions } from '@/core/config/dropdownRegistry';

describe('Universal Smart Dropdown Label Humanizer', () => {
  describe('smartHumanizeLabel()', () => {
    it('converts single ALL_CAPS words to Title Case', () => {
      expect(smartHumanizeLabel('INCREMENT')).toBe('Increment');
      expect(smartHumanizeLabel('DECREMENT')).toBe('Decrement');
      expect(smartHumanizeLabel('PENDING')).toBe('Pending');
      expect(smartHumanizeLabel('APPROVED')).toBe('Approved');
    });

    it('converts UPPER_SNAKE_CASE to spaced Title Case', () => {
      expect(smartHumanizeLabel('IN_PROGRESS')).toBe('In Progress');
      expect(smartHumanizeLabel('NOT_APPLICABLE')).toBe('Not Applicable');
      expect(smartHumanizeLabel('PROBATION_PERIOD')).toBe('Probation Period');
    });

    it('preserves known business acronyms and short codes', () => {
      expect(smartHumanizeLabel('HR')).toBe('HR');
      expect(smartHumanizeLabel('IT')).toBe('IT');
      expect(smartHumanizeLabel('PM')).toBe('PM');
      expect(smartHumanizeLabel('CEO')).toBe('CEO');
      expect(smartHumanizeLabel('VAT')).toBe('VAT');
      expect(smartHumanizeLabel('TIN')).toBe('TIN');
      expect(smartHumanizeLabel('BOQ')).toBe('BOQ');
      expect(smartHumanizeLabel('QC')).toBe('QC');
      expect(smartHumanizeLabel('GRN')).toBe('GRN');
    });

    it('preserves acronyms within compound strings', () => {
      expect(smartHumanizeLabel('HR_MANAGER')).toBe('HR Manager');
      expect(smartHumanizeLabel('IT_SUPPORT')).toBe('IT Support');
    });

    it('leaves mixed-case and already formatted strings untouched', () => {
      expect(smartHumanizeLabel('Civil Engineering')).toBe('Civil Engineering');
      expect(smartHumanizeLabel('Project Manager (PM)')).toBe('Project Manager (PM)');
      expect(smartHumanizeLabel('Tanvir Constructions Limited')).toBe('Tanvir Constructions Limited');
      expect(smartHumanizeLabel('Active')).toBe('Active');
      expect(smartHumanizeLabel('Inactive')).toBe('Inactive');
    });

    it('gracefully handles empty or non-string values', () => {
      expect(smartHumanizeLabel('')).toBe('');
      expect(smartHumanizeLabel(null)).toBe(null);
      expect(smartHumanizeLabel(undefined)).toBe(undefined);
    });
  });

  describe('parseDropdownOptions() with Smart Humanizer', () => {
    it('humanizes key-value dictionary options from backend static utils', () => {
      const rawData = {
        appraisal_types: {
          increment: 'INCREMENT',
          decrement: 'DECREMENT',
        },
      };

      const options = parseDropdownOptions(rawData, { responseKey: 'appraisal_types' });

      expect(options).toEqual([
        { value: 'increment', label: 'Increment', raw: { key: 'increment', val: 'INCREMENT' } },
        { value: 'decrement', label: 'Decrement', raw: { key: 'decrement', val: 'DECREMENT' } },
      ]);
    });

    it('preserves acronyms in dictionary options', () => {
      const rawData = {
        departments: {
          hr: 'HR',
          it: 'IT',
        },
      };

      const options = parseDropdownOptions(rawData, { responseKey: 'departments' });

      expect(options).toEqual([
        { value: 'hr', label: 'HR', raw: { key: 'hr', val: 'HR' } },
        { value: 'it', label: 'IT', raw: { key: 'it', val: 'IT' } },
      ]);
    });

    it('honors humanize: false to retain raw uppercase formatting', () => {
      const rawData = {
        appraisal_types: {
          increment: 'INCREMENT',
        },
      };

      const options = parseDropdownOptions(rawData, {
        responseKey: 'appraisal_types',
        humanize: false,
      });

      expect(options).toEqual([
        { value: 'increment', label: 'INCREMENT', raw: { key: 'increment', val: 'INCREMENT' } },
      ]);
    });

    it('honors custom formatLabel overrides', () => {
      const rawData = {
        appraisal_types: {
          increment: 'INCREMENT',
        },
      };

      const options = parseDropdownOptions(rawData, {
        responseKey: 'appraisal_types',
        formatLabel: (val) => `Type: ${val.toLowerCase()}`,
      });

      expect(options).toEqual([
        { value: 'increment', label: 'Type: increment', raw: { key: 'increment', val: 'INCREMENT' } },
      ]);
    });
  });
});
