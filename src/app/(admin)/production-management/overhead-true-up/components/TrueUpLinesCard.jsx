'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  CrudTreeTable,
  DocumentTotalsCard,
  formatAmount,
  sumMoney,
} from '@/core';
import {
  ABSORPTION_KINDS,
  absorptionTone,
  labelOf,
} from '@/components/production/productionHelpers';
import { useTrueUpLinesTableConfig } from '../hooks/useTrueUpLinesTableConfig';

/**
 * Plant cost center × kind true-up breakdown: actual spend vs absorbed, the gap,
 * expandable spend GL accounts (`CrudTreeTable`), and fixed-point totals (`DocumentTotalsCard`).
 */
const TrueUpLinesCard = ({
  lines = [],
  title = '',
  note = '',
  className = '',
}) => {
  const safeLines = useMemo(() => (Array.isArray(lines) ? lines : []), [lines]);
  const [expanded, setExpanded] = useState(() => new Set());

  const expandableKeys = useMemo(
    () =>
      new Set(
        safeLines
          .filter((l) => Array.isArray(l.spend_detail) && l.spend_detail.length > 0)
          .map((l) => `${l.cost_center}-${l.kind}`)
      ),
    [safeLines]
  );

  const toggle = useCallback(
    (row) =>
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(row.id)) next.delete(row.id);
        else next.add(row.id);
        return next;
      }),
    []
  );

  const treeRows = useMemo(() => {
    const result = [];
    safeLines.forEach((l) => {
      const key = `${l.cost_center}-${l.kind}`;
      const details = Array.isArray(l.spend_detail) ? l.spend_detail : [];
      result.push({
        id: key,
        level: 0,
        has_children: details.length > 0,
        isDetail: false,
        name: l.cost_center_name,
        kindLabel: l.kind_display || labelOf(ABSORPTION_KINDS, l.kind),
        actual_amount: l.actual_amount,
        absorbed_amount: l.absorbed_amount,
        variance: l.variance,
        pending_amount: l.pending_amount,
      });

      if (expanded.has(key) && details.length > 0) {
        details.forEach((d) => {
          result.push({
            id: `${key}-${d.account}`,
            level: 1,
            has_children: false,
            isDetail: true,
            name: `${d.code} — ${d.name}`,
            kindLabel: '',
            actual_amount: d.amount,
            absorbed_amount: null,
            variance: null,
            pending_amount: null,
          });
        });
      }
    });
    return result;
  }, [safeLines, expanded]);

  const totals = useMemo(() => {
    const actual = sumMoney(safeLines.map((l) => l.actual_amount));
    const absorbed = sumMoney(safeLines.map((l) => l.absorbed_amount));
    const variance = sumMoney(safeLines.map((l) => l.variance));
    const pending = sumMoney(safeLines.map((l) => l.pending_amount));
    return { actual, absorbed, variance, pending };
  }, [safeLines]);

  const { columns } = useTrueUpLinesTableConfig();

  const varianceTone = absorptionTone(totals.variance);

  return (
    <div className={className}>
      <CrudTreeTable
        title={title || `Plant Cost Centers (${safeLines.length})`}
        titleIcon="solar:scale-broken"
        data={treeRows}
        columns={columns}
        expandedIds={expanded}
        onToggleExpand={toggle}
        onExpandAll={
          expandableKeys.size > 0
            ? () => setExpanded(new Set(expandableKeys))
            : undefined
        }
        onCollapseAll={
          expandableKeys.size > 0 ? () => setExpanded(new Set()) : undefined
        }
        treeKey="name"
        isNavigation={false}
        hideSubHeader={true}
        emptyText="No plant spend or absorption in this period."
      />

      {safeLines.length > 0 && (
        <div className="mt-3">
          <DocumentTotalsCard
            compact
            totals={{ grandTotal: totals.variance }}
            rows={[
              {
                key: 'actual',
                label: 'Actual Spend',
                value: totals.actual,
              },
              {
                key: 'absorbed',
                label: 'Absorbed',
                value: totals.absorbed,
              },
              ...(Number(totals.pending) !== 0
                ? [
                    {
                      key: 'pending',
                      label: 'Awaiting Posting',
                      value: totals.pending,
                      tone: 'warning',
                    },
                  ]
                : []),
            ]}
            totalLabel={`Net Gap (${varianceTone.label})`}
          />
        </div>
      )}

      {note && <div className="text-muted fs-12 mt-2">{note}</div>}
    </div>
  );
};

export default TrueUpLinesCard;
