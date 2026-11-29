import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import {
  MODULE_CONFIG,
  MODULE_LOAN,
  TEMPLATES_BASE_PATH,
} from '@/utils/applicationTemplateApi';

import { LOAN_SETTINGS_CONFIG } from '../config/module.config';
import { loanSettingsApi } from '../utils/loanSettingsApi';
import { loanSettingsSchema } from '../schemas/loanSettingsSchema';

describe('Loan Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_SETTINGS_CONFIG);

  // 2. API Endpoint Contract Tests
  describe('Loan Settings API Contract', () => {
    it('fetches company list from /utils/', async () => {
      const getSpy = vi
        .spyOn(http, 'get')
        .mockResolvedValueOnce({ companies: [{ id: 1, name: 'Acme Ltd' }] });

      const companies = await loanSettingsApi.getCompanies();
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

      const res = await loanSettingsApi.getSettings('5');
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_SETTINGS_CONFIG.apiBasePath}/`, {
        params: { company_id: '5' },
      });
      expect(res).toEqual(mockSettings);
    });

    it('creates settings via POST /create/ when unconfigured (no id)', async () => {
      const payload = { company: '5', enforce_default_template: true, enable_interest: true };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 11, ...payload });

      const res = await loanSettingsApi.saveSettings({ configured: false }, payload);
      expect(postSpy).toHaveBeenCalledWith(`${LOAN_SETTINGS_CONFIG.apiBasePath}/create/`, payload);
      expect(res.id).toBe(11);
    });

    it('updates settings via PATCH /{id}/update/ when configured', async () => {
      const payload = { company: '5', enforce_default_template: false, enable_interest: true };
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 11, ...payload });

      const res = await loanSettingsApi.saveSettings({ id: 11, configured: true }, payload);
      expect(patchSpy).toHaveBeenCalledWith(
        `${LOAN_SETTINGS_CONFIG.apiBasePath}/11/update/`,
        payload
      );
      expect(res.enable_interest).toBe(true);
    });

    it('lists application templates bound to MODULE_LOAN', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([]);
      await loanSettingsApi.listTemplates('5');
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/`, {
        params: { module: MODULE_LOAN, company_id: '5' },
      });
    });

    it('fetches placeholder catalogue bound to MODULE_LOAN', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ placeholders: [] });
      await loanSettingsApi.getPlaceholders();
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/placeholders/`, {
        params: { module: MODULE_LOAN },
      });
    });
  });

  // 3. Module-specific extra fields check
  describe('Loan Module Settings Configuration', () => {
    it('declares enable_interest as a loan-only switch', () => {
      const loanConfig = MODULE_CONFIG[MODULE_LOAN];
      expect(loanConfig.featureName).toBe(LOAN_SETTINGS_CONFIG.featureName);
      expect(loanConfig.extraFields.some((f) => f.key === 'enable_interest')).toBe(true);
    });
  });

  // 4. Zod Schema Contract Tests
  testZodSchema(loanSettingsSchema, {
    validPayload: {
      enforce_default_template: true,
      enable_interest: false,
    },
    invalidCases: [
      {
        description: 'non-boolean enforce_default_template',
        payload: { enforce_default_template: 'yes', enable_interest: false },
        expectedPath: 'enforce_default_template',
      },
      {
        description: 'non-boolean enable_interest',
        payload: { enforce_default_template: true, enable_interest: 1 },
        expectedPath: 'enable_interest',
      },
    ],
  });
});
