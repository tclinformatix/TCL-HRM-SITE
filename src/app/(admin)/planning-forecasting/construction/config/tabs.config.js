import dynamic from 'next/dynamic';
import { FEATURE_KEYS } from '@/core';

const ContractsTab = dynamic(() => import('../_features/contracts/ContractsTab'), { ssr: false });
const MeasurementsTab = dynamic(() => import('../_features/measurements/MeasurementsTab'), { ssr: false });
const VariationOrdersTab = dynamic(() => import('../_features/vo/VariationOrdersTab'), { ssr: false });

const IpcTab = dynamic(() => import('../_features/billing/ipc/IpcTab'), { ssr: false });
const RaTab = dynamic(() => import('../_features/billing/ra/RaTab'), { ssr: false });
const RevRecTab = dynamic(() => import('../_features/billing/revrec/RevRecTab'), { ssr: false });

const PackagesTab = dynamic(() => import('../_features/subcontracts/packages/PackagesTab'), { ssr: false });
const WorkOrdersTab = dynamic(() => import('../_features/subcontracts/work_orders/WorkOrdersTab'), { ssr: false });
const MaterialTab = dynamic(() => import('../_features/subcontracts/material/MaterialTab'), { ssr: false });

const DprTab = dynamic(() => import('../_features/site/dpr/DprTab'), { ssr: false });
const EquipmentTab = dynamic(() => import('../_features/site/equipment/EquipmentTab'), { ssr: false });
const ReconciliationTab = dynamic(() => import('../_features/site/reconciliation/ReconciliationTab'), { ssr: false });
const NormsTab = dynamic(() => import('../_features/site/norms/NormsTab'), { ssr: false });

const LedgerTab = dynamic(() => import('../_features/wip/ledger/LedgerTab'), { ssr: false });
const ReliefTab = dynamic(() => import('../_features/wip/relief/ReliefTab'), { ssr: false });
const ReportTab = dynamic(() => import('../_features/wip/report/ReportTab'), { ssr: false });

export const CONSTRUCTION_FEATURES = {
  [FEATURE_KEYS.CONSTRUCTION_CONTRACT]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.CONSTRUCTION_VO]: [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.CONSTRUCTION_BILLING]: [
    'view',
    'create',
    'update',
    'delete',
    'certify',
    'post',
    'reverse',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.CONSTRUCTION_SITE]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'verify',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.CONSTRUCTION_WIP]: [
    'view',
    'create',
    'update',
    'delete',
    'reverse',
    'audit-view',
    'audit-view-model',
  ],
};

export const CONSTRUCTION_TABS = [
  {
    key: 'contracts',
    label: 'Contracts',
    icon: 'solar:document-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
    permission: 'view',
    component: ContractsTab,
  },
  {
    key: 'measurements',
    label: 'Measurement',
    icon: 'solar:ruler-pen-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_SITE,
    permission: 'view',
    component: MeasurementsTab,
  },
  {
    key: 'billing',
    label: 'Billing (IPC / RA)',
    icon: 'solar:bill-list-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_BILLING,
    permission: 'view',
    defaultSubTab: 'ipc',
    subTabs: [
      {
        key: 'ipc',
        label: 'Client IPC',
        icon: 'solar:bill-check-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_BILLING,
        permission: 'view',
        component: IpcTab,
      },
      {
        key: 'ra',
        label: 'Subcontractor RA',
        icon: 'solar:bill-cross-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_BILLING,
        permission: 'view',
        component: RaTab,
      },
      {
        key: 'revrec',
        label: 'POC Revenue',
        icon: 'solar:pie-chart-2-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_BILLING,
        permission: 'view',
        component: RevRecTab,
      },
    ],
  },
  {
    key: 'vo',
    label: 'Variations',
    icon: 'solar:diagram-up-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_VO,
    permission: 'view',
    component: VariationOrdersTab,
  },
  {
    key: 'subcontracts',
    label: 'Subcontracts',
    icon: 'solar:users-group-rounded-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
    permission: 'view',
    defaultSubTab: 'packages',
    subTabs: [
      {
        key: 'packages',
        label: 'Packages',
        icon: 'solar:box-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
        permission: 'view',
        component: PackagesTab,
      },
      {
        key: 'work_orders',
        label: 'Work Orders',
        icon: 'solar:clipboard-list-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
        permission: 'view',
        component: WorkOrdersTab,
      },
      {
        key: 'material',
        label: 'Material to SC',
        icon: 'solar:transfer-horizontal-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
        permission: 'view',
        component: MaterialTab,
      },
    ],
  },
  {
    key: 'site',
    label: 'Site Execution',
    icon: 'solar:buildings-2-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_SITE,
    permission: 'view',
    defaultSubTab: 'dpr',
    subTabs: [
      {
        key: 'dpr',
        label: 'Daily Progress',
        icon: 'solar:notebook-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_SITE,
        permission: 'view',
        component: DprTab,
      },
      {
        key: 'equipment',
        label: 'Equipment',
        icon: 'solar:wheel-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_SITE,
        permission: 'view',
        component: EquipmentTab,
      },
      {
        key: 'reconciliation',
        label: 'Material Recon',
        icon: 'solar:scale-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_SITE,
        permission: 'view',
        component: ReconciliationTab,
      },
      {
        key: 'norms',
        label: 'Productivity',
        icon: 'solar:graph-new-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_SITE,
        permission: 'view',
        component: NormsTab,
      },
    ],
  },
  {
    key: 'wip',
    label: 'WIP',
    icon: 'solar:wallet-money-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_WIP,
    permission: 'view',
    defaultSubTab: 'ledger',
    subTabs: [
      {
        key: 'ledger',
        label: 'Balances & Ledger',
        icon: 'solar:notebook-bookmark-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_WIP,
        permission: 'view',
        component: LedgerTab,
      },
      {
        key: 'relief',
        label: 'Relief Documents',
        icon: 'solar:export-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_WIP,
        permission: 'view',
        component: ReliefTab,
      },
      {
        key: 'report',
        label: 'WIP Report',
        icon: 'solar:document-medicine-broken',
        feature: FEATURE_KEYS.CONSTRUCTION_WIP,
        permission: 'view',
        component: ReportTab,
      },
    ],
  },
];
