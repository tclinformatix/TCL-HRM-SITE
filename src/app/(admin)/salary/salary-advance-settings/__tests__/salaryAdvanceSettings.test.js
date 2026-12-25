import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { http } from '@/utils/httpClient';
import applicationTemplateApi, {
  MODULE_ADVANCE,
  MODULE_CONFIG,
  SETTINGS_BASE_PATH,
  TEMPLATES_BASE_PATH,
} from '@/utils/applicationTemplateApi';

import { SALARY_ADVANCE_SETTINGS_CONFIG } from '../config/module.config';

describe('Salary Advance Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(SALARY_ADVANCE_SETTINGS_CONFIG);

  describe('Live Salary Advance Settings API Contract (applicationTemplateApi)', () => {
    it('aligns SETTINGS_BASE_PATH[MODULE_ADVANCE] with SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath', () => {
      expect(SETTINGS_BASE_PATH[MODULE_ADVANCE]).toBe(SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath);
    });

    it('fetches company list from /utils/', async () => {
      const getSpy = vi
        .spyOn(http, 'get')
        .mockResolvedValueOnce({ companies: [{ id: 1, name: 'TCL' }] });

      const companies = await applicationTemplateApi.getCompanies(MODULE_ADVANCE);
      expect(getSpy).toHaveBeenCalledWith(`${SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath}/utils/`);
      expect(companies).toEqual([{ id: 1, name: 'TCL' }]);
    });

    it('fetches per-company settings with company_id param', async () => {
      const mockSettings = {
        id: 7,
        configured: true,
        enforce_default_template: true,
      };
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce(mockSettings);

      const res = await applicationTemplateApi.getSettings(MODULE_ADVANCE, '1');
      expect(getSpy).toHaveBeenCalledWith(`${SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath}/`, {
        params: { company_id: '1' },
      });
      expect(res).toEqual(mockSettings);
    });

    it('creates settings via POST /create/ when unconfigured (no id)', async () => {
      const payload = { company: '1', enforce_default_template: true };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 8, ...payload });

      const res = await applicationTemplateApi.saveSettings(
        MODULE_ADVANCE,
        { configured: false },
        payload
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath}/create/`,
        payload
      );
      expect(res.id).toBe(8);
    });

    it('updates settings via PATCH /{id}/update/ when configured', async () => {
      const payload = { company: '1', enforce_default_template: false };
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 8, ...payload });

      const res = await applicationTemplateApi.saveSettings(
        MODULE_ADVANCE,
        { id: 8, configured: true },
        payload
      );
      expect(patchSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_SETTINGS_CONFIG.apiBasePath}/8/update/`,
        payload
      );
      expect(res.enforce_default_template).toBe(false);
    });

    it('lists application templates bound to MODULE_ADVANCE', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([]);
      await applicationTemplateApi.list(MODULE_ADVANCE, '1');
      expect(getSpy).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/`, {
        params: { module: MODULE_ADVANCE, company_id: '1' },
      });
    });
  });

  describe('Salary Advance Settings Configuration', () => {
    it('aligns featureName and declares salary-advance-settings guideId', () => {
      expect(MODULE_CONFIG[MODULE_ADVANCE].featureName).toBe(
        SALARY_ADVANCE_SETTINGS_CONFIG.featureName
      );
      expect(SALARY_ADVANCE_SETTINGS_CONFIG.guideId).toBe('salary-advance-settings');
    });
  });
});
