import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { http } from '@/utils/httpClient';
import applicationTemplateApi, {
  MODULE_CONFIG,
  MODULE_LOAN,
  SETTINGS_BASE_PATH,
  TEMPLATES_BASE_PATH,
} from '@/utils/applicationTemplateApi';

import { LOAN_SETTINGS_CONFIG } from '../config/module.config';

describe('Loan Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_SETTINGS_CONFIG);

  // 2. Live Module Settings & Template API Contract (used by ModuleSettingsPage)
  describe('Live Loan Settings API Contract (applicationTemplateApi)', () => {
    it('aligns SETTINGS_BASE_PATH[MODULE_LOAN] with LOAN_SETTINGS_CONFIG.apiBasePath', () => {
      expect(SETTINGS_BASE_PATH[MODULE_LOAN]).toBe(LOAN_SETTINGS_CONFIG.apiBasePath);
    });

    it('fetches company list from /utils/', async () => {
      const getSpy = vi
        .spyOn(http, 'get')
        .mockResolvedValueOnce({ companies: [{ id: 1, name: 'Acme Ltd' }] });

      const companies = await applicationTemplateApi.getCompanies(MODULE_LOAN);
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_SETTINGS_CONFIG.apiBasePath}/utils/`);
      expect(companies).toEqual([{ id: 1, name: 'Acme Ltd' }]);
    });

    it('fetches per-company settings with company_id param', async () => {
      const mockSettings = {
        id: 10,
        configured: true,
        enforce_default_template: true,
        enable_interest: false,
      };
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce(mockSettings);

      const res = await applicationTemplateApi.getSettings(MODULE_LOAN, '5');
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_SETTINGS_CONFIG.apiBasePath}/`, {
        params: { company_id: '5' },
      });
      expect(res).toEqual(mockSettings);
    });

    it('creates settings via POST /create/ when unconfigured (no id)', async () => {
      const payload = { company: '5', enforce_default_template: true, enable_interest: true };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 11, ...payload });

      const res = await applicationTemplateApi.saveSettings(
        MODULE_LOAN,
        { configured: false },
        payload
      );
      expect(postSpy).toHaveBeenCalledWith(`${LOAN_SETTINGS_CONFIG.apiBasePath}/create/`, payload);
      expect(res.id).toBe(11);
    });

    it('updates settings via PATCH /{id}/update/ when configured', async () => {
      const payload = { company: '5', enforce_default_template: false, enable_interest: true };
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 11, ...payload });

      const res = await applicationTemplateApi.saveSettings(
        MODULE_LOAN,
        { id: 11, configured: true },
        payload
      );
      expect(patchSpy).toHaveBeenCalledWith(
        `${LOAN_SETTINGS_CONFIG.apiBasePath}/11/update/`,
        payload
      );
      expect(res.enable_interest).toBe(true);
    });

    it('lists application templates bound to MODULE_LOAN', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([]);
      await applicationTemplateApi.list(MODULE_LOAN, '5');
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/`, {
        params: { module: MODULE_LOAN, company_id: '5' },
      });
    });

    it('fetches placeholder catalogue bound to MODULE_LOAN', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ placeholders: [] });
      await applicationTemplateApi.placeholders(MODULE_LOAN);
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/placeholders/`, {
        params: { module: MODULE_LOAN },
      });
    });
  });

  // 3. Module-specific extra fields & guide check
  describe('Loan Module Settings Configuration', () => {
    it('declares enable_interest as a loan-only switch', () => {
      const loanConfig = MODULE_CONFIG[MODULE_LOAN];
      expect(loanConfig.featureName).toBe(LOAN_SETTINGS_CONFIG.featureName);
      expect(loanConfig.extraFields.some((f) => f.key === 'enable_interest')).toBe(true);
    });

    it('declares loan-settings guideId', () => {
      expect(LOAN_SETTINGS_CONFIG.guideId).toBe('loan-settings');
    });
  });
});
