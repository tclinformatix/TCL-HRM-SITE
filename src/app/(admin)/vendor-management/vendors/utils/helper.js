export const toArray = (v) => (Array.isArray(v) ? v : Array.isArray(v?.results) ? v.results : Array.isArray(v?.data) ? v.data : []);

export const toOpt = (list, getVal, getLabel) =>
  toArray(list).map((x) => ({ value: getVal(x), label: getLabel(x) }));

export const CAPABILITY_TYPES = [
  { value: 'ITEM', label: 'Item' },
  { value: 'ITEM_CATEGORY', label: 'Item Category' },
  { value: 'ITEM_SUBCATEGORY', label: 'Item Sub-category' },
  { value: 'SERVICE', label: 'Service' },
  { value: 'CUSTOM', label: 'Custom' },
];

export const DATA_TYPES = [
  { value: 'TEXT', label: 'Text' },
  { value: 'NUMBER', label: 'Number' },
  { value: 'BOOLEAN', label: 'Boolean' },
  { value: 'DATE', label: 'Date' },
  { value: 'SELECT', label: 'Select (single)' },
  { value: 'MULTISELECT', label: 'Select (multiple)' },
];

export const capabilityTypeLabel = (v) => CAPABILITY_TYPES.find((t) => t.value === v)?.label || v;

/**
 * Renders an item as its catalogue path: "Category > Sub-category > Item name".
 * Segments that are missing are simply skipped, so the label degrades to just
 * the item name rather than showing empty separators.
 */
export const itemPathLabel = (item) =>
  [item?.category_name, item?.sub_category_name, item?.name].filter(Boolean).join(' > ');
