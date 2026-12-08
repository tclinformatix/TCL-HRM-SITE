import {
  addMoney,
  subMoney,
  percentOf,
  sumMoney,
  roundMoney,
  computeLineTotal,
  isBalanced,
} from '../../utils/erpMoney';

/**
 * Pure financial, error-extraction, voucher-trace, and attachment utilities
 * for Architecture D (Multi-Line Commercial & Financial Documents).
 */

/**
 * Extracts standard numeric line attributes from heterogeneous ERP line shapes
 * (Sales, PO, GRN, BOQ, Budget, Construction IPC/VO).
 */
function defaultExtractCommercialLine(line = {}) {
  const quantity = line.quantity ?? line.qty ?? 0;
  const unitPrice = line.unit_price ?? line.unitPrice ?? line.rate ?? line.price ?? 0;
  const discountPct =
    line.discount_percent ?? line.discount_pct ?? line.discountPct ?? 0;
  const discountAmount =
    line.discount_amount !== undefined &&
    line.discount_amount !== null &&
    line.discount_amount !== ''
      ? line.discount_amount
      : line.discountAmount !== undefined &&
        line.discountAmount !== null &&
        line.discountAmount !== ''
      ? line.discountAmount
      : null;
  const taxPct =
    line.tax_percent ??
    line.tax_rate ??
    line.taxPct ??
    line.vat_percent ??
    line.vat_rate ??
    line.vatPct ??
    0;
  const aitPct = line.ait_percent ?? line.ait_rate ?? line.aitPct ?? 0;

  return {
    quantity,
    unitPrice,
    discountPct,
    discountAmount,
    taxPct,
    aitPct,
  };
}

/**
 * Computes exact commercial document waterfall totals using `erpMoney` BigInt arithmetic:
 * - Line-level gross, line discount, net, tax/VAT, AIT, and total
 * - Optional header-level discount (amount or percent of line net subtotal)
 * - Optional shipping & other charges
 */
export function computeCommercialTotals(
  lines = [],
  {
    extractLine = defaultExtractCommercialLine,
    headerDiscountPercent = 0,
    headerDiscountAmount = 0,
    shippingCharge = 0,
    otherCharges = 0,
    deductAit = false,
    decimals = 2,
  } = {}
) {
  const safeLines = Array.isArray(lines) ? lines : [];

  const lineResults = safeLines.map((row, index) => {
    const spec = extractLine(row, index) || {};
    return computeLineTotal({
      quantity: spec.quantity ?? 0,
      unitPrice: spec.unitPrice ?? 0,
      discountPct: spec.discountPct ?? 0,
      discountAmount: spec.discountAmount ?? null,
      taxPct: spec.taxPct ?? 0,
      vatPct: spec.vatPct ?? 0,
      aitPct: spec.aitPct ?? 0,
      deductAit,
      decimals,
    });
  });

  const subtotal = sumMoney(lineResults, decimals, (r) => r.gross);
  const lineDiscountTotal = sumMoney(lineResults, decimals, (r) => r.discount);
  const lineNetTotal = sumMoney(lineResults, decimals, (r) => r.net);

  const explicitHeaderDiscount = roundMoney(headerDiscountAmount || 0, decimals);
  const computedHeaderDiscount =
    explicitHeaderDiscount > 0
      ? explicitHeaderDiscount
      : Number(headerDiscountPercent) > 0
      ? percentOf(lineNetTotal, headerDiscountPercent, decimals)
      : 0;
  const headerDiscount =
    computedHeaderDiscount > lineNetTotal ? lineNetTotal : computedHeaderDiscount;

  const discountTotal = addMoney(lineDiscountTotal, headerDiscount, decimals);
  const netTotal = subMoney(lineNetTotal, headerDiscount, decimals);
  const taxTotal = sumMoney(lineResults, decimals, (r) => r.tax);
  const aitTotal = sumMoney(lineResults, decimals, (r) => r.ait);
  const roundedShipping = roundMoney(shippingCharge || 0, decimals);
  const roundedOther = roundMoney(otherCharges || 0, decimals);

  let grandTotal = addMoney(netTotal, taxTotal, decimals);
  grandTotal = deductAit
    ? subMoney(grandTotal, aitTotal, decimals)
    : addMoney(grandTotal, aitTotal, decimals);
  grandTotal = addMoney(grandTotal, roundedShipping, decimals);
  grandTotal = addMoney(grandTotal, roundedOther, decimals);

  return {
    subtotal,
    lineDiscountTotal,
    headerDiscount,
    discountTotal,
    netTotal,
    taxTotal,
    aitTotal,
    shippingCharge: roundedShipping,
    otherCharges: roundedOther,
    grandTotal,
    lineResults,
    lineCount: safeLines.length,
  };
}

/**
 * Computes exact double-entry journal totals (Total Debit, Total Credit,
 * Difference, and Balanced check) using `erpMoney`.
 */
export function computeJournalTotals(
  lines = [],
  { debitKey = 'debit', creditKey = 'credit', decimals = 2 } = {}
) {
  const safeLines = Array.isArray(lines) ? lines : [];
  const totalDebit = sumMoney(safeLines, decimals, (row) => row?.[debitKey] ?? 0);
  const totalCredit = sumMoney(safeLines, decimals, (row) => row?.[creditKey] ?? 0);
  const difference = subMoney(totalDebit, totalCredit, decimals);
  const absDifference = difference < 0 ? roundMoney(-difference, decimals) : difference;
  const balanced = isBalanced(totalDebit, totalCredit, decimals);

  return {
    totalDebit,
    totalCredit,
    difference,
    absDifference,
    balanced,
    lineCount: safeLines.length,
  };
}

/**
 * Safely reads a cell-level or row-level error message from RHF `formState.errors`
 * for an array field (`errors[name][index][fieldKey]`).
 */
export function getRowFieldError(errors, name, index, fieldKey = null) {
  if (!errors || !name) return null;
  const segments = String(name).split('.');
  let current = errors;
  for (const seg of segments) {
    if (!current || typeof current !== 'object') return null;
    current = current[seg];
  }
  const rowErr = current?.[index];
  if (!rowErr) return null;

  if (!fieldKey) {
    return rowErr?.root?.message || (typeof rowErr?.message === 'string' ? rowErr.message : null);
  }

  const cellErr = rowErr?.[fieldKey];
  if (!cellErr) return null;
  return typeof cellErr === 'string' ? cellErr : cellErr?.message || null;
}

/**
 * Reads top-level validation error for an array field (e.g. "At least one line is required").
 */
export function getArrayRootError(errors, name) {
  if (!errors || !name) return null;
  const segments = String(name).split('.');
  let current = errors;
  for (const seg of segments) {
    if (!current || typeof current !== 'object') return null;
    current = current[seg];
  }
  if (!current) return null;
  if (typeof current.message === 'string' && current.message) return current.message;
  if (typeof current.root?.message === 'string' && current.root.message) {
    return current.root.message;
  }
  return null;
}

/**
 * Formats a byte size into human-readable units (B, KB, MB, GB).
 */
export function formatAttachmentSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) return '';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${(bytes / k ** i).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function isImageAttachment(fileOrUrl) {
  if (!fileOrUrl) return false;
  if (typeof fileOrUrl === 'object' && fileOrUrl.type?.startsWith('image/')) return true;
  if (typeof fileOrUrl === 'object' && fileOrUrl.content_type?.startsWith('image/')) return true;
  const target =
    typeof fileOrUrl === 'string'
      ? fileOrUrl
      : fileOrUrl.name ||
        fileOrUrl.file_name ||
        fileOrUrl.original_name ||
        fileOrUrl.url ||
        fileOrUrl.file ||
        fileOrUrl.document ||
        fileOrUrl.attachment ||
        '';
  return /\.(png|jpe?g|gif|webp|svg|bmp|ico|jfif)(\?.*)?$/i.test(String(target));
}

export function isPdfAttachment(fileOrUrl) {
  if (!fileOrUrl) return false;
  if (typeof fileOrUrl === 'object' && fileOrUrl.type === 'application/pdf') return true;
  if (typeof fileOrUrl === 'object' && fileOrUrl.content_type === 'application/pdf') return true;
  const target =
    typeof fileOrUrl === 'string'
      ? fileOrUrl
      : fileOrUrl.name ||
        fileOrUrl.file_name ||
        fileOrUrl.original_name ||
        fileOrUrl.url ||
        fileOrUrl.file ||
        fileOrUrl.document ||
        fileOrUrl.attachment ||
        '';
  return /\.pdf(\?.*)?$/i.test(String(target));
}

function extractFilenameFromUrl(url, fallback) {
  if (!url) return fallback;
  try {
    const clean = String(url).split('?')[0];
    const parts = clean.split('/').filter(Boolean);
    return decodeURIComponent(parts[parts.length - 1] || '') || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Normalizes heterogeneous attachment lists (`File`, URL string, or ERP record objects)
 * into a uniform array for `DocumentAttachmentsSection`.
 */
export function normalizeDocumentAttachments(items = []) {
  if (!Array.isArray(items)) return [];

  return items.filter(Boolean).map((item, idx) => {
    const fallbackName = `Document #${idx + 1}`;

    if (typeof File !== 'undefined' && item instanceof File) {
      return {
        id: `local-file-${idx}-${item.name}`,
        name: item.name || fallbackName,
        url: '',
        size: item.size,
        sizeText: formatAttachmentSize(item.size),
        isImage: isImageAttachment(item),
        isPdf: isPdfAttachment(item),
        uploadedAt: null,
        uploadedBy: '',
        description: '',
        raw: item,
      };
    }

    if (typeof item === 'string') {
      return {
        id: `url-${idx}`,
        name: extractFilenameFromUrl(item, fallbackName),
        url: item,
        size: null,
        sizeText: '',
        isImage: isImageAttachment(item),
        isPdf: isPdfAttachment(item),
        uploadedAt: null,
        uploadedBy: '',
        description: '',
        raw: item,
      };
    }

    const url = item.url || item.file_url || item.file || item.document || item.attachment || '';
    const explicitName = item.name || item.file_name || item.filename || item.original_name || item.title || '';
    const name = explicitName || extractFilenameFromUrl(url, fallbackName);
    const size =
      typeof item.size === 'number'
        ? item.size
        : typeof item.file_size === 'number'
        ? item.file_size
        : null;

    return {
      id: item.id ?? item.pk ?? item.uuid ?? `att-${idx}`,
      name,
      url,
      size,
      sizeText: size !== null ? formatAttachmentSize(size) : '',
      isImage: isImageAttachment(item),
      isPdf: isPdfAttachment(item),
      uploadedAt: item.uploaded_at || item.created_at || null,
      uploadedBy:
        item.uploaded_by_name ||
        item.created_by_name ||
        (typeof item.uploaded_by === 'string' ? item.uploaded_by : '') ||
        '',
      description: item.description || item.note || item.remarks || '',
      raw: item,
    };
  });
}

/**
 * Normalizes vouchers from either an explicit array, a single voucher object,
 * or a document record (`voucher`, `vouchers`, `journal_entry_id`, `reversal_voucher`, etc.)
 * for `AccountingTraceCard`.
 */
export function normalizeAccountingVouchers({ vouchers = null, record = null } = {}) {
  const list = [];

  const pushVoucher = (entry, fallbackLabel = 'Journal Voucher', idx = 0) => {
    if (!entry) return;
    const entryId =
      entry.entryId ??
      entry.journal_entry_id ??
      entry.entry_id ??
      entry.voucher_id ??
      entry.id ??
      null;
    const docNo =
      entry.docNo ??
      entry.voucher_no ??
      entry.doc_no ??
      entry.entry_no ??
      entry.journal_entry_no ??
      null;
    const status = entry.status ?? entry.voucher_status ?? entry.journal_entry_status ?? null;
    const lastError = entry.last_error ?? entry.error ?? null;

    if (!entryId && !docNo && String(status || '').toUpperCase() !== 'FAILED') {
      return;
    }

    list.push({
      key: entry.key || `${fallbackLabel}-${entryId || docNo || idx}`,
      label: entry.label || entry.kind || entry.voucher_type || fallbackLabel,
      entryId,
      docNo,
      status,
      lastError,
      href: entry.href || null,
      voucher: entry.voucher || {
        journal_entry_id: entryId,
        voucher_no: docNo,
        status,
        last_error: lastError,
      },
    });
  };

  if (Array.isArray(vouchers)) {
    vouchers.forEach((v, idx) => pushVoucher(v, v?.label || `Voucher #${idx + 1}`, idx));
  } else if (vouchers && typeof vouchers === 'object') {
    pushVoucher(vouchers, vouchers.label || 'Journal Voucher', 0);
  }

  if (list.length === 0 && record && typeof record === 'object') {
    if (Array.isArray(record.vouchers) && record.vouchers.length > 0) {
      record.vouchers.forEach((v, idx) =>
        pushVoucher(v, v?.label || v?.purpose || `Voucher #${idx + 1}`, idx)
      );
    } else if (record.voucher && typeof record.voucher === 'object') {
      pushVoucher(record.voucher, 'Journal Voucher', 0);
    } else if (
      record.journal_entry_id ||
      record.voucher_id ||
      record.voucher ||
      record.voucher_no ||
      record.journal_entry_no
    ) {
      pushVoucher(
        {
          journal_entry_id:
            record.journal_entry_id ??
            record.journal_entry ??
            record.voucher_id ??
            (typeof record.voucher === 'string' || typeof record.voucher === 'number'
              ? record.voucher
              : null),
          voucher_no: record.voucher_no ?? record.journal_entry_no ?? record.voucher_doc_no,
          status: record.voucher_status ?? record.journal_entry_status,
          last_error: record.voucher_error ?? record.posting_error,
        },
        'Journal Voucher',
        0
      );
    }

    if (record.reversal_voucher && typeof record.reversal_voucher === 'object') {
      pushVoucher(record.reversal_voucher, 'Reversal Voucher', 1);
    } else if (
      record.reversal_journal_entry_id ||
      record.reversal_voucher_id ||
      record.reversal_voucher ||
      record.reversal_voucher_no
    ) {
      pushVoucher(
        {
          journal_entry_id:
            record.reversal_journal_entry_id ??
            record.reversal_voucher_id ??
            (typeof record.reversal_voucher === 'string' ||
            typeof record.reversal_voucher === 'number'
              ? record.reversal_voucher
              : null),
          voucher_no: record.reversal_voucher_no,
          status: record.reversal_voucher_status || 'POSTED',
        },
        'Reversal Voucher',
        1
      );
    }
  }

  return list;
}
