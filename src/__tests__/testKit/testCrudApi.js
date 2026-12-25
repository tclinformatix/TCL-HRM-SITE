import { describe, it, expect, vi, beforeEach } from 'vitest';
import { http } from '@/utils/httpClient';

/**
 * Generalized test runner for module CRUD APIs (both HRM `http` and ERP `erpHttp`).
 *
 * @param {object} apiObject
 * @param {object} options
 * @param {string} options.basePath - Endpoint URL prefix
 * @param {string} [options.utilsBasePath] - Optional utils endpoint URL prefix when utils live on a sibling route
 * @param {object} [options.client=http] - HTTP client instance (`http` for HRM, `erpHttp` for ERP)
 * @param {string} [options.updateMethod='patch'] - HTTP verb used by `apiObject.update`
 * @param {string[]} [options.methods] - Methods to verify ('get', 'getById', 'create', 'update', 'delete', 'getUtils')
 */
export function testCrudApi(
  apiObject,
  {
    basePath,
    utilsBasePath,
    client = http,
    updateMethod = 'patch',
    methods = ['get', 'getById', 'create', 'update'],
  }
) {
  describe(`API Contract: ${basePath}`, () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    if (methods.includes('get') && typeof apiObject.get === 'function') {
      it('calls get/list endpoint with GET and query params', async () => {
        const spy = vi.spyOn(client, 'get').mockResolvedValueOnce({ results: [], count: 0 });
        await apiObject.get({ page: 2, search: 'test' });
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(basePath),
          expect.objectContaining({ params: expect.objectContaining({ page: 2, search: 'test' }) })
        );
      });
    }

    if (methods.includes('getById') && typeof apiObject.getById === 'function') {
      it('calls getById endpoint with GET and record ID', async () => {
        const spy = vi.spyOn(client, 'get').mockResolvedValueOnce({ id: 42 });
        await apiObject.getById(42);
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining('42'),
          expect.anything()
        );
      });
    }

    if (methods.includes('create') && typeof apiObject.create === 'function') {
      it('calls create endpoint with POST and payload', async () => {
        const payload = { title: 'Test Request' };
        const spy = vi.spyOn(client, 'post').mockResolvedValueOnce({ id: 1, ...payload });
        await apiObject.create(payload);
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(basePath),
          payload
        );
      });
    }

    if (methods.includes('update') && typeof apiObject.update === 'function') {
      const verb = String(updateMethod || 'patch').toLowerCase();
      it(`calls update endpoint with ${verb.toUpperCase()} and payload`, async () => {
        const payload = { title: 'Updated' };
        const spy = vi.spyOn(client, verb).mockResolvedValueOnce({ id: 10, ...payload });
        await apiObject.update(10, payload);
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining('10'),
          payload
        );
      });
    }

    if (methods.includes('delete') && typeof apiObject.delete === 'function') {
      it('calls delete endpoint with DELETE and record ID', async () => {
        const spy = vi.spyOn(client, 'delete').mockResolvedValueOnce(null);
        await apiObject.delete(99);
        expect(spy).toHaveBeenCalledWith(expect.stringContaining('99'));
      });
    }

    if (methods.includes('getUtils') && typeof apiObject.getUtils === 'function') {
      it('calls getUtils endpoint with GET and MetadataBuilder static flag', async () => {
        const spy = vi.spyOn(client, 'get').mockResolvedValueOnce({ companies: [] });
        await apiObject.getUtils({ static: 'true' });
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(utilsBasePath || basePath),
          expect.objectContaining({ params: expect.objectContaining({ static: 'true' }) })
        );
      });
    }
  });
}

export default testCrudApi;
