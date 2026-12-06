import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { UOM_CONVERSION_CONFIG } from '../config/module.config';
import { UOM_CONVERSION_DETAIL_CONFIG } from '../config/detail.config';
import {
  uomConversionCreateSchema,
  uomConversionEditSchema,
  normalizeUomConversionPayload,
} from '../config/form.config';
import {
  uomConversionApi,
  UOM_CONVERSION_BASE_PATH,
  UOM_CONVERSION_UTILS_URL,
} from '../utils/uomConversionApi';
import {
  evaluateFormula,
  isFormulaError,
  substituteTestValues,
  translateFloorDivision,
} from '../utils/formulaEvaluator';

describe('UOM Conversion Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(UOM_CONVERSION_CONFIG);

  testCrudApi(uomConversionApi, {
    basePath: UOM_CONVERSION_BASE_PATH,
    utilsBasePath: UOM_CONVERSION_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(uomConversionCreateSchema, {
    validPayload: {
      company: '1',
      from_uom: '10',
      to_uom: '11',
      conversion_type: 'FACTOR',
      factor: '1000',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'same from_uom and to_uom',
        payload: {
          company: '1',
          from_uom: '10',
          to_uom: '10',
          conversion_type: 'FACTOR',
          factor: '1',
          is_active: true,
        },
        expectedPath: 'to_uom',
      },
      {
        description: 'non-positive factor in FACTOR mode',
        payload: {
          company: '1',
          from_uom: '10',
          to_uom: '11',
          conversion_type: 'FACTOR',
          factor: '0',
          is_active: true,
        },
        expectedPath: 'factor',
      },
      {
        description: 'missing forward formula in FORMULA mode',
        payload: {
          company: '1',
          from_uom: '10',
          to_uom: '11',
          conversion_type: 'FORMULA',
          formula: '',
          inverse_formula: 'x / 1000',
          is_active: true,
        },
        expectedPath: 'formula',
      },
    ],
  });

  it('evaluates safe formulas, supports floor division, and blocks arbitrary code', () => {
    const meta = {
      variableTypes: { x: 'Quantity', d: 'Density' },
      allowedFunctions: { min: 'Min', max: 'Max', abs: 'Abs', round: 'Round' },
      testValues: { x: '5', d: '2' },
    };

    expect(translateFloorDivision('x // 2')).toBe('Math.floor((x) / (2))');
    expect(evaluateFormula('x * d + 1', meta)).toBe('11');
    expect(evaluateFormula('x // d', meta)).toBe('2');
    expect(evaluateFormula('round(x / 3, 2)', meta)).toBe('1.67');
    expect(substituteTestValues('x * d', { x: '5', d: '2' })).toBe('5 * 2');

    // Injection rejection
    expect(evaluateFormula('alert(1)', meta)).toBe('Invalid chars');
    expect(evaluateFormula('[]()', meta)).toBe('Invalid chars');
    expect(isFormulaError('Invalid chars')).toBe(true);
    expect(isFormulaError('11')).toBe(false);
  });

  it('calls ERP history endpoints and normalizes factor vs formula payloads', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await uomConversionApi.getHistory(4);
    expect(getSpy).toHaveBeenCalledWith(`${UOM_CONVERSION_BASE_PATH}/4/get-conversion-history/`);

    await uomConversionApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(`${UOM_CONVERSION_BASE_PATH}/get-conversion-model-history/`, {
      params: { company_id: '1' },
    });

    expect(UOM_CONVERSION_DETAIL_CONFIG.guideId).toBe('uom-conversion/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_from_uom.queryParamKey).toBe('from_uom');
    expect(DROPDOWN_REGISTRY.erp_inv_to_uom.queryParamKey).toBe('to_uom');
    expect(DROPDOWN_REGISTRY.erp_inv_conversion_type.responseKey).toBe('conversion_type');

    expect(
      normalizeUomConversionPayload({
        company: '1',
        from_uom: '10',
        to_uom: '11',
        conversion_type: 'FACTOR',
        factor: '2.5467',
        is_active: true,
      })
    ).toEqual({
      company: 1,
      from_uom: 10,
      to_uom: 11,
      conversion_type: 'FACTOR',
      factor: 2.547,
      is_active: true,
    });

    expect(
      normalizeUomConversionPayload(
        {
          conversion_type: 'FORMULA',
          formula: ' x * 1000 ',
          inverse_formula: ' x / 1000 ',
          is_active: false,
        },
        { isEdit: true }
      )
    ).toEqual({
      conversion_type: 'FORMULA',
      formula: 'x * 1000',
      inverse_formula: 'x / 1000',
      is_active: false,
    });

    expect(
      uomConversionEditSchema.safeParse({
        conversion_type: 'FACTOR',
        factor: '10',
        is_active: true,
      }).success
    ).toBe(true);
  });
});
