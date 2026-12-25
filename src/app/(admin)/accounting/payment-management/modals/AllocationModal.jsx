'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Form, Spinner, Badge, Table } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton as Button,
  AppModal,
  IconifyIcon,
  UniversalSearchableDropdown,
  addMoney,
  readEventValue,
  showToast,
  sumMoney,
} from '@/core';
import { paymentApi } from '../utils/paymentApi';
import { toArray, fmt, PAYABLE_STATUS_COLORS } from '../utils/helper';

/**
 * Open vendor-bill picker for a supplier payment.
 * Returns via onApply: { supplierId, supplierName, allocations: [{ vendor_bill, allocated_amount, bill_no, ait_withheld_on_bill }] }
 */
const EMPTY_ALLOCATIONS = [];

const AllocationModal = ({
  show,
  companyId,
  supplierId: lockedSupplier,
  supplierName: lockedSupplierName,
  initialAllocations = EMPTY_ALLOCATIONS,
  onHide,
  onApply,
}) => {
  const [supplierId, setSupplierId] = useState(lockedSupplier || '');
  const [amounts, setAmounts] = useState({});
  const lastErrAtRef = useRef(0);

  const {
    data: payables = [],
    isLoading: loading,
    isFetching: refreshing,
    error: queryError,
    errorUpdatedAt: queryErrorAt,
  } = useQuery({
    queryKey: ['payment-open-payables', companyId, lockedSupplier || 'all'],
    queryFn: async () => {
      const res = await paymentApi.payables.open({
        company: companyId,
        supplier: lockedSupplier,
      });
      return toArray(res?.results ?? res);
    },
    enabled: Boolean(show && companyId),
    retry: false,
  });

  useEffect(() => {
    if (!queryError || !queryErrorAt || lastErrAtRef.current === queryErrorAt) return;
    lastErrAtRef.current = queryErrorAt;
    showToast(queryError.message || 'Failed to load open vendor bills.', 'danger');
  }, [queryError, queryErrorAt]);

  useEffect(() => {
    if (!show || !companyId) return;
    setSupplierId(lockedSupplier || '');
    const seed = {};
    initialAllocations.forEach((a) => {
      seed[a.vendor_bill] = String(a.allocated_amount);
    });
    setAmounts(seed);
  }, [show, companyId, lockedSupplier, initialAllocations]);

  const suppliers = useMemo(() => {
    const map = new Map();
    payables.forEach((p) => {
      if (p.supplier && !map.has(p.supplier)) {
        map.set(p.supplier, p.supplier_name || p.supplier);
      }
    });
    return Array.from(map, ([id, name]) => ({ value: String(id), label: name, id, name }));
  }, [payables]);

  const supplierPayables = useMemo(
    () =>
      lockedSupplier
        ? payables
        : payables.filter((p) => String(p.supplier) === String(supplierId)),
    [payables, supplierId, lockedSupplier]
  );

  const total = useMemo(
    () =>
      sumMoney(supplierPayables, 3, (p) => amounts[p.vendor_bill_id || p.id] || 0),
    [supplierPayables, amounts]
  );

  const setAmount = (id, value) => setAmounts((prev) => ({ ...prev, [id]: value }));

  const availableOf = (p) => parseFloat(p.available ?? p.remaining) || 0;

  const fillRemaining = (p) => setAmount(p.vendor_bill_id || p.id, String(availableOf(p)));

  const apply = (e) => {
    e?.preventDefault?.();
    const allocations = supplierPayables
      .map((p) => {
        const id = p.vendor_bill_id || p.id;
        return {
          vendor_bill: id,
          allocated_amount: parseFloat(amounts[id]) || 0,
          remaining: availableOf(p),
          bill_no: p.bill_no,
          ait_withheld_on_bill: parseFloat(p.ait_withheld_on_bill) || 0,
        };
      })
      .filter((a) => a.allocated_amount > 0);
    if (!supplierId) {
      showToast('Select a supplier.', 'danger');
      return;
    }
    if (allocations.length === 0) {
      showToast('Allocate an amount to at least one vendor bill.', 'danger');
      return;
    }
    const over = allocations.find((a) => a.allocated_amount > a.remaining + 1e-9);
    if (over) {
      showToast(
        `The allocation to ${over.bill_no} exceeds what is still available on the bill (after other payments awaiting posting).`,
        'danger'
      );
      return;
    }
    const supplierName = lockedSupplier
      ? lockedSupplierName
      : suppliers.find((s) => String(s.id) === String(supplierId))?.name;
    onApply({
      supplierId,
      supplierName,
      allocations: allocations.map(({ remaining, ...rest }) => rest),
    });
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Select vendor bills to pay"
      size="xl"
      onSubmit={apply}
      submitLabel="Apply"
      submitIcon="solar:check-circle-broken"
      submitDisabled={loading || refreshing || !(supplierId || lockedSupplier)}
      extraFooterContent={
        <span className="fw-semibold font-monospace">Total allocated: {fmt(total)}</span>
      }
    >
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : payables.length === 0 ? (
        <p className="text-muted mb-0">
          No posted vendor bills with an open amount. Goods are paid once the supplier&apos;s bill
          is posted.
        </p>
      ) : (
        <>
          {lockedSupplier ? (
            <div className="mb-3 small">
              <span className="text-muted">Supplier:</span>{' '}
              <strong>{lockedSupplierName || lockedSupplier}</strong>
            </div>
          ) : (
            <Form.Group className="mb-3" style={{ maxWidth: 420 }}>
              <Form.Label className="small text-muted mb-1">Supplier</Form.Label>
              <UniversalSearchableDropdown
                options={suppliers}
                value={supplierId ? String(supplierId) : ''}
                onChange={(e) => setSupplierId(readEventValue(e))}
                placeholder="Select a supplier…"
                showIcon={false}
              />
            </Form.Group>
          )}

          {(supplierId || lockedSupplier) && (
            <div className="table-responsive">
              <Table className="align-middle table-hover">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Vendor Bill</th>
                    <th>Source trace</th>
                    <th className="text-end">Bill total</th>
                    <th
                      className="text-end"
                      title="Payments and supplier credits (debit notes) already applied"
                    >
                      Paid / credited
                    </th>
                    <th className="text-end">Remaining</th>
                    <th
                      className="text-end"
                      title="Already in other payments that are not yet posted"
                    >
                      Reserved
                    </th>
                    <th style={{ width: 180 }} className="text-end">
                      Allocate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {supplierPayables.map((p) => {
                    const id = p.vendor_bill_id || p.id;
                    const covered = addMoney(p.settled_amount || 0, p.credited_amount || 0, 3);
                    return (
                      <tr key={id}>
                        <td>
                          <div className="fw-semibold">{p.bill_no}</div>
                          <div className="small text-muted">
                            Invoice {p.supplier_invoice_no || '—'}
                            {p.supplier_invoice_date ? ` · ${p.supplier_invoice_date}` : ''}
                          </div>
                          <Badge bg={PAYABLE_STATUS_COLORS[p.status] || 'secondary'}>
                            {p.status}
                          </Badge>
                          {parseFloat(p.ait_withheld_on_bill) > 0 && (
                            <Badge
                              bg="light"
                              text="dark"
                              className="ms-1"
                              title="AIT was withheld when the bill posted; do not withhold it again on the payment"
                            >
                              AIT {fmt(p.ait_withheld_on_bill)} withheld on bill
                            </Badge>
                          )}
                        </td>
                        <td className="small text-muted">
                          {p.requisition_no && <div>Req: {p.requisition_no}</div>}
                          {p.po_no && <div>PO: {p.po_no}</div>}
                          {p.grn_no && <div>GRN: {p.grn_no}</div>}
                        </td>
                        <td className="text-end font-monospace">{fmt(p.total_amount)}</td>
                        <td className="text-end text-muted font-monospace">{fmt(covered)}</td>
                        <td className="text-end fw-semibold font-monospace">{fmt(p.remaining)}</td>
                        <td className="text-end font-monospace">
                          {parseFloat(p.reserved) > 0 ? (
                            <span
                              className="text-warning"
                              title={`Held by ${(p.reserved_by || []).join(', ')}`}
                            >
                              {fmt(p.reserved)}
                              <div className="small text-muted">
                                {(p.reserved_by || []).join(', ')}
                              </div>
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-end">
                          <div className="d-flex gap-1 justify-content-end">
                            <Form.Control
                              type="number"
                              step="0.001"
                              min="0"
                              size="sm"
                              style={{ maxWidth: 120 }}
                              className="text-end font-monospace"
                              value={amounts[id] ?? ''}
                              onChange={(e) => setAmount(id, e.target.value)}
                              placeholder="0.000"
                            />
                            <Button
                              variant="soft-secondary"
                              size="sm"
                              title="Fill remaining"
                              onClick={() => fillRemaining(p)}
                            >
                              <IconifyIcon icon="solar:download-minimalistic-broken" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          )}
        </>
      )}
    </AppModal>
  );
};

export default AllocationModal;
