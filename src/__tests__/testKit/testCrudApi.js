import { describe, it, expect, vi, beforeEach } from 'vitest';
import { http } from '@/utils/httpClient';

/**
 * Generalized test runner for module CRUD APIs
 *
 * @param {object} apiObject
 * @param {object} options
 * @param {string} options.basePath - Endpoint URL prefix
 * @param {string[]} [options.methods] - Methods to test
 */
export function testCrudApi(apiObject, { basePath, methods = ['get', 'getById', 'create', 'update'] }) {
  describe(`API Contract: ${basePath}`, () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    if (methods.includes('get') && typeof apiObject.get === 'function') {
      it('calls get/list endpoint with GET and query params', async () => {
        const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
        await apiObject.get({ page: 2, search: 'test' });
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(basePath),
          expect.objectContaining({ params: expect.objectContaining({ page: 2, search: 'test' }) })
        );
      });
    }

    if (methods.includes('getById') && typeof apiObject.getById === 'function') {
      it('calls getById endpoint with GET and record ID', async () => {
        const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ id: 42 });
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
        const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 1, ...payload });
        await apiObject.create(payload);
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(basePath),
          payload
        );
      });
    }

    if (methods.includes('update') && typeof apiObject.update === 'function') {
      it('calls update endpoint with PATCH and payload', async () => {
        const payload = { title: 'Updated' };
        const spy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 10, ...payload });
        await apiObject.update(10, payload);
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining('10'),
          payload
        );
      });
    }
  });
}

export default testCrudApi;
