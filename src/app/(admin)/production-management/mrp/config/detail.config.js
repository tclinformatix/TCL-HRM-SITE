import { DETAILS_ACTIONS } from '@/core';

export const MRP_CHIPS = [
  { key: '', label: 'All' },
  { key: 'OPEN', label: 'To Act On' },
  { key: 'PRODUCE', label: 'Produce' },
  { key: 'PURCHASE', label: 'Purchase' },
  { key: 'NONE', label: 'Covered' },
];

export const MRP_DETAIL_CONFIG = {
  guideId: 'production-mrp/detail',
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: [],
};

export default MRP_DETAIL_CONFIG;
