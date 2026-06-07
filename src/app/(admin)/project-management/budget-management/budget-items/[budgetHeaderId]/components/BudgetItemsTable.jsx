'use client';

import { memo } from 'react';
import { Badge, Button, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatNumber } from '@/utils/numberFormatter';

const formatQty = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

const formatUom = (name, symbol) => {
    if (!name && !symbol) return '—';
    return symbol ? `${name} (${symbol})` : name;
};

const thStyle = {
    whiteSpace:      'nowrap',
    fontWeight:      600,
    fontSize:        '0.78rem',
    letterSpacing:   '0.05em',
    color:           '#8a929d',
    backgroundColor: 'var(--bs-light-bg-subtle)',
    paddingTop:      '0.6rem',
    paddingBottom:   '0.6rem',
};

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton (same pattern as TableView)
// ─────────────────────────────────────────────────────────────────────────────
const ActionButton = memo(({ action, record }) => {
    const { label, icon, variant = 'light', visible, visibleWhen, onClick, disabled = false } = action;
    const globalVisible = typeof visible === 'function' ? visible(record) : visible !== false;
    if (!globalVisible) return null;
    if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null;
    return (
        <Button
            variant={variant}
            size="sm"
            title={label}
            onClick={() => onClick?.(record)}
            disabled={typeof disabled === 'function' ? disabled(record) : disabled}
            className="d-inline-flex align-items-center justify-content-center"
            style={{ width: '32px', height: '32px', padding: 0 }}
        >
            {icon && <IconifyIcon icon={icon} className="fs-18" />}
        </Button>
    );
});
ActionButton.displayName = 'ActionButton';

// ─────────────────────────────────────────────────────────────────────────────
// Shared colgroup — keeps column widths identical across every sub-table
// ─────────────────────────────────────────────────────────────────────────────
const SharedColgroup = ({ hasActions }) => (
    <colgroup>
        <col style={{ width: 44 }} />    {/* # */}
        <col style={{ width: 90 }} />    {/* SKU */}
        <col style={{ width: 150 }} />   {/* Name */}
        <col style={{ width: 120}} />    {/* Sub-category */}
        <col style={{ width: 100 }} />   {/* Quantity */}
        <col style={{ width: 100 }} />   {/* Base UOM */}
        <col style={{ width: 100 }} />   {/* Purchase UOM */}
        <col style={{ width: 100 }} />   {/* Sale UOM */}
        <col style={{ width: 100 }} />   {/* Unit Price */}
        <col style={{ width: 100 }} />   {/* Total */}
        <col style={{ width: 110 }} />   {/* Consumption */}
        {hasActions && <col style={{ width: 110 }} />} {/* Actions */}
    </colgroup>
);

// ─────────────────────────────────────────────────────────────────────────────
// Column header rows — rendered identically in every sub-table's <thead>
// ─────────────────────────────────────────────────────────────────────────────
const TableHead = ({ hasActions, categoryName, categoryCount }) => (
    <thead>
        <tr className="bg-primary bg-opacity-10" style={{padding: 1}}>
            <th colSpan={12}>
                <span className="fw-semibold text-dark me-2" style={{ fontSize: 12 }}>
                    {categoryName}
                </span>
                <Badge bg="info" className="bg-opacity-10 text-primary fw-normal fs-11" style={{ fontSize: 10 }}>
                    {categoryCount} item{categoryCount !== 1 ? 's' : ''}
                </Badge>
            </th>
        </tr>
        <tr>
            <th rowSpan={2} style={{ ...thStyle, textAlign: 'center' }}>#</th>
            <th rowSpan={2} style={thStyle}>SKU</th>
            <th rowSpan={2} style={{ ...thStyle, ...NAME_CELL }}>Name</th>
            <th rowSpan={2} style={{ ...thStyle, ...SUBCAT_CELL }}>Sub-category</th>
            <th rowSpan={2} style={{ ...thStyle, textAlign: 'end' }}>Quantity</th>
            <th colSpan={3} style={{ ...thStyle, textAlign: 'center' }}>Unit</th>
            <th rowSpan={2} style={{ ...thStyle, textAlign: 'end' }}>Unit Price</th>
            <th rowSpan={2} style={{ ...thStyle, textAlign: 'end' }}>Total</th>
            <th rowSpan={2} style={{ ...thStyle, textAlign: 'end' }}>Consumption</th>
            {hasActions && <th rowSpan={2} style={{ ...thStyle, textAlign: 'center' }}>Actions</th>}
        </tr>
        <tr>
            <th style={thStyle}>Base</th>
            <th style={thStyle}>Purchase</th>
            <th style={thStyle}>Sale</th>
        </tr>
    </thead>
);

// Shared table class + style applied to every sub-table and the total table
const TABLE_CLASS = 'table table-bordered align-middle mb-0';
const TABLE_STYLE = { minWidth: 900 };

const NOWRAP_CELL = { whiteSpace: 'nowrap' };
const NAME_CELL   = { minWidth: 120, maxWidth: 160, whiteSpace: 'normal', wordBreak: 'break-word' };
const SUBCAT_CELL = { minWidth: 120, maxWidth: 130, whiteSpace: 'normal', wordBreak: 'break-word' };

// ─────────────────────────────────────────────────────────────────────────────
// BudgetItemsTable
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Custom table for budget items.
 * Each category is rendered as its own block:
 *   [Category name header]  ← above the column headers
 *   [Column headers]
 *   [Item rows]
 * Followed by a Total row table at the bottom.
 *
 * @prop {Array}   categories        [{name, data, total_cost, total_quantity}]
 * @prop {number}  typeTotalCost     Item-type level total cost (from API)
 * @prop {number}  typeTotalQuantity Item-type level total quantity (from API)
 * @prop {Array}   [actions]         Action button definitions
 * @prop {boolean} [loading]
 * @prop {string}  [emptyText]
 */
const BudgetItemsTable = ({
    categories       = [],
    typeTotalCost,
    typeTotalQuantity,
    actions          = [],
    loading          = false,
    emptyText        = 'No records found.',
}) => {
    const hasActions = actions.length > 0;
    const totalItems = categories.reduce((a, c) => a + (c.data?.length ?? 0), 0);

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                <span className="text-muted">Loading records…</span>
            </div>
        );
    }

    if (totalItems === 0) {
        return (
            <div className="text-center py-5">
                <IconifyIcon
                    icon="solar:inbox-broken"
                    className="text-muted d-block mx-auto mb-1"
                    style={{ fontSize: 38 }}
                />
                <span className="text-muted">{emptyText}</span>
            </div>
        );
    }

    let rowIndex = 0;

    return (
        <div className="table-responsive p-2">
            <style>{`
                .name-hover-underline {
                    cursor: pointer;
                }
                .name-hover-underline:hover {
                    text-decoration: underline;
                }
            `}</style>
            <table className={TABLE_CLASS} style={TABLE_STYLE}>
                {/* <SharedColgroup hasActions={hasActions} /> */}
                {categories.map(category => {
                    const catItems = category.data ?? [];
                    return (
                        <>
                            <TableHead
                                key={category.name}
                                hasActions={hasActions}
                                categoryName={category.name}
                                categoryCount={catItems.length}
                            />
                            <tbody>
                                {catItems.map(item => {
                                    rowIndex += 1;
                                    const bi = item.boq_item ?? {};
                                    return (
                                        <tr key={item.id ?? rowIndex} style={{ verticalAlign: 'middle' }}>
                                            <td className="text-muted text-center">{rowIndex}</td>
                                            <td>
                                                {bi.sku
                                                    ? <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">{bi.sku}</Badge>
                                                    : '—'}
                                            </td>
                                            <td style={NAME_CELL}>
                                                <span className="name-hover-underline">
                                                    {bi.name ?? '—'}
                                                </span>
                                            </td>
                                            <td style={SUBCAT_CELL}>{bi.sub_category_name ?? '—'}</td>
                                            <td className="text-end" style={NOWRAP_CELL}>{formatQty(item.planned_quantity)}</td>
                                            <td style={NOWRAP_CELL}>{formatUom(bi.base_uom_name,     bi.base_uom_symbol)}</td>
                                            <td style={NOWRAP_CELL}>{formatUom(bi.purchase_uom_name, bi.purchase_uom_symbol)}</td>
                                            <td style={NOWRAP_CELL}>{formatUom(bi.sale_uom_name,     bi.sale_uom_symbol)}</td>
                                            <td className="text-end" style={NOWRAP_CELL}>{formatCost(item.planned_rate)}</td>
                                            <td className="text-end" style={NOWRAP_CELL}>{formatCost(item.planned_cost)}</td>
                                            <td className="text-end" style={NOWRAP_CELL}>{formatQty(item.consumption)}</td>
                                            {hasActions && (
                                                <td
                                                    className="text-center"
                                                    onClick={e => e.stopPropagation?.()}
                                                >
                                                    <div className="d-flex gap-1 align-items-center justify-content-center">
                                                        {actions.map(action => (
                                                            <ActionButton key={action.key} action={action} record={item} />
                                                        ))}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                                
                            </tbody>
                        </>
                        
                    );
                })}
                <tbody>
                    <tr className="fw-semibold" style={{ backgroundColor: 'var(--bs-light-bg-subtle)' }}>
                        {/* #, SKU, Name, Sub-category → "Total" label */}
                        <td
                            colSpan={4}
                            className="text-end pe-3 text-muted"
                            style={{ fontSize: '0.82rem', letterSpacing: '0.04em' }}
                        >
                            Total Quantity
                        </td>
                        {/* Quantity total */}
                        <td className="text-end text-dark">{formatQty(typeTotalQuantity)}</td>
                        {/* Base, Purchase, Sale — empty,  Unit Price — empty*/}
                        <td 
                            colSpan={4}
                            className="text-end pe-3 text-muted"
                            style={{ fontSize: '0.82rem', letterSpacing: '0.04em' }}
                        >
                            Total Cost
                        </td>
                        {/* Total cost */}
                        <td className="text-end text-primary">{formatCost(typeTotalCost)}</td>
                        {/* Consumption — empty, Actions — empty */}
                        <td colSpan={hasActions ? 2 : 1}/>
                        
                    </tr>
                </tbody>
            </table>
        </div>
    );
};

export default memo(BudgetItemsTable);
