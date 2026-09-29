import React, { useState } from 'react';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import EditButton from '@/components/ui/buttons/EditButton';
import DeleteButton from '@/components/ui/buttons/DeleteButton';
import ViewButton from '@/components/ui/buttons/ViewButton';
import { RowActionsDropdown } from '@/components/table/TableView';
import CodeBadge from '@/components/ui/CodeBadge';

/**
 * TreeTableView renders a list of items hierarchically as a tree grid.
 *
 * Props:
 * - `data`: Flat array of items (each item must have `id`, `name`, `has_children`, and `level` properties).
 * - `columns`: Column configuration array.
 *     - `key`: string
 *     - `label`: string
 *     - `width`: string (optional)
 *     - `render`: function (optional) - (value, row) => ReactNode
 * - `actions`: Array of action objects:
 *     - `key`: 'view' | 'edit' | 'delete' | string
 *     - `onClick`: function (row) => void
 *     - `title`: string (optional)
 *     - `visible`: function (row) => boolean (optional)
 *     - `variant`: string (optional, for custom action buttons)
 *     - `icon`: string (optional, for custom action buttons)
 * - `expandedIds`: Set of expanded node IDs.
 * - `loadingIds`: Set of expanding/loading node IDs.
 * - `onToggleExpand`: Callback function (row) => void when clicking the caret button.
 * - `onRowClick`: Callback function (row, event) => void.
 * - `rowLoading`: loading state or function for rows.
 * - `treeKey`: Key of the column that displays the expand toggle button and folder/file icon. Defaults to 'name'.
 * - `asDropdown`: boolean (optional, defaults to true) - Renders actions in a single dropdown button.
 * - `can`: object (optional) - permission object.
 */
const TreeTableView = ({
    data = [],
    columns = [],
    actions = [],
    expandedIds = new Set(),
    loadingIds = new Set(),
    onToggleExpand,
    onRowClick,
    rowLoading = null,
    treeKey = 'name',
    asDropdown = true,
    actionsDropdownIcon = 'solar:menu-dots-bold',
    actionsDropdownVariant = 'light',
    can = null,
}) => {
    const [clickedRowId, setClickedRowId] = useState(null);

    const handleRowClick = async (row, e) => {
        if (clickedRowId !== null) return;
        const result = onRowClick?.(row, e);
        if (result instanceof Promise) {
            setClickedRowId(row.id);
            try {
                await result;
            } finally {
                setClickedRowId(null);
            }
        }
    };

    const isRowLoading = (row) => {
        return (rowLoading === true) || 
            (typeof rowLoading === 'function' ? rowLoading(row) : rowLoading === row.id) ||
            (clickedRowId === row.id);
    };

    return (
        <div
            className="table-responsive"
            style={{
                minHeight: (data && data.length > 0 && data.length <= 3) ? '180px' : undefined,
            }}
        >
            <table className="table align-middle text-nowrap table-hover mb-0">
                <thead>
                    <tr>
                        {columns.map((col) => (
                            <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                                {col.label}
                            </th>
                        ))}
                        {actions.length > 0 && (
                            <th
                                className="sticky-action-header text-end pe-3"
                                style={{
                                    textAlign: 'end',
                                    width: asDropdown ? 72 : '12%',
                                    minWidth: asDropdown ? 72 : undefined,
                                }}
                            >
                                Actions
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, index) => {
                        const hasChildren = !!row.has_children;
                        const isExpanded = expandedIds.has(row.id);
                        const isLoading = loadingIds.has(row.id);
                        const isRowLd = isRowLoading(row);
                        const level = row.level || 0;
                        const indent = level * 30;

                        return (
                            <tr
                                key={row.id}
                                className="account-tree-row"
                                style={{
                                    cursor: isRowLd ? 'wait' : (onRowClick ? 'pointer' : 'default'),
                                    opacity: isRowLd ? 0.7 : 1,
                                    pointerEvents: isRowLd ? 'none' : 'auto',
                                    borderLeft: level > 0 ? '3px solid var(--bs-info-border-subtle, #b6effb)' : '3px solid transparent',
                                }}
                                onClick={onRowClick && !isRowLd ? (e) => handleRowClick(row, e) : undefined}
                            >
                                {columns.map((col) => {
                                    const isTreeCol = col.key === treeKey;
                                    const cellPaddingLeft = isTreeCol ? `${indent + 10}px` : undefined;

                                    const rawVal = col.render ? col.render(row[col.key], row) : row[col.key];
                                    const content = col.isCode
                                        ? ((rawVal != null && typeof rawVal === 'object' && rawVal.$$typeof) ? rawVal : <CodeBadge value={rawVal} />)
                                        : rawVal;

                                    return (
                                        <td
                                            key={col.key}
                                            style={{
                                                paddingLeft: cellPaddingLeft,
                                                paddingTop: '14px',
                                                paddingBottom: '14px',
                                            }}
                                        >
                                            {isTreeCol ? (
                                                <div className="d-flex align-items-center">
                                                    {hasChildren ? (
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="p-0 me-2 text-decoration-none d-inline-flex align-items-center justify-content-center"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onToggleExpand?.(row);
                                                            }}
                                                            style={{ width: '20px', border: 'none', background: 'transparent' }}
                                                            disabled={isLoading || isRowLd}
                                                        >
                                                            <IconifyIcon
                                                                icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                                                className="text-muted fs-16"
                                                                style={{ opacity: (isLoading || isRowLd) ? 0.5 : 1 }}
                                                            />
                                                        </Button>
                                                    ) : (
                                                        <span style={{ width: '20px', display: 'inline-block', marginRight: '8px' }}></span>
                                                    )}

                                                    <div className="d-flex align-items-center">
                                                        {level > 0 && (
                                                            <IconifyIcon
                                                                icon="solar:arrow-right-broken"
                                                                className="text-muted me-1"
                                                                style={{ fontSize: '0.8rem', opacity: 0.6 }}
                                                            />
                                                        )}
                                                        {isLoading || isRowLd ? (
                                                            <div
                                                                className="spinner-border spinner-border-sm text-warning me-2"
                                                                role="status"
                                                                style={{ width: '1.2rem', height: '1.2rem', borderWidth: '1.5px' }}
                                                            />
                                                        ) : (
                                                            <IconifyIcon
                                                                icon={hasChildren ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                                                                className={`me-2 ${hasChildren ? 'text-warning' : 'text-primary'}`}
                                                                style={{ fontSize: level > 0 ? '1.05rem' : '1.2rem' }}
                                                            />
                                                        )}
                                                        <div>{content}</div>
                                                    </div>
                                                </div>
                                            ) : (
                                                content
                                            )}
                                        </td>
                                    );
                                })}

                                {actions.length > 0 && (
                                    <td
                                        className="sticky-action-col text-end pe-3"
                                        style={{
                                            paddingTop: '6px',
                                            paddingBottom: '6px',
                                            whiteSpace: 'nowrap',
                                            width: asDropdown ? 72 : '12%',
                                            minWidth: asDropdown ? 72 : undefined,
                                            textAlign: 'end',
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {asDropdown ? (
                                            <RowActionsDropdown
                                                actions={actions}
                                                record={row}
                                                can={can}
                                                icon={actionsDropdownIcon}
                                                variant={actionsDropdownVariant}
                                                rowIndex={index}
                                                totalRows={data?.length || 1}
                                            />
                                        ) : (
                                            <div className="d-flex gap-1 align-items-center justify-content-end">
                                                {actions.map((act) => {
                                                    const isVisible = act.visible ? act.visible(row) : true;
                                                    if (!isVisible) return null;

                                                    if (act.key === 'view') {
                                                        return (
                                                            <ViewButton
                                                                key="view"
                                                                onClick={() => act.onClick(row)}
                                                                title={act.title || 'View Details'}
                                                            />
                                                        );
                                                    }
                                                    if (act.key === 'edit') {
                                                        return (
                                                            <EditButton
                                                                key="edit"
                                                                onClick={() => act.onClick(row)}
                                                                title={act.title || 'Edit'}
                                                            />
                                                        );
                                                    }
                                                    if (act.key === 'delete') {
                                                        return (
                                                            <DeleteButton
                                                                key="delete"
                                                                onClick={() => act.onClick(row)}
                                                                title={act.title || 'Delete'}
                                                            />
                                                        );
                                                    }

                                                    // Custom buttons
                                                    return (
                                                        <Button
                                                            key={act.key}
                                                            variant={act.variant || 'light'}
                                                            size="sm"
                                                            className="d-inline-flex align-items-center justify-content-center"
                                                            style={{ width: '32px', height: '32px', padding: 0 }}
                                                            onClick={() => act.onClick(row)}
                                                            title={act.title}
                                                            icon={act.icon}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default TreeTableView;
