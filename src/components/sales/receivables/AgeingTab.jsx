'use client';

import { useEffect, useState } from 'react';
import { Alert, Table } from 'react-bootstrap';
import { showToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { receivablesO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { money } from '@/components/sales/salesHelpers';

/**
 * Open invoices, debit notes and IPCs per customer by days overdue (base currency). Credits are
 * receipt money and credit notes not yet set against anything; Net = open - credits.
 */
const AgeingTab = ({ company, asOf, onCustomer }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!company) return;
    let cancelled = false;
    setLoading(true);
    receivablesO2cApi
      .getAgeing({ company, as_of: asOf || undefined })
      .then((r) => {
        if (!cancelled) setData(r?.data || null);
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null);
          showToast(err.message || 'Failed to load the ageing', 'danger');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [company, asOf]);

  if (loading && !data) {
    return (
      <LoadingComponent subName="Receivables" title="Ageing" message="Loading..." />
    );
  }
  if (!data) return null;
  if (!data.customers.length) {
    return (
      <Alert variant="success" className="fs-13 mb-0">
        No customer owes anything on {data.as_of}.
      </Alert>
    );
  }

  const { buckets, customers, totals } = data;
  return (
    <div className="table-responsive">
      <Table bordered hover size="sm" className="fs-13 align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Customer</th>
            {buckets.map((b) => (
              <th key={b.key} className="text-end text-nowrap">
                {b.label}
              </th>
            ))}
            <th className="text-end">Total Open</th>
            <th className="text-end">Credits</th>
            <th className="text-end">Net</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((row) => (
            <tr key={row.customer_id}>
              <td>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    onCustomer(row.customer_id);
                  }}
                >
                  {row.customer_name}
                </a>
                {row.oldest_overdue_days > 0 && (
                  <div className="text-danger fs-11">
                    oldest {row.oldest_overdue_days} days overdue
                  </div>
                )}
              </td>
              {buckets.map((b) => (
                <td
                  key={b.key}
                  className={`text-end font-monospace ${b.key !== 'current' && Number(row.buckets[b.key]) ? 'text-danger' : ''}`}
                >
                  {Number(row.buckets[b.key]) ? money(row.buckets[b.key]) : '—'}
                </td>
              ))}
              <td className="text-end font-monospace fw-semibold">
                {money(row.total_open)}
              </td>
              <td className="text-end font-monospace">
                {Number(row.credits) ? money(row.credits) : '—'}
              </td>
              <td className="text-end font-monospace fw-semibold">
                {money(row.net)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="table-light fw-semibold">
          <tr>
            <td>Total ({customers.length})</td>
            {buckets.map((b) => (
              <td key={b.key} className="text-end font-monospace">
                {money(totals.buckets[b.key])}
              </td>
            ))}
            <td className="text-end font-monospace">
              {money(totals.total_open)}
            </td>
            <td className="text-end font-monospace">
              {money(totals.credits)}
            </td>
            <td className="text-end font-monospace">{money(totals.net)}</td>
          </tr>
        </tfoot>
      </Table>
    </div>
  );
};

export default AgeingTab;
