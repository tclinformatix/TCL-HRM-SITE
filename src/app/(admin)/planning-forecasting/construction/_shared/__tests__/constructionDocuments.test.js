import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  FEATURE_KEYS,
  PERMISSIONS,
  computeJournalTotals,
  erpHttp,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import {
  contractApi,
  ipcApi,
  measurementApi,
  raBillApi,
  revenueRecognitionApi,
  subcontractPackageApi,
  variationOrderApi,
} from '../../utils/constructionApi';
import { dprApi } from '../../_features/site/utils/siteApi';
import { wipReliefApi } from '../../utils/wipApi';
import {
  buildConstructionTraceVouchers,
  buildIpcGlLines,
  buildIpcReceiptGlLines,
  buildRaGlLines,
  buildRaPaymentGlLines,
  buildRevRecGlLines,
  buildWipReliefGlLines,
} from '../constructionGl';

import {
  contractEditSchema,
  milestoneSchema,
} from '../../contracts/[id]/config/form.config';
import { buildContractSections } from '../../contracts/[id]/config/detail.config';
import {
  voEditSchema,
  voLineSchema,
} from '../../vo/[id]/config/form.config';
import { buildVoSections } from '../../vo/[id]/config/detail.config';
import {
  ipcEditSchema,
  postReceiptSchema,
} from '../../ipc/[id]/config/form.config';
import { buildIpcSections } from '../../ipc/[id]/config/detail.config';
import {
  payRaSchema,
  raEditSchema,
} from '../../ra/[id]/config/form.config';
import { buildRaSections } from '../../ra/[id]/config/detail.config';
import {
  revRecCreateSchema,
  revRecEditSchema,
} from '../../revrec/[id]/config/form.config';
import { buildRevRecSections } from '../../revrec/[id]/config/detail.config';
import {
  packageEditSchema,
  packageLineSchema,
} from '../../packages/[id]/config/form.config';
import { buildPackageSections } from '../../packages/[id]/config/detail.config';
import {
  dprLineSchema,
  dprSchema,
} from '../../daily-progress/[id]/config/form.config';
import { buildDprSections } from '../../daily-progress/[id]/config/detail.config';
import {
  reliefEditSchema,
  reliefLineSchema,
} from '../../wip-relief/[id]/config/form.config';
import { buildWipReliefSections } from '../../wip-relief/[id]/config/detail.config';
import { measurementSchema } from '../../_features/measurements/modals/CreateEditMeasurementModal';

import ContractDetailPage from '../../contracts/[id]/page.jsx';
import VariationOrderDetailPage from '../../vo/[id]/page.jsx';
import IpcDetailPage from '../../ipc/[id]/page.jsx';
import RaDetailPage from '../../ra/[id]/page.jsx';
import RevRecDetailPage from '../../revrec/[id]/page.jsx';
import SubcontractPackageDetailPage from '../../packages/[id]/page.jsx';
import DailyProgressDetailPage from '../../daily-progress/[id]/page.jsx';
import WipReliefDetailPage from '../../wip-relief/[id]/page.jsx';

describe('Phase 5.9 Planning Construction Arch D Documents', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers all 5 Construction FEATURE_KEYS as ERP (isHrm === false) and CERTIFY/VERIFY tokens', () => {
    expect(PERMISSIONS.CERTIFY).toBe('certify');
    expect(PERMISSIONS.VERIFY).toBe('verify');

    const keys = [
      FEATURE_KEYS.CONSTRUCTION_CONTRACT,
      FEATURE_KEYS.CONSTRUCTION_VO,
      FEATURE_KEYS.CONSTRUCTION_BILLING,
      FEATURE_KEYS.CONSTRUCTION_SITE,
      FEATURE_KEYS.CONSTRUCTION_WIP,
    ];
    keys.forEach((k) => {
      expect(FEATURES_REGISTRY[k]).toBeDefined();
      expect(FEATURES_REGISTRY[k].isHrm).toBe(false);
    });
  });

  testZodSchema(contractEditSchema, {
    validPayload: {
      project: 'PRJ-01',
      title: 'Tower A Civil Works',
      contract_type: 'item_rate',
      contract_value: '2500000',
    },
    invalidCases: [
      {
        description: 'non-positive contract value',
        payload: {
          project: 'PRJ-01',
          title: 'Tower A',
          contract_type: 'item_rate',
          contract_value: '0',
        },
        expectedPath: 'contract_value',
      },
    ],
  });

  testZodSchema(milestoneSchema, {
    validPayload: { name: 'Foundation Complete', milestone_value: '50000' },
    invalidCases: [
      {
        description: 'blank milestone name',
        payload: { name: '' },
        expectedPath: 'name',
      },
    ],
  });

  testZodSchema(voEditSchema, {
    validPayload: { title: 'Extra Piling', vo_type: 'addition' },
    invalidCases: [
      {
        description: 'missing title',
        payload: { title: '', vo_type: 'addition' },
        expectedPath: 'title',
      },
    ],
  });

  testZodSchema(voLineSchema, {
    validPayload: { action: 'add', boq_line: '10', quantity: '5', rate: '100' },
    invalidCases: [
      {
        description: 'missing boq_line when action !== new_item',
        payload: { action: 'add', boq_line: '' },
        expectedPath: 'boq_line',
      },
      {
        description: 'missing new_item_code when action === new_item',
        payload: { action: 'new_item', new_item_code: '' },
        expectedPath: 'new_item_code',
      },
    ],
  });

  testZodSchema(measurementSchema, {
    validPayload: { boq_line: '44', current_qty: '12.5' },
    invalidCases: [
      {
        description: 'zero quantity',
        payload: { boq_line: '44', current_qty: '0' },
        expectedPath: 'current_qty',
      },
    ],
  });

  testZodSchema(ipcEditSchema, {
    validPayload: { period_from: '2026-11-01', period_to: '2026-11-30' },
    invalidCases: [],
  });

  testZodSchema(postReceiptSchema, {
    validPayload: {
      bank_account: 'bank-1',
      receipt_date: '2026-12-08',
      amount: '15000',
    },
    invalidCases: [
      {
        description: 'missing bank account',
        payload: { bank_account: '', receipt_date: '2026-12-08' },
        expectedPath: 'bank_account',
      },
    ],
  });

  testZodSchema(raEditSchema, {
    validPayload: { gross_work_value: '10000' },
    invalidCases: [
      {
        description: 'missing gross_work_value',
        payload: { gross_work_value: '' },
        expectedPath: 'gross_work_value',
      },
    ],
  });

  testZodSchema(payRaSchema, {
    validPayload: {
      bank_account: 'bank-1',
      payment_date: '2026-12-08',
      amount: '8500',
    },
    invalidCases: [
      {
        description: 'zero amount',
        payload: {
          bank_account: 'bank-1',
          payment_date: '2026-12-08',
          amount: '0',
        },
        expectedPath: 'amount',
      },
    ],
  });

  testZodSchema(revRecEditSchema, {
    validPayload: { method: 'cost_to_cost', as_of_date: '2026-12-08' },
    invalidCases: [
      {
        description: 'manual method without percent_complete',
        payload: { method: 'manual', as_of_date: '2026-12-08', percent_complete: '' },
        expectedPath: 'percent_complete',
      },
    ],
  });

  testZodSchema(revRecCreateSchema, {
    validPayload: {
      contract: 'c-1',
      method: 'measured',
      as_of_date: '2026-12-08',
      percent_complete: '45',
    },
    invalidCases: [
      {
        description: 'missing contract',
        payload: { contract: '', method: 'cost_to_cost', as_of_date: '2026-12-08' },
        expectedPath: 'contract',
      },
    ],
  });

  testZodSchema(packageEditSchema, {
    validPayload: {
      title: 'MEP Package',
      execution_mode: 'subcontract',
      subcontractor: 'v-1',
      package_value: '500000',
    },
    invalidCases: [
      {
        description: 'subcontract mode without subcontractor',
        payload: {
          title: 'MEP Package',
          execution_mode: 'subcontract',
          subcontractor: '',
          package_value: '500000',
        },
        expectedPath: 'subcontractor',
      },
    ],
  });

  testZodSchema(packageLineSchema, {
    validPayload: { description: 'Cable Tray Supply', quantity: '10', sub_rate: '50' },
    invalidCases: [
      {
        description: 'blank description',
        payload: { description: '' },
        expectedPath: 'description',
      },
    ],
  });

  testZodSchema(dprSchema, {
    validPayload: { project: 'PRJ-01', report_date: '2026-12-08' },
    invalidCases: [
      {
        description: 'missing report_date',
        payload: { project: 'PRJ-01', report_date: '' },
        expectedPath: 'report_date',
      },
    ],
  });

  testZodSchema(dprLineSchema, {
    validPayload: { line_type: 'labour', headcount: '5', hours: '40' },
    invalidCases: [
      {
        description: 'missing line_type',
        payload: { line_type: '' },
        expectedPath: 'line_type',
      },
    ],
  });

  testZodSchema(reliefEditSchema, {
    validPayload: { relief_date: '2026-12-08', trigger: 'manual' },
    invalidCases: [
      {
        description: 'missing relief_date',
        payload: { relief_date: '' },
        expectedPath: 'relief_date',
      },
    ],
  });

  testZodSchema(reliefLineSchema, {
    validPayload: { item_category: 'cat-1', amount_base: '2500' },
    invalidCases: [
      {
        description: 'missing item_category',
        payload: { item_category: '', amount_base: '2500' },
        expectedPath: 'item_category',
      },
    ],
  });

  it('produces balanced fixed-point GL preview lines for IPC, RA, RevRec, and WIP Relief', () => {
    const ipcLines = buildIpcGlLines({
      gross_work_value: '1000.00',
      escalation_amount: '100.00',
      vat_amount: '165.00',
      retention_amount: '100.00',
      advance_recovery_amount: '50.00',
      tax_amount: '55.00',
      net_certified_amount: '1060.00',
    });
    expect(computeJournalTotals(ipcLines).balanced).toBe(true);
    expect(computeJournalTotals(buildIpcReceiptGlLines('1060.00')).balanced).toBe(true);

    const raLines = buildRaGlLines({
      gross_work_value: '2000.00',
      escalation_amount: '0',
      vat_amount: '300.00',
      retention_amount: '200.00',
      advance_recovery_amount: '100.00',
      material_recovery_amount: '150.00',
      ait_amount: '100.00',
      net_payable_amount: '1750.00',
    });
    expect(computeJournalTotals(raLines).balanced).toBe(true);
    expect(computeJournalTotals(buildRaPaymentGlLines('1750.00')).balanced).toBe(true);

    const revRecLines = buildRevRecGlLines({
      period_cost: '400.00',
      unbilled_amount: '125.50',
    });
    expect(computeJournalTotals(revRecLines).balanced).toBe(true);

    const wipLines = buildWipReliefGlLines({ total_amount_base: '950.25' });
    expect(computeJournalTotals(wipLines).balanced).toBe(true);

    const vouchers = buildConstructionTraceVouchers({
      company: 'co-1',
      journal_entry: { id: 'je-1', doc_no: 'JV-001', status: 'POSTED' },
      client_receipt: 'rcp-1',
      receipt_no: 'RCP-001',
    });
    expect(vouchers.length).toBe(2);
    expect(vouchers[1].href).toContain('/accounting/receipt-management/rcp-1');
  });

  it('routes all Construction APIs through erpHttp (zero raw fetch)', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ data: { id: '1' } });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ data: {} });
    const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await contractApi.getById('c-1');
    await variationOrderApi.submit('vo-1');
    await measurementApi.verify('m-1');
    await ipcApi.postReceipt('ipc-1', { bank_account: 'b-1' });
    await raBillApi.pay('ra-1', { bank_account: 'b-1' });
    await revenueRecognitionApi.post('rr-1');
    await subcontractPackageApi.award('pkg-1');
    await dprApi.approve('dpr-1');
    await wipReliefApi.reverse('wr-1');
    await wipReliefApi.delete('wr-1');

    expect(getSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/contracts/c-1/get-contract/',
      { params: undefined }
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/variation-orders/vo-1/submit-vo/',
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/measurements/m-1/verify-measurement/',
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/ipc/ipc-1/post-receipt/',
      { bank_account: 'b-1' }
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/ra-bills/ra-1/pay-ra-bill/',
      { bank_account: 'b-1' }
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/revenue-recognition/rr-1/post-run/',
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/subcontract-packages/pkg-1/award-package/',
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/construction/daily-progress-reports/dpr-1/approve/',
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      '/api/project-management/wip/wr-1/reverse-relief/',
      {}
    );
    expect(delSpy).toHaveBeenCalledWith(
      '/api/project-management/wip/wr-1/delete-relief/'
    );
  });

  it('builds detail sections safely and exports valid React components for all 8 routes', () => {
    expect(buildContractSections({ contract_no: 'CON-1' }).length).toBe(2);
    expect(buildVoSections({ vo_no: 'VO-1' }).length).toBe(1);
    expect(buildIpcSections({ ipc_no: 'IPC-1' }).length).toBe(1);
    expect(buildRaSections({ ra_no: 'RA-1' }).length).toBe(1);
    expect(buildRevRecSections({ run_no: 'RR-1' }).length).toBe(1);
    expect(buildPackageSections({ package_no: 'PKG-1' }).length).toBe(1);
    expect(buildDprSections({ report_date: '2026-12-08' }).length).toBe(1);
    expect(buildWipReliefSections({ relief_no: 'WR-1' }).length).toBe(1);

    [
      ContractDetailPage,
      VariationOrderDetailPage,
      IpcDetailPage,
      RaDetailPage,
      RevRecDetailPage,
      SubcontractPackageDetailPage,
      DailyProgressDetailPage,
      WipReliefDetailPage,
    ].forEach((PageComponent) => {
      expect(typeof PageComponent).toBe('function');
    });
  });
});
