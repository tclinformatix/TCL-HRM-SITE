import { createCrudApi } from '@/core';
import { COMPANY_RELATIONSHIP_CONFIG } from '../config/module.config';

export const RELATIONSHIP_TYPES = [
  { value: 'SUBSIDIARY', label: 'Subsidiary', variant: 'primary', icon: 'solar:branching-paths-down-broken' },
  { value: 'SISTER', label: 'Sister Concern', variant: 'info', icon: 'solar:users-group-two-rounded-broken' },
  { value: 'PARTNER', label: 'Business Partner', variant: 'success', icon: 'solar:handshake-linear' },
  { value: 'VENDOR', label: 'Vendor', variant: 'warning', icon: 'solar:box-broken' },
  { value: 'CLIENT', label: 'Client', variant: 'purple', icon: 'solar:user-check-broken' },
  { value: 'COMPETITOR', label: 'Competitor', variant: 'danger', icon: 'solar:shield-warning-broken' },
  { value: 'OTHER', label: 'Other', variant: 'secondary', icon: 'solar:link-broken' },
];

export const getRelationshipTypeConfig = (type) => {
  const match = RELATIONSHIP_TYPES.find((t) => t.value === type);
  return match || { value: type, label: type, variant: 'secondary', icon: 'solar:link-broken' };
};

export const companyRelationshipApi = createCrudApi(
  COMPANY_RELATIONSHIP_CONFIG.apiBasePath,
  {
    listPath: '/fetch-all/',
    detailPath: '/details/',
    defaultPageSize: 20,
    custom: ({ base, http }) => ({
      getUtils: async (params = {}) => {
        const res = await http.get(`${base}/utils/`, { params });
        if (params?.static && (!res?.relationship_types || res.relationship_types.length === 0)) {
          return {
            ...(res || {}),
            relationship_types: RELATIONSHIP_TYPES.map((t) => [t.value, t.label]),
          };
        }
        return res;
      },

      getByCompany: (companyId) => http.get(`${base}/by-company/${companyId}/`),

      getSubsidiaries: (companyId) => http.get(`${base}/subsidiaries/${companyId}/`),

      getSisters: (companyId) => http.get(`${base}/sisters/${companyId}/`),

      getPartners: (companyId) => http.get(`${base}/partners/${companyId}/`),

      getHierarchy: (companyId) => http.get(`${base}/hierarchy/${companyId}/`),
    }),
  }
);

export default companyRelationshipApi;
