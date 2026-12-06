import { round3 } from './poCalculations';

export function mapSupplierOptions(suppliers = []) {
  return (Array.isArray(suppliers) ? suppliers : []).map((s) => ({
    value: String(s.id ?? s.value ?? ''),
    label:
      s.supplier_name ||
      s.vendor_name ||
      s.name ||
      s.company_name ||
      s.label ||
      `Supplier #${s.id}`,
    code: s.vendor_code || '',
    raw: s,
  }));
}

export function mapCurrencyOptions(currencies = []) {
  return (Array.isArray(currencies) ? currencies : []).map((c) => {
    const code = c.code || '';
    const symbol = c.symbol || '';
    const name = c.name || '';
    const label =
      c.label ||
      (code
        ? `${code}${symbol ? ` (${symbol})` : ''}${name ? ` — ${name}` : ''}`
        : name || `Currency #${c.id}`);
    return {
      value: String(c.id ?? c.value ?? ''),
      label,
      code,
      symbol,
      name,
      raw: c,
    };
  });
}

export function mapEmployeeOptions(employees = []) {
  return (Array.isArray(employees) ? employees : []).map((e) => ({
    value: String(e.id ?? e.value ?? ''),
    label:
      e.employee_full_name ||
      e.full_name ||
      e.name ||
      e.label ||
      e.employee_id ||
      `Employee #${e.id}`,
    employeeCode: e.employee_id || '',
    raw: e,
  }));
}

export function mapTermsOptions(terms = []) {
  return (Array.isArray(terms) ? terms : []).map((t) => ({
    value: String(t.id ?? t.value ?? ''),
    label: t.title || t.name || t.label || `Terms #${t.id}`,
    content:
      t.content ||
      t.terms_and_conditions ||
      t.terms_and_conditions_text ||
      t.text ||
      t.description ||
      '',
    raw: t,
  }));
}

export function mapItemOptions(items = []) {
  return (Array.isArray(items) ? items : []).map((item) => {
    const name = item.name || item.item_name || item.label || '';
    const sku = item.sku || item.item_code || '';
    return {
      value: String(item.id ?? item.value ?? ''),
      label: sku ? `${name} (${sku})` : name || `Item #${item.id}`,
      name,
      sku,
      unitId: item.unit_id ?? item.default_unit_id ?? item.uom_id ?? '',
      raw: item,
    };
  });
}

export function mapUomOptions(uoms = []) {
  return (Array.isArray(uoms) ? uoms : []).map((u) => {
    const name = u.name || u.unit_name || u.label || '';
    const symbol = u.symbol || '';
    return {
      value: String(u.id ?? u.value ?? ''),
      label: symbol ? `${name} (${symbol})` : name || `UOM #${u.id}`,
      name,
      symbol,
      raw: u,
    };
  });
}

export function mapRequisitionSourceOptions(rows = [], mode = 'from_requisition') {
  return (Array.isArray(rows) ? rows : []).map((r) => {
    const id = String(r.id ?? r.value ?? '');
    if (mode === 'from_raised_po') {
      const raisedNo = r.raised_no || '';
      const reqNo = r.requisition_no || '';
      const label =
        r.label ||
        (raisedNo && reqNo
          ? `${raisedNo} — ${reqNo}`
          : raisedNo || reqNo || `Raised PO #${id}`);
      return { value: id, label, raw: r };
    }
    const label = r.label || r.requisition_no || `Requisition #${id}`;
    return { value: id, label, raw: r };
  });
}

export function resolveBaseCurrencyId(currencyOptions = []) {
  if (!currencyOptions.length) return '';
  const bdt = currencyOptions.find(
    (c) => String(c.code || '').toUpperCase() === 'BDT'
  );
  return bdt ? bdt.value : currencyOptions[0].value;
}

export function normalizePoRequisitionLine(
  rawLine,
  defaultVat = '15.000',
  defaultAit = '5.000',
  isEmployeeSettled = false
) {
  const qtyRaw =
    rawLine.remaining_quantity ??
    rawLine.quantity ??
    rawLine.requisition_quantity ??
    rawLine.ordered_quantity ??
    1;
  const qty = Number(qtyRaw) > 0 ? round3(qtyRaw).toFixed(3) : '1.000';
  const unitPrice = round3(
    rawLine.estimated_unit_price ?? rawLine.unit_price ?? 0
  ).toFixed(2);
  const itemId = rawLine.item_id ?? rawLine.item?.id ?? rawLine.item ?? '';
  const unitId =
    rawLine.order_unit_id ??
    rawLine.unit_id ??
    rawLine.requisition_unit_id ??
    rawLine.requisition_unit?.id ??
    rawLine.unit?.id ??
    '';
  const taggedId =
    rawLine.tagged_requisition_line_id ??
    rawLine.requisition_line_id ??
    rawLine.id ??
    '';

  return {
    checked: true,
    item_id: itemId ? String(itemId) : '',
    item_name: rawLine.item_name || rawLine.item?.name || '',
    item_sku: rawLine.item_sku || rawLine.item?.sku || '',
    order_unit_id: unitId ? String(unitId) : '',
    unit_name:
      rawLine.unit_name ||
      rawLine.requisition_unit_name ||
      rawLine.unit?.name ||
      '',
    unit_symbol:
      rawLine.unit_symbol ||
      rawLine.requisition_unit_symbol ||
      rawLine.unit?.symbol ||
      '',
    ordered_quantity: qty,
    remaining_quantity: rawLine.remaining_quantity ?? null,
    requisition_quantity: rawLine.requisition_quantity ?? rawLine.quantity ?? null,
    unit_price: unitPrice,
    description: rawLine.description || '',
    value_added_tax_percentage: round3(
      rawLine.value_added_tax_percentage ?? defaultVat ?? 0
    ).toFixed(3),
    advance_income_tax_percentage: isEmployeeSettled
      ? '0.000'
      : round3(rawLine.advance_income_tax_percentage ?? defaultAit ?? 0).toFixed(3),
    discount_amount: round3(rawLine.discount_amount ?? 0).toFixed(3),
    shop_bill_ref: '',
    tagged_requisition_line_id: taggedId ? String(taggedId) : '',
  };
}
