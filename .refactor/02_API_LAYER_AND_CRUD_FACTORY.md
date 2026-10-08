# 02. Flexible API Client & TanStack Query Integration

## 1. Real-World Reality: Why Rigid Endpoint Templates Fail

In real-world enterprise ERP backends, endpoints frequently deviate from rigid REST naming:
* Some list endpoints are `/fetch/`, others are `/`, `/list/`, or `/filter/`.
* Some update endpoints are `/${id}/update/`, others are `/${id}/` (PUT/PATCH), or `/edit-item/`.
* Some endpoints take query params as `company_id`, others as `companyId` or `company`.
* Some modules have special custom actions (`/bulk-approve/`, `/current-salary/`, `/sync/`, `/export-pdf/`).

**Conclusion:** Forcing a rigid URL template generator (`createModuleApi('/path')`) creates friction whenever an endpoint deviates.

---

## 2. The New Architectural Solution

We split the API and data fetching into two decoupled, robust layers:

1. **Layer A: Unopinionated Authenticated HTTP Client (`httpClient.js`)**
   * Pure request executor with zero endpoint assumptions.
   * Handles: BaseURL, Bearer tokens, silent token refresh via `authenticatedFetch`, and unified error extraction (`handleApiError`).
   * Gives modules full freedom to call whatever URL or HTTP verb they need.

2. **Layer B: Server State Management via TanStack Query (React Query v5)**
   * Manages caching, request deduplication, loading states, background refetching, and cache invalidation.

```mermaid
graph TD
    UI[Components & Modals] --> TanStack[TanStack Query v5]
    TanStack --> ModuleAPI[Module API Service Functions]
    ModuleAPI --> HTTP[Authenticated httpClient]
    HTTP --> Refresh[secureTokenManager & Silent Refresh]
    HTTP --> Backend[Django REST Backend]
```

---

## 3. Layer A: The Unopinionated HTTP Client (`src/utils/httpClient.js`)

A lightweight, robust client that guarantees proper auth headers and silent refresh on every call:

```javascript
// src/utils/httpClient.js
import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

export const serializeParams = (params = {}) => {
  if (!params || typeof params !== 'object') return '';
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, val]) => {
    if (val === undefined || val === null || val === '') return;
    if (Array.isArray(val)) {
      val.forEach(item => {
        if (item !== undefined && item !== null && item !== '') {
          queryParams.append(key, String(item));
        }
      });
    } else if (typeof val === 'object') {
      Object.entries(val).forEach(([subKey, subVal]) => {
        if (subVal !== undefined && subVal !== null && subVal !== '') {
          queryParams.append(subKey, String(subVal));
        }
      });
    } else {
      queryParams.append(key, String(val));
    }
  });

  const query = queryParams.toString();
  return query ? `?${query}` : '';
};

const request = async (urlPath, options = {}) => {
  const fullUrl = urlPath.startsWith('http') ? urlPath : `${BaseURL}${urlPath}`;
  const response = await authenticatedFetch(fullUrl, options);
  return handleApiError(response);
};

export const http = {
  get: (url, { params, headers } = {}) => 
    request(`${url}${serializeParams(params)}`, { method: 'GET', headers }),

  post: (url, body, { params, headers } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return request(`${url}${serializeParams(params)}`, {
      method: 'POST',
      headers,
      body: isFormData ? body : JSON.stringify(body),
    });
  },

  put: (url, body, { params, headers } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return request(`${url}${serializeParams(params)}`, {
      method: 'PUT',
      headers,
      body: isFormData ? body : JSON.stringify(body),
    });
  },

  patch: (url, body, { params, headers } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return request(`${url}${serializeParams(params)}`, {
      method: 'PATCH',
      headers,
      body: isFormData ? body : JSON.stringify(body),
    });
  },

  delete: (url, { params, headers } = {}) => 
    request(`${url}${serializeParams(params)}`, { method: 'DELETE', headers }),
};
```

---

## 4. How Modules Define Their API (Clean, Flexible & Explicit)

Instead of 250 lines of duplicate `getHeaders` and error handling, each module simply exports concise functions:

```javascript
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/utils/api.js
import { http } from '@/utils/httpClient';

const BASE = '/api/salary_appraisal/salary-increment-management';

export const salaryIncrementApi = {
  // Standard or custom endpoint naming is completely supported:
  list: (params) => http.get(`${BASE}/fetch/`, { params }),
  getById: (id) => http.get(`${BASE}/${id}/`),
  getUtils: (params) => http.get(`${BASE}/utils/`, { params }),
  getCurrentSalary: (params) => http.get(`${BASE}/current-salary/`, { params }),
  create: (data) => http.post(`${BASE}/create/`, data),
  update: (id, data) => http.put(`${BASE}/${id}/update/`, data),
  delete: (id) => http.delete(`${BASE}/${id}/delete/`),
  getHistory: (id) => http.get(`${BASE}/${id}/history/`),
  getModelHistory: (params) => http.get(`${BASE}/model-history/`, { params }),
};
```

---

## 5. Layer B: How TanStack Query Enhances the Architecture

By adopting TanStack Query v5, we solve the hardest state management problems natively:

### 1. Consistent Query Key Convention
```javascript
export const salaryIncrementKeys = {
  all: ['salary-increments'],
  lists: () => [...salaryIncrementKeys.all, 'list'],
  list: (companyId, params) => [...salaryIncrementKeys.lists(), companyId, params],
  details: () => [...salaryIncrementKeys.all, 'detail'],
  detail: (id) => [...salaryIncrementKeys.details(), id],
  utils: (companyId, type, params) => [...salaryIncrementKeys.all, 'utils', companyId, type, params],
  staticUtils: () => [...salaryIncrementKeys.all, 'utils', 'static'],
};
```

### 2. Zero-Prop-Drilling Cache Invalidation (Mutations)
When a modal creates, updates, or deletes an item:

```javascript
const queryClient = useQueryClient();

const createMutation = useMutation({
  mutationFn: salaryIncrementApi.create,
  onSuccess: () => {
    // Automatically marks the table data as stale and refetches in the background
    queryClient.invalidateQueries({ queryKey: salaryIncrementKeys.lists() });
    showToast('Increment created successfully', 'success');
    onHide();
  },
  onError: (err) => showToast(err.message, 'danger'),
});
```
* **No more passing `fetchList()` callbacks down through 4 levels of components!**
* The parent table re-renders seamlessly with fresh data.

### 3. Request Deduplication & Background Fetching
* If the user switches tabs and comes back, TanStack Query ensures data is up-to-date.
* If two components on the screen request the same data simultaneously, only **one** network request is fired.
