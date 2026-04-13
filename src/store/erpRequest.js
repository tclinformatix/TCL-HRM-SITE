import { erpStore } from './erpStore'
import { erpApi } from './erpApi'

export const erpRequest = async ({ url, method = 'GET', body, params, headers }) => {
  const result = await erpStore.dispatch(
    erpApi.endpoints.erpRequest.initiate({
      url,
      method,
      body,
      params,
      headers,
    }),
  )

  if (result.error) {
    const errorPayload = result.error.data ?? result.error

    return {
      ok: false,
      status: result.error.status ?? 500,
      headers: new Headers(),
      json: async () => errorPayload,
      text: async () => (typeof errorPayload === 'string' ? errorPayload : JSON.stringify(errorPayload)),
      blob: async () => new Blob(),
    }
  }

  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-length': '1' }),
    json: async () => result.data,
    text: async () => (typeof result.data === 'string' ? result.data : JSON.stringify(result.data)),
    blob: async () => new Blob([typeof result.data === 'string' ? result.data : JSON.stringify(result.data)]),
  }
}
