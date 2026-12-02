import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { http } from '@/utils/httpClient';
import {
  buildEmployeeProfileSection,
  createCrudApi,
  zNonNegativeNumber,
  zOptionalId,
  zOptionalNumber,
  zRequiredId,
  zRequiredNumber,
} from '@/core';

import CoreRecordActions, * as CoreRecordActionsMod from '@/core/hooks/useRecordActions';
import ShimRecordActions, * as ShimRecordActionsMod from '@/hooks/useRecordActions';
import CoreUrlFilter, * as CoreUrlFilterMod from '@/core/hooks/useUrlFilter';
import ShimUrlFilter, * as ShimUrlFilterMod from '@/hooks/useUrlFilter';
import CoreModalView, * as CoreModalViewMod from '@/core/hooks/useModalView';
import ShimModalView, * as ShimModalViewMod from '@/hooks/useModalView';
import CoreApplyErrors from '@/core/utils/applyServerErrors';
import ShimApplyErrors from '@/utils/applyServerErrors';
import CoreZodResolver from '@/core/utils/zodResolver';
import ShimZodResolver from '@/utils/zodResolver';
import CoreDetailsActions from '@/core/components/details/DetailsActionsRenderer';
import ShimDetailsActions from '@/components/details/DetailsActionsRenderer';

describe('Core Architecture Upgrades', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('createCrudApi', () => {
    it('supports custom paths, object/positional get(), filter flattening, and omits delete when disabled', async () => {
      const api = createCrudApi('/api/service_hr/example', {
        listPath: '/fetch-all/',
        detailPath: '/details/',
        defaultPageSize: 25,
        includeDelete: false,
        paramKeyMap: { bonusTypeId: 'bonus_type_id' },
        custom: ({ base, http: client }) => ({
          approve: (id) => client.post(`${base}/${id}/approve/`, {}),
        }),
      });

      expect(api.delete).toBeUndefined();

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });

      await api.get({
        company: '3',
        bonusTypeId: '7',
        status: 'ALL',
        search: '  hello  ',
        filters: { departmentId: '12' },
      });
      expect(getSpy).toHaveBeenCalledWith('/api/service_hr/example/fetch-all/', {
        params: expect.objectContaining({
          company_id: '3',
          bonus_type_id: '7',
          department_id: '12',
          search: 'hello',
          page_size: 25,
        }),
      });
      expect(getSpy.mock.calls[0][1].params.status).toBeUndefined();

      await api.get('9', 2, 50, 'foo', { status: 'ACTIVE' });
      expect(getSpy).toHaveBeenLastCalledWith('/api/service_hr/example/fetch-all/', {
        params: {
          company_id: '9',
          page: 2,
          page_size: 50,
          search: 'foo',
          status: 'ACTIVE',
        },
      });

      await api.getById(44, { companyId: '3' });
      expect(getSpy).toHaveBeenLastCalledWith('/api/service_hr/example/44/details/', {
        params: { company_id: '3' },
      });

      await api.getHistory(44);
      expect(getSpy).toHaveBeenLastCalledWith('/api/service_hr/example/44/history/');

      await api.getHistory();
      expect(getSpy).toHaveBeenLastCalledWith('/api/service_hr/example/model-history/');

      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });
      await api.approve(44);
      expect(postSpy).toHaveBeenCalledWith('/api/service_hr/example/44/approve/', {});
    });
  });

  describe('zodHelpers', () => {
    it('coerces string/numeric IDs and optional/required numbers predictably', () => {
      const schema = z.object({
        company: zRequiredId('Company required'),
        notes_id: zOptionalId(),
        amount: zNonNegativeNumber('Amount invalid', 'Amount >= 0'),
        rate: zRequiredNumber({ invalidMessage: 'Rate invalid', min: 1, max: 100 }),
        cap: zOptionalNumber({ min: 0 }),
      });

      expect(
        schema.parse({
          company: 12,
          notes_id: null,
          amount: '2500.50',
          rate: '10',
          cap: '',
        })
      ).toEqual({
        company: '12',
        notes_id: '',
        amount: 2500.5,
        rate: 10,
        cap: undefined,
      });

      const failed = schema.safeParse({
        company: '',
        amount: -1,
        rate: '',
      });
      expect(failed.success).toBe(false);
    });
  });

  describe('buildEmployeeProfileSection', () => {
    it('builds canonical Employee Profile card fields and hides empty optional attributes', () => {
      const fullSection = buildEmployeeProfileSection(
        {
          employee_details: {
            employee_full_name: 'Nadia Islam',
            employee_id: 'EMP-10',
            company_name: 'TCL',
            department: 'Finance',
            designation: 'Accountant',
            location: 'Dhaka',
          },
        },
        { includeLocation: true }
      );
      expect(fullSection.title).toBe('Employee Profile');
      expect(fullSection.fields.find((f) => f.label === 'Employee ID')).toMatchObject({
        value: 'EMP-10',
        type: 'code',
      });
      expect(fullSection.fields.find((f) => f.label === 'Location')?.value).toBe('Dhaka');

      const minimalSection = buildEmployeeProfileSection({});
      expect(minimalSection.fields.find((f) => f.label === 'Company')?.hidden).toBe(true);
      expect(minimalSection.fields.find((f) => f.label === 'Department')?.hidden).toBe(true);
      expect(minimalSection.fields.find((f) => f.label === 'Designation')?.hidden).toBe(true);
    });
  });

  describe('Canonical core shims identity', () => {
    it('points legacy/alias paths strictly to canonical src/core implementations', () => {
      expect(ShimRecordActions).toBe(CoreRecordActions);
      expect(ShimRecordActionsMod.useRecordActions).toBe(CoreRecordActionsMod.useRecordActions);
      expect(ShimUrlFilter).toBe(CoreUrlFilter);
      expect(ShimUrlFilterMod.useUrlFilter).toBe(CoreUrlFilterMod.useUrlFilter);
      expect(ShimModalView).toBe(CoreModalView);
      expect(ShimModalViewMod.useModal).toBe(CoreModalViewMod.useModal);
      expect(ShimApplyErrors).toBe(CoreApplyErrors);
      expect(ShimZodResolver).toBe(CoreZodResolver);
      expect(ShimDetailsActions).toBe(CoreDetailsActions);
    });
  });
});
