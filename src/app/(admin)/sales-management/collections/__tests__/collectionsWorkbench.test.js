import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit';

const mockHttp = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@/utils/httpClient', async () => {
  const actual = await vi.importActual('@/utils/httpClient');
  return {
    ...actual,
    erpHttp: mockHttp,
  };
});

import { COLLECTIONS_CONFIG } from '../config/module.config';
import CollectionsPage from '../page';
import { allocateSchema } from '../modals/AllocateModal';
import { certificateSchema } from '../modals/CertificateModal';
import { writeOffSchema } from '../modals/WriteOffModal';
import {
  collectionsO2cApi,
  withholdingCertificateCrudApi,
  writeOffCrudApi,
} from '../../_shared/salesO2cApi';

testModuleConfig(COLLECTIONS_CONFIG);

describe('Phase 7.1 — Sales Collections Arch H Workbench', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHttp.get.mockResolvedValue({ data: { open_items: [] }, results: [] });
    mockHttp.post.mockResolvedValue({ data: { ok: true } });
  });

  it('registers Collections as an ERP module config and exports CollectionsPage', () => {
    expect(COLLECTIONS_CONFIG.featureName).toBe(FEATURE_KEYS.COLLECTIONS);
    expect(COLLECTIONS_CONFIG.isHrm).toBe(false);
    expect(typeof CollectionsPage).toBe('function');
  });

  it('validates allocateSchema, certificateSchema, and writeOffSchema', () => {
    expect(allocateSchema.safeParse({ item: '', receipt: '', amount: 0 }).success).toBe(false);
    expect(
      allocateSchema.safeParse({ item: 'inv-1', receipt: 'receipt-1', amount: '250.50' }).success
    ).toBe(true);

    expect(
      certificateSchema.safeParse({
        certificate_type: 'VDS',
        certificate_no: '',
        certificate_date: '2026-04-01',
        amount: 0,
      }).success
    ).toBe(false);
    expect(
      certificateSchema.safeParse({
        certificate_type: 'AIT',
        certificate_no: 'MUSHAK-6.6-001',
        certificate_date: '2026-04-01',
        amount: 1200,
      }).success
    ).toBe(true);

    expect(writeOffSchema.safeParse({ amount: 0, reason: 'BAD_DEBT' }).success).toBe(false);
    expect(
      writeOffSchema.safeParse({ amount: '450.00', reason: 'BAD_DEBT', notes: 'Bankrupt' }).success
    ).toBe(true);
  });

  it('routes collections, withholding certificate, and write-off endpoints through erpHttp', async () => {
    await collectionsO2cApi.getCustomerState('cust-1');
    await collectionsO2cApi.allocate({ customer: 'cust-1', amount: 100 });
    await collectionsO2cApi.autoMatch('cust-1', false);
    await collectionsO2cApi.unallocate('alloc-1', 'mistake');
    await withholdingCertificateCrudApi.postCertificate('cert-1');
    await writeOffCrudApi.postWriteOff('wo-1');

    expect(mockHttp.get).toHaveBeenCalledTimes(1);
    expect(mockHttp.post).toHaveBeenCalledTimes(5);
  });
});
