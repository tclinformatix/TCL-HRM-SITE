import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { FEATURE_KEYS } from '@/config/featuresRegistry';

import { OVERTIME_HUB_CONFIG, OVERTIME_TABS } from '../config/module.config';
import OvertimeManagementPage from '../page';

const isComponentLike = (c) =>
  typeof c === 'function' || (typeof c === 'object' && c !== null);

describe('Overtime Management Hub Contracts (Archetype B)', () => {
  testModuleConfig(OVERTIME_HUB_CONFIG);

  it('registers overtime hub metadata cleanly', () => {
    expect(OVERTIME_HUB_CONFIG.featureName).toBe(FEATURE_KEYS.OVERTIME);
    expect(OVERTIME_HUB_CONFIG.title).toBe('Overtime Management');
    expect(OVERTIME_HUB_CONFIG.guideId).toBe('overtime');
  });

  it('declares both overtime tabs with independent RBAC features and guidance anchors', () => {
    expect(OVERTIME_TABS).toHaveLength(2);

    const [typeTab, recordTab] = OVERTIME_TABS;
    expect(typeTab).toMatchObject({
      key: 'overtime-type',
      label: 'Overtime Type',
      guideAnchor: 'overtime.tab.type',
      feature: FEATURE_KEYS.OVERTIME_TYPE,
      permission: 'view',
    });
    expect(isComponentLike(typeTab.component)).toBe(true);
    expect(recordTab).toMatchObject({
      key: 'overtime-record',
      label: 'Overtime Record',
      guideAnchor: 'overtime.tab.record',
      feature: FEATURE_KEYS.OVERTIME_RECORD,
      permission: 'view',
    });
    expect(isComponentLike(recordTab.component)).toBe(true);
  });

  it('exports OvertimeManagementPage React component', () => {
    expect(typeof OvertimeManagementPage).toBe('function');
  });
});
