import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { http } from '@/utils/httpClient';
import applicationTemplateApi, {
  MODULE_CONFIG,
  MODULE_PAYROLL_PAYMENT_COLLECTION,
  SETTINGS_BASE_PATH,
  TEMPLATES_BASE_PATH,
} from '@/utils/applicationTemplateApi';

import { EARLY_PAYOUT_SETTINGS_CONFIG } from '../config/module.config';

describe('Early Payout Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EARLY_PAYOUT_SETTINGS_CONFIG);

  describe('Live Early Payout Settings API Contract (applicationTemplateApi)', () => {
    it('aligns SETTINGS_BASE_PATH with EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath', () => {
      expect(SETTINGS_BASE_PATH[MODULE_PAYROLL_PAYMENT_COLLECTION]).toBe(
        EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath
      );
    });

    it('fetches company list from /utils/', async () => {
      const getSpy = vi
        .spyOn(http, 'get')
        .mockResolvedValueOnce({ companies: [{ id: 1, name: 'TCL' }] });

      const companies = await applicationTemplateApi.getCompanies(MODULE_PAYROLL_PAYMENT_COLLECTION);
      expect(getSpy).toHaveBeenCalledWith(`${EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath}/utils/`);
      expect(companies).toEqual([{ id: 1, name: 'TCL' }]);
    });

    it('fetches per-company settings with company_id param', async () => {
      const mockSettings = { id: 4, configured: true, enforce_default_template: false };
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce(mockSettings);

      const res = await applicationTemplateApi.getSettings(MODULE_PAYROLL_PAYMENT_COLLECTION, '1');
      expect(getSpy).toHaveBeenCalledWith(`${EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath}/`, {
        params: { company_id: '1' },
      });
      expect(res).toEqual(mockSettings);
    });

    it('creates and updates settings through the standardized paths', async () => {
      const payload = { company: '1', enforce_default_template: true };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 5, ...payload });
      const created = await applicationTemplateApi.saveSettings(
        MODULE_PAYROLL_PAYMENT_COLLECTION,
        { configured: false },
        payload
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath}/create/`,
        payload
      );
      expect(created.id).toBe(5);

      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 5, ...payload });
      await applicationTemplateApi.saveSettings(
        MODULE_PAYROLL_PAYMENT_COLLECTION,
        { id: 5, configured: true },
        payload
      );
      expect(patchSpy).toHaveBeenCalledWith(
        `${EARLY_PAYOUT_SETTINGS_CONFIG.apiBasePath}/5/update/`,
        payload
      );
    });

    it('lists application templates bound to MODULE_PAYROLL_PAYMENT_COLLECTION', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([]);
      await applicationTemplateApi.list(MODULE_PAYROLL_PAYMENT_COLLECTION, '1');
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/`, {
        params: { module: MODULE_PAYROLL_PAYMENT_COLLECTION, company_id: '1' },
      });
    });
  });

  describe('Early Payout Settings Configuration', () => {
    it('aligns featureName and declares payroll-payment-collection-settings guideId', () => {
      expect(MODULE_CONFIG[MODULE_PAYROLL_PAYMENT_COLLECTION].featureName).toBe(
        EARLY_PAYOUT_SETTINGS_CONFIG.featureName
      );
      expect(EARLY_PAYOUT_SETTINGS_CONFIG.guideId).toBe('payroll-payment-collection-settings');
    });
  });
});
