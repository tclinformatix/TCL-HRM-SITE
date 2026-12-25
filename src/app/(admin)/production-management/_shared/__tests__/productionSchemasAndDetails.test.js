import { describe, it, expect } from 'vitest';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { workCenterSchema } from '@/components/production/WorkCenterModal';
import { rateSchema } from '@/components/production/RateModal';
import { buildRoutingSchema } from '@/components/production/RoutingModal';
import { bomSchema } from '../../bom/config/form.config';
import {
  buildOrderSchema,
  logSchema,
} from '../../production-orders/config/form.config';
import { trueUpSchema } from '../../overhead-true-up/config/form.config';
import { mrpRunSchema } from '@/components/production/MrpRunModal';
import { mrpRequisitionSchema } from '@/components/production/MrpRequisitionModal';

import ProductionConfigurationPage from '../../production-configuration/page.jsx';
import WorkCentersPage from '../../work-centers/page.jsx';
import WorkCenterDetailPage from '../../work-centers/[id]/page.jsx';
import RoutingsPage from '../../routings/page.jsx';
import RoutingDetailPage from '../../routings/[id]/page.jsx';
import BomListPage from '../../bom/page.jsx';
import BomDetailPage from '../../bom/[id]/page.jsx';
import ProductionOrderListPage from '../../production-orders/page.jsx';
import ProductionOrderDetailPage from '../../production-orders/[id]/page.jsx';
import ProductionExecutionPage from '../../production-execution/page.jsx';
import ProductionReceiptPage from '../../production-execution/receipts/[id]/page.jsx';
import ProductionCostingPage from '../../production-costing/page.jsx';
import OverheadTrueUpPage from '../../overhead-true-up/page.jsx';
import OverheadTrueUpDetailPage from '../../overhead-true-up/[id]/page.jsx';
import MrpPage from '../../mrp/page.jsx';
import MrpRunPage from '../../mrp/[id]/page.jsx';

import { buildWorkCenterSections } from '../../work-centers/config/detail.config';
import { buildRoutingSections } from '../../routings/config/detail.config';
import { buildBomSections } from '../../bom/config/detail.config';
import { buildProductionOrderSections } from '../../production-orders/config/detail.config';
import { buildReceiptSections } from '../../production-execution/config/detail.config';
import { buildOverheadSections } from '../../overhead-true-up/config/detail.config';

describe('PR 5C Production Schemas, Details Builders & Page Exports', () => {
  testZodSchema(workCenterSchema, {
    validPayload: {
      name: 'Mixer Line 1',
      kind: 'MACHINE',
      cost_center: '10',
      working_days: [0, 1, 2],
    },
    invalidCases: [
      {
        description: 'blank name',
        payload: {
          name: ' ',
          cost_center: '10',
          working_days: [0],
        },
        expectedPath: 'name',
      },
      {
        description: 'missing cost center',
        payload: {
          name: 'Line',
          cost_center: '',
          working_days: [0],
        },
        expectedPath: 'cost_center',
      },
      {
        description: 'no working days',
        payload: {
          name: 'Line',
          cost_center: '10',
          working_days: [],
        },
        expectedPath: 'working_days',
      },
    ],
  });

  testZodSchema(rateSchema, {
    validPayload: { valid_from: '2026-12-01', rate_basis: 'PER_HOUR' },
    invalidCases: [
      {
        description: 'missing valid_from date',
        payload: { valid_from: '', rate_basis: 'PER_HOUR' },
        expectedPath: 'valid_from',
      },
    ],
  });

  testZodSchema(buildRoutingSchema(false), {
    validPayload: {
      name: 'Standard Mix',
      operations: [
        { sequence: '10', name: 'Batching', work_center: '1' },
      ],
    },
    invalidCases: [
      {
        description: 'missing routing name',
        payload: { name: '', operations: [] },
        expectedPath: 'name',
      },
      {
        description: 'no operations when unlocked',
        payload: { name: 'Standard Mix', operations: [] },
        expectedPath: 'operations',
      },
    ],
  });

  testZodSchema(bomSchema, {
    validPayload: {
      name: 'Concrete Grade M25',
      item: '101',
      output_quantity: '10',
      valid_from: '2026-12-01',
      components: [{ item: '201', quantity: '5' }],
      outputs: [],
    },
    invalidCases: [
      {
        description: 'missing item',
        payload: {
          name: 'BOM 1',
          item: '',
          output_quantity: '1',
          valid_from: '2026-12-01',
        },
        expectedPath: 'item',
      },
      {
        description: 'zero component quantity',
        payload: {
          name: 'BOM 1',
          item: '101',
          output_quantity: '1',
          valid_from: '2026-12-01',
          components: [{ item: '201', quantity: '0' }],
        },
        expectedPath: 'components',
      },
      {
        description: 'co-product shares exhausting main product cost',
        payload: {
          name: 'BOM 1',
          item: '101',
          output_quantity: '1',
          valid_from: '2026-12-01',
          components: [],
          outputs: [
            {
              item: '301',
              output_type: 'CO_PRODUCT',
              quantity: '1',
              cost_share_percent: '100',
            },
          ],
        },
        expectedPath: 'outputs',
      },
    ],
  });

  testZodSchema(buildOrderSchema({ hasSalesOrderLine: false }), {
    validPayload: { item: '101', quantity: '25' },
    invalidCases: [
      {
        description: 'non-positive quantity for standard order',
        payload: { item: '101', quantity: '0' },
        expectedPath: 'quantity',
      },
    ],
  });

  testZodSchema(logSchema, {
    validPayload: {
      operation: '1',
      log_date: '2026-12-07',
      labour_hours: '2',
    },
    invalidCases: [
      {
        description: 'no hours or output entered',
        payload: { operation: '1', log_date: '2026-12-07' },
        expectedPath: 'labour_hours',
      },
    ],
  });

  testZodSchema(trueUpSchema, {
    validPayload: { period: '12', remarks: 'Month close' },
    invalidCases: [
      {
        description: 'missing period',
        payload: { period: '' },
        expectedPath: 'period',
      },
    ],
  });

  testZodSchema(mrpRunSchema, {
    validPayload: { company: '1', as_of: '2026-12-07' },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', as_of: '2026-12-07' },
        expectedPath: 'company',
      },
      {
        description: 'missing run date',
        payload: { company: '1', as_of: '' },
        expectedPath: 'as_of',
      },
    ],
  });

  testZodSchema(mrpRequisitionSchema, {
    validPayload: { project: 'PRJ-1', cost_center: '5', to_store: '2' },
    invalidCases: [
      {
        description: 'missing cost center',
        payload: { project: 'PRJ-1', cost_center: '', to_store: '2' },
        expectedPath: 'cost_center',
      },
    ],
  });

  it('builds detail sections safely from records', () => {
    expect(buildWorkCenterSections(null)).toEqual([]);
    expect(
      buildWorkCenterSections({
        cost_center_name: 'Plant CC',
        hours_per_day: 8,
        working_days: [0, 1],
      }).length
    ).toBe(2);

    expect(
      buildRoutingSections({ operations: [{ setup_hours: 2, run_hours_per_unit: 0.5 }] })[0].title
    ).toBe('Routing');
    expect(
      buildBomSections({
        item_name: 'Widget',
        item_sku: 'SKU-1',
        output_quantity: 5,
        output_uom_symbol: 'pcs',
      })[0].title
    ).toBe('Bill of Material');
    expect(
      buildProductionOrderSections({
        item_name: 'Widget',
        item_sku: 'SKU-1',
        quantity: 10,
        uom_symbol: 'pcs',
        received_quantity: 0,
      }).length
    ).toBe(2);
    expect(buildReceiptSections({ order_no: 'PO-1', total_value: 100 }).length).toBe(1);
    expect(buildOverheadSections({ period_name: 'Dec 2026' }).length).toBe(1);
  });

  it('exports valid React page components for every PR 5C route', () => {
    [
      ProductionConfigurationPage,
      WorkCentersPage,
      WorkCenterDetailPage,
      RoutingsPage,
      RoutingDetailPage,
      BomListPage,
      BomDetailPage,
      ProductionOrderListPage,
      ProductionOrderDetailPage,
      ProductionExecutionPage,
      ProductionReceiptPage,
      ProductionCostingPage,
      OverheadTrueUpPage,
      OverheadTrueUpDetailPage,
      MrpPage,
      MrpRunPage,
    ].forEach((PageComponent) => {
      expect(typeof PageComponent).toBe('function');
    });
  });
});
