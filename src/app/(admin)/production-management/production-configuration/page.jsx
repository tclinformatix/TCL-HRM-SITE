'use client';

import CompanyConfigPage from '@/components/config/CompanyConfigPage';
import { productionConfigApi } from '@/components/production/productionApi';
import { PRODUCTION_CONFIGURATION_CONFIG } from './config/module.config';

const SECTIONS = [
  {
    title: 'Work in Progress & Conversion',
    icon: 'solar:buildings-3-broken',
    description:
      'Components issued to an order are carried in WIP; labour, machine and overhead are charged to WIP at work-center rates against the absorbed accounts.',
    fields: [
      {
        key: 'wip_account',
        label: 'Production WIP',
        kind: 'account',
        required: true,
      },
      {
        key: 'absorbed_labour_account',
        label: 'Absorbed Labour',
        kind: 'account',
      },
      {
        key: 'absorbed_machine_account',
        label: 'Absorbed Machine',
        kind: 'account',
      },
      {
        key: 'absorbed_overhead_account',
        label: 'Absorbed Overhead',
        kind: 'account',
      },
    ],
  },
  {
    title: 'Variances & Losses',
    icon: 'solar:chart-square-broken',
    fields: [
      {
        key: 'production_variance_account',
        label: 'Production Variance',
        kind: 'account',
        required: true,
        help: 'WIP left over when an order is closed.',
      },
      {
        key: 'overhead_variance_account',
        label: 'Overhead Under/Over Absorption',
        kind: 'account',
      },
      {
        key: 'scrap_loss_account',
        label: 'Scrap / Normal Loss',
        kind: 'account',
      },
    ],
  },
  {
    title: 'Overhead True-up — Actual Spend',
    icon: 'solar:scale-broken',
    description:
      'At month end, what the plant cost centers booked to these expense accounts is compared with what operation logs absorbed; the gap goes to Overhead Under/Over Absorption. Leave a kind empty to skip it.',
    fields: [
      {
        key: 'labour_spend_accounts',
        label: 'Labour Spend Accounts',
        kind: 'accounts',
        help: 'Plant salaries, wages, overtime.',
      },
      {
        key: 'machine_spend_accounts',
        label: 'Machine Spend Accounts',
        kind: 'accounts',
        help: 'Machine hire, fuel, repairs.',
      },
      {
        key: 'overhead_spend_accounts',
        label: 'Overhead Spend Accounts',
        kind: 'accounts',
        help: 'Power, plant rent, supervision.',
      },
    ],
  },
  {
    title: 'Journal & Defaults',
    icon: 'solar:notebook-broken',
    fields: [
      {
        key: 'production_journal',
        label: 'Production Journal',
        kind: 'journal',
        required: true,
      },
      {
        key: 'default_plant_warehouse',
        label: 'Default Plant Warehouse',
        kind: 'warehouse',
      },
      {
        key: 'default_cost_center',
        label: 'Plant Cost Center',
        kind: 'costCenter',
      },
      {
        key: 'co_product_cost_method',
        label: 'Co-product Costing',
        kind: 'select',
        defaultValue: 'BOM_SHARE',
        options: [
          { value: 'BOM_SHARE', label: 'Cost share set on the BOM' },
          { value: 'QUANTITY', label: 'In proportion to quantity' },
        ],
      },
      {
        key: 'allow_over_production_percent',
        label: 'Allowed Over-production %',
        kind: 'number',
        defaultValue: '10',
      },
    ],
  },
];

const ProductionConfigurationPage = () => (
  <CompanyConfigPage
    config={PRODUCTION_CONFIGURATION_CONFIG}
    featureName="production-configuration"
    title="Production Configuration"
    subName="Production Management"
    setupTitle="Production Accounting Configuration Setup"
    api={productionConfigApi}
    sections={SECTIONS}
    guideId="production-configuration"
  />
);

export default ProductionConfigurationPage;
