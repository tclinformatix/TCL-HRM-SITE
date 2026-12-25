import { erpMoney } from '@/core';

const num = (v) => Number(erpMoney.round(v ?? 0, 2));

/**
 * Fixed-point GL impact preview builders for Construction billing, POC revenue
 * recognition, and WIP relief documents. Shared across `[id]` detail pages and
 * action modals so all previews use identical `erpMoney` arithmetic.
 */

export function buildIpcGlLines(ipc) {
  if (!ipc) return [];
  const net = num(ipc.net_certified_amount);
  const retention = num(ipc.retention_amount);
  const advRec = num(ipc.advance_recovery_amount);
  const tax = num(ipc.tax_amount);
  const revenue = Number(erpMoney.add(ipc.gross_work_value ?? 0, ipc.escalation_amount ?? 0, 2));
  const vat = num(ipc.vat_amount);

  return [
    {
      account: 'Accounts Receivable',
      debit: net,
      description: 'Net certified',
    },
    retention
      ? {
          account: 'Retention Receivable',
          debit: retention,
        }
      : null,
    advRec
      ? {
          account: 'Advance Recovery',
          debit: advRec,
        }
      : null,
    tax
      ? {
          account: 'Withholding Tax (AIT) Receivable',
          debit: tax,
        }
      : null,
    {
      account: 'Contract Revenue',
      credit: revenue,
      description: 'Gross + escalation',
    },
    vat
      ? {
          account: 'VAT Output',
          credit: vat,
        }
      : null,
  ].filter(Boolean);
}

export function buildIpcReceiptGlLines(amount) {
  const val = num(amount);
  if (!val) return [];
  return [
    { account: 'Bank', debit: val },
    { account: 'Accounts Receivable', credit: val },
  ];
}

export function buildRaGlLines(ra) {
  if (!ra) return [];
  const wipTotal = Number(erpMoney.add(ra.gross_work_value ?? 0, ra.escalation_amount ?? 0, 2));
  const vat = num(ra.vat_amount);
  const netPayable = num(ra.net_payable_amount);
  const retention = num(ra.retention_amount);
  const advRec = num(ra.advance_recovery_amount);
  const matRec = num(ra.material_recovery_amount);
  const ait = num(ra.ait_amount);

  return [
    {
      account: 'WIP (Work in Progress)',
      debit: wipTotal,
      description: 'Gross + escalation',
    },
    vat
      ? {
          account: 'VAT Input',
          debit: vat,
        }
      : null,
    {
      account: 'Accounts Payable',
      credit: netPayable,
      description: 'Net payable',
    },
    retention
      ? {
          account: 'Retention Payable',
          credit: retention,
        }
      : null,
    advRec
      ? {
          account: 'Advance Recovery',
          credit: advRec,
        }
      : null,
    matRec
      ? {
          account: 'Material Recovery',
          credit: matRec,
        }
      : null,
    ait
      ? {
          account: 'AIT Payable',
          credit: ait,
        }
      : null,
  ].filter(Boolean);
}

export function buildRaPaymentGlLines(amount) {
  const val = num(amount);
  if (!val) return [];
  return [
    { account: 'Accounts Payable', debit: val },
    { account: 'Bank / Cash', credit: val },
  ];
}

export function buildRevRecGlLines(run) {
  if (!run) return [];
  const lines = [];
  const periodCost = num(run.period_cost);
  if (periodCost) {
    lines.push({
      account: 'COGS',
      debit: periodCost,
      description: 'Cost relieved',
    });
    lines.push({
      account: 'WIP',
      credit: periodCost,
    });
  }

  const dUnbilled = num(run.d_unbilled ?? run.unbilled_amount);
  const dDeferred = num(run.d_deferred ?? run.deferred_amount);
  const adj = num(run.revenue_adjustment);

  if (dUnbilled) {
    lines.push({ account: 'Unbilled Receivable', debit: dUnbilled });
    lines.push({ account: 'Revenue', credit: dUnbilled });
  } else if (dDeferred) {
    lines.push({ account: 'Revenue', debit: dDeferred });
    lines.push({ account: 'Deferred Revenue', credit: dDeferred });
  } else if (adj) {
    lines.push(
      adj > 0
        ? { account: 'Unbilled Receivable', debit: adj }
        : { account: 'Revenue', debit: Math.abs(adj) }
    );
    lines.push(
      adj > 0
        ? { account: 'Revenue', credit: adj }
        : { account: 'Deferred Revenue', credit: Math.abs(adj) }
    );
  }
  return lines;
}

export function buildWipReliefGlLines(relief) {
  if (!relief) return [];
  const total = num(relief.total_amount_base);
  if (!total) return [];
  return [
    {
      account: 'COGS',
      debit: total,
      description: 'Cost of goods sold',
    },
    {
      account: 'WIP (Work in Progress)',
      credit: total,
    },
  ];
}

/**
 * Normalizes construction journal / voucher references into `AccountingTraceCard`
 * voucher entries when a document has been posted/certified.
 */
export function buildConstructionTraceVouchers(doc) {
  if (!doc) return [];
  const items = [];
  const journalId =
    doc.journal_entry?.id ||
    doc.journal_entry_id ||
    (typeof doc.journal_entry === 'string' || typeof doc.journal_entry === 'number'
      ? doc.journal_entry
      : null);

  if (journalId || doc.journal_doc_no) {
    items.push({
      key: 'journal',
      label: 'Journal Voucher',
      voucher:
        typeof doc.journal_entry === 'object' && doc.journal_entry
          ? doc.journal_entry
          : {
              id: journalId || undefined,
              doc_no: doc.journal_doc_no || doc.ap_payable_ref || undefined,
              status: doc.journal_status || doc.status,
            },
    });
  }

  const reversalId =
    doc.reversal_journal_entry?.id ||
    doc.reversal_journal_entry_id ||
    (typeof doc.reversal_journal_entry === 'string' ||
    typeof doc.reversal_journal_entry === 'number'
      ? doc.reversal_journal_entry
      : null);

  if (reversalId || doc.reversal_journal_doc_no) {
    items.push({
      key: 'reversal-journal',
      label: 'Reversal Voucher',
      voucher:
        typeof doc.reversal_journal_entry === 'object' && doc.reversal_journal_entry
          ? doc.reversal_journal_entry
          : {
              id: reversalId || undefined,
              doc_no: doc.reversal_journal_doc_no || undefined,
              status: 'reversed',
            },
    });
  }

  const receiptId =
    doc.client_receipt?.id ||
    (typeof doc.client_receipt === 'string' || typeof doc.client_receipt === 'number'
      ? doc.client_receipt
      : null);
  if (receiptId || doc.receipt_no) {
    items.push({
      key: 'client-receipt',
      label: 'Client Receipt',
      voucher: {
        id: receiptId || undefined,
        doc_no: doc.receipt_no || `Receipt #${receiptId}`,
        status: doc.receipt_status || 'posted',
      },
      href: receiptId
        ? `/accounting/receipt-management/${receiptId}${doc.company ? `?company_id=${doc.company}` : ''}`
        : undefined,
    });
  }

  const paymentId =
    doc.payment?.id ||
    (typeof doc.payment === 'string' || typeof doc.payment === 'number'
      ? doc.payment
      : null);
  if (paymentId || doc.payment_no || doc.payment_ref) {
    items.push({
      key: 'ra-payment',
      label: 'Subcontractor Payment',
      voucher: {
        id: paymentId || undefined,
        doc_no: doc.payment_no || doc.payment_ref || `Payment #${paymentId}`,
        status: doc.payment_status || 'paid',
      },
      href: paymentId
        ? `/accounting/payment-management/${paymentId}${doc.company ? `?company_id=${doc.company}` : ''}`
        : undefined,
    });
  }

  return items;
}
