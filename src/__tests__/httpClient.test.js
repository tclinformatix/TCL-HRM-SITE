import { describe, it, expect, vi, beforeEach } from 'vitest';
import { normalizeParams, serializeParams, http, erpHttp, createHttpClient } from '@/utils/httpClient';
import {
  normalizeParams as coreNormalizeParams,
  http as coreHttp,
  erpHttp as coreErpHttp,
  createHttpClient as coreCreateHttpClient,
  createCrudApi,
} from '@/core';
import * as secureTokenManager from '@/utils/secureTokenManager';

describe('httpClient: normalizeParams', () => {
  it('re-exports normalizeParams cleanly from @/core', () => {
    expect(coreNormalizeParams).toBe(normalizeParams);
  });

  it('strips null, undefined, and empty string while keeping falsy 0 and false', () => {
    expect(
      normalizeParams({
        companyId: 5,
        pageSize: 20,
        search: '',
        status: null,
        unused: undefined,
        offset: 0,
        active: false,
      })
    ).toEqual({
      company_id: 5,
      page_size: 20,
      offset: 0,
      active: false,
    });
  });

  it('supports custom keyMap overrides and omitKeys', () => {
    expect(
      normalizeParams(
        {
          companyId: 2,
          location: 9,
          status_filter: 'late',
          internalOnly: 'skip',
        },
        {
          keyMap: { location: 'location_id', status_filter: 'status' },
          omitKeys: ['internalOnly'],
        }
      )
    ).toEqual({
      company_id: 2,
      location_id: 9,
      status: 'late',
    });
  });

  it('returns empty object for nullish or non-object input', () => {
    expect(normalizeParams()).toEqual({});
    expect(normalizeParams(null)).toEqual({});
  });
});

describe('httpClient: serializeParams', () => {
  it('returns empty string for null, undefined, or empty object', () => {
    expect(serializeParams()).toBe('');
    expect(serializeParams(null)).toBe('');
    expect(serializeParams({})).toBe('');
  });

  it('serializes single and multiple primitive params', () => {
    expect(serializeParams({ page: 1, search: 'john' })).toBe('?page=1&search=john');
  });

  it('filters out empty string, null, and undefined values', () => {
    expect(serializeParams({ page: 1, search: '', status: null, filter: undefined })).toBe('?page=1');
  });

  it('handles array values by repeating the query key', () => {
    expect(serializeParams({ ids: [1, 2, 3] })).toBe('?ids=1&ids=2&ids=3');
  });

  it('handles nested objects', () => {
    expect(serializeParams({ filter: { status: 'ACTIVE' } })).toBe('?status=ACTIVE');
  });
});

describe('httpClient: request methods', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('http.get appends serialized query params', async () => {
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ results: [1, 2] }),
      headers: new Headers({ 'content-type': 'application/json' }),
    });

    const data = await http.get('/api/test/', { params: { page: 2 } });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/test/?page=2'),
      expect.objectContaining({ method: 'GET' })
    );
    expect(data).toEqual({ results: [1, 2] });
  });

  it('http.post sends JSON body with Content-Type header by default', async () => {
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ id: 10, name: 'Sample' }),
      headers: new Headers({ 'content-type': 'application/json' }),
    });

    const payload = { name: 'Sample' };
    const data = await http.post('/api/test/', payload);

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/test/'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
    expect(data).toEqual({ id: 10, name: 'Sample' });
  });

  it('http.post passes FormData body directly without Content-Type header', async () => {
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ success: true }),
      headers: new Headers({ 'content-type': 'application/json' }),
    });

    const formData = new FormData();
    formData.append('file', 'data');

    await http.post('/api/upload/', formData);

    const callArgs = fetchSpy.mock.calls[0][1];
    expect(callArgs.body).toBe(formData);
    expect(callArgs.headers?.['Content-Type']).toBeUndefined();
  });

  it('http.delete sends DELETE method', async () => {
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: new Headers(),
    });

    const res = await http.delete('/api/test/5/');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/test/5/'),
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(res).toBeNull();
  });
});

describe('httpClient: dual-backend erpHttp & createHttpClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('re-exports http, erpHttp, and createHttpClient from @/core', () => {
    expect(coreHttp).toBe(http);
    expect(coreErpHttp).toBe(erpHttp);
    expect(coreCreateHttpClient).toBe(createHttpClient);
  });

  it('erpHttp targets ERP_BASE_URL (http://erp.test) while http targets HRM BaseURL (http://hrm.test)', async () => {
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
      headers: new Headers({ 'content-type': 'application/json' }),
    });

    await erpHttp.get('/api/inventory-management/item/fetch-items/', { params: { page: 1 } });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      'http://erp.test/api/inventory-management/item/fetch-items/?page=1',
      expect.objectContaining({ method: 'GET' })
    );

    await http.get('/api/employee/fetch/', { params: { page: 1 } });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      'http://hrm.test/api/employee/fetch/?page=1',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('erpHttp.blob targets ERP_BASE_URL and returns Blob', async () => {
    const fakeBlob = new Blob(['pdf'], { type: 'application/pdf' });
    const fetchSpy = vi.spyOn(secureTokenManager, 'authenticatedFetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      blob: async () => fakeBlob,
      headers: new Headers({ 'content-type': 'application/pdf' }),
    });

    const blob = await erpHttp.blob('/api/procurement/po/1/pdf/', { params: { preview: 1 } });
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://erp.test/api/procurement/po/1/pdf/?preview=1',
      expect.objectContaining({ method: 'GET' })
    );
    expect(blob).toBe(fakeBlob);
  });

  it('createCrudApi supports client: erpHttp and companyParamKey overrides', async () => {
    const erpGetSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [], count: 0 });
    const hrmGetSpy = vi.spyOn(http, 'get');

    const salesOrderApi = createCrudApi('/api/sales/sales-orders', {
      client: erpHttp,
      companyParamKey: 'company',
      listPath: '/list/',
      detailPath: '/detail/',
    });

    await salesOrderApi.get({ companyId: 'comp-uuid-1', page: 2 });
    expect(erpGetSpy).toHaveBeenCalledWith('/api/sales/sales-orders/list/', {
      params: { company: 'comp-uuid-1', page: 2 },
    });
    expect(hrmGetSpy).not.toHaveBeenCalled();

    await salesOrderApi.getUtils({ static: 'true' });
    expect(erpGetSpy).toHaveBeenCalledWith('/api/sales/sales-orders/utils/', {
      params: { static: 'true' },
    });
  });

  it('createCrudApi supports service: "erp" shorthand', async () => {
    const erpPostSpy = vi.spyOn(erpHttp, 'post').mockResolvedValueOnce({ id: 'new-1' });

    const uomApi = createCrudApi('/api/inventory-management/uom', {
      service: 'erp',
      createPath: '/create-uom/',
    });

    await uomApi.create({ name: 'Kilogram', symbol: 'kg' });
    expect(erpPostSpy).toHaveBeenCalledWith('/api/inventory-management/uom/create-uom/', {
      name: 'Kilogram',
      symbol: 'kg',
    });
  });
});
