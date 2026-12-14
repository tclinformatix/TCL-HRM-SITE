import dynamic from 'next/dynamic';
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

const OvertimeTypeTab = dynamic(
  () => import('../../overtime-type/OvertimeTypeTab'),
  { ssr: false }
);
const OvertimeRecordTab = dynamic(
  () => import('../../overtime-record/OvertimeRecordTab'),
  { ssr: false }
);

/**
 * Module Configuration: Overtime Management Hub (Archetype B)
 * Multi-CRUD tabbed hub coordinating Overtime Types and Overtime Records.
 */
export const OVERTIME_HUB_CONFIG = defineModuleConfig(FEATURE_KEYS.OVERTIME, {
  modelName: 'Overtime',
  title: 'Overtime Management',
  subName: 'Attendance',
  guideId: 'overtime',
});

/**
 * Declarative Tab Descriptors for CrudTabs
 * Each tab binds to its own independent RBAC feature key via `feature` + `permission`.
 */
export const OVERTIME_TABS = [
  {
    key: 'overtime-type',
    label: 'Overtime Type',
    icon: 'solar:settings-broken',
    guideAnchor: 'overtime.tab.type',
    feature: FEATURE_KEYS.OVERTIME_TYPE,
    permission: 'view',
    component: OvertimeTypeTab,
  },
  {
    key: 'overtime-record',
    label: 'Overtime Record',
    icon: 'solar:clock-square-broken',
    guideAnchor: 'overtime.tab.record',
    feature: FEATURE_KEYS.OVERTIME_RECORD,
    permission: 'view',
    component: OvertimeRecordTab,
  },
];

export default OVERTIME_HUB_CONFIG;
