'use client';

import { Fragment, useState } from 'react';
import { Table } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import {
  ABSORPTION_KINDS,
  absorptionTone,
  labelOf,
  money,
  trueUpTotals,
} from './productionHelpers';

/** Plant cost center × kind: actual spend vs absorbed, the gap, and (expandable) the accounts behind actual. */
const TrueUpLinesTable = ({ lines = [] }) => {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (key) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  const totals = trueUpTotals(lines);
  if (!lines.length) {
    return (
      <div className="text-muted fs-13 py-2">
        No plant spend or absorption in this period.
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
        <thead className="table-light">
          <tr>
            <th>Cost Center</th>
            <th>Kind</th>
            <th className="text-end">Actual Spend</th>
            <th className="text-end">Absorbed</th>
            <th className="text-end">Gap</th>
            <th className="text-end" title="Vouchers still awaiting posting">
              Awaiting Posting
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => {
            const key = `${l.cost_center}-${l.kind}`;
            const tone = absorptionTone(l.variance);
            return (
              <Fragment key={key}>
                <tr
                  className={l.spend_detail?.length ? 'cursor-pointer' : ''}
                  onClick={() => l.spend_detail?.length && toggle(key)}
                >
                  <td>
                    {l.spend_detail?.length > 0 && (
                      <IconifyIcon
                        icon={
                          open.has(key)
                            ? 'solar:alt-arrow-down-linear'
                            : 'solar:alt-arrow-right-linear'
                        }
                        className="me-1"
                      />
                    )}
                    {l.cost_center_name}
                  </td>
                  <td>{l.kind_display || labelOf(ABSORPTION_KINDS, l.kind)}</td>
                  <td className="text-end font-monospace">
                    {money(l.actual_amount)}
                  </td>
                  <td className="text-end font-monospace">
                    {money(l.absorbed_amount)}
                  </td>
                  <td
                    className={`text-end font-monospace ${tone.className}`}
                    title={tone.label}
                  >
                    {money(l.variance)}
                  </td>
                  <td className="text-end font-monospace text-muted">
                    {Number(l.pending_amount) ? money(l.pending_amount) : '—'}
                  </td>
                </tr>
                {open.has(key) &&
                  l.spend_detail.map((d) => (
                    <tr key={`${key}-${d.account}`} className="bg-light-subtle fs-12">
                      <td colSpan={2} className="ps-4 text-muted">
                        {d.code} — {d.name}
                      </td>
                      <td className="text-end font-monospace">
                        {money(d.amount)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  ))}
              </Fragment>
            );
          })}
        </tbody>
        <tfoot className="table-light fw-semibold">
          <tr>
            <td colSpan={2}>Total</td>
            <td className="text-end font-monospace">{money(totals.actual)}</td>
            <td className="text-end font-monospace">{money(totals.absorbed)}</td>
            <td
              className={`text-end font-monospace ${absorptionTone(totals.variance).className}`}
            >
              {money(totals.variance)}
            </td>
            <td />
          </tr>
        </tfoot>
      </Table>
    </div>
  );
};

export default TrueUpLinesTable;
