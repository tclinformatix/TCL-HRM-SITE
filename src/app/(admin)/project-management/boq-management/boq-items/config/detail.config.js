/**
 * BOQ Items has no standalone detail route of its own; each BOQ item links to its
 * parent BOQ Header detail page (/boq-items/[boqHeaderId]) or its Budget detail page.
 * Kept as a canonical 3-Config stub per the @/core standard.
 */
export const BOQ_ITEMS_DETAIL_CONFIG = {
  sections: [],
};

export default BOQ_ITEMS_DETAIL_CONFIG;
