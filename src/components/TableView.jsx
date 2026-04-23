"use client";

import { memo } from "react";
import { Button, Spinner } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton
// ─────────────────────────────────────────────────────────────────────────────
const ActionButton = memo(({ action, record }) => {
    const {
        label,
        icon,
        variant  = "light",
        visible,
        visibleWhen,        // ← NEW: per-row guard (record) => boolean
        onClick,
        disabled = false,
    } = action;

    // 1. Global permission gate — if false, never render for any row
    const globalVisible = typeof visible === "function" ? visible(record) : visible !== false;
    if (!globalVisible) return null;

    // 2. Per-row condition — if provided and returns false, hide for this row
    if (typeof visibleWhen === "function" && !visibleWhen(record)) return null;

    return (
        <Button
            variant={variant}
            size="sm"
            title={label}
            onClick={() => onClick?.(record)}
            disabled={typeof disabled === "function" ? disabled(record) : disabled}
            className="d-inline-flex align-items-center justify-content-center"
            style={{ width: "32px", height: "32px", padding: 0 }}
        >
            {icon && <IconifyIcon icon={icon} className="fs-18" />}
        </Button>
    );
});
ActionButton.displayName = "ActionButton";

// ─────────────────────────────────────────────────────────────────────────────
// TableView
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Pure, stateless, reusable table.
 * No filtering or pagination — own those in the parent.
 *
 * ─── Props ────────────────────────────────────────────────────────────────────
 * @prop {object[]}  data           Row objects to display.
 * @prop {Column[]}  columns        Column definitions (see shape below).
 * @prop {Action[]}  [actions]      Action button definitions (see shape below).
 * @prop {boolean}   [loading]      Show a loading spinner.
 * @prop {string}    [emptyText]    Message shown when data is empty.
 * @prop {boolean}   [striped]      Enable striped rows.
 * @prop {boolean}   [bordered]     Enable bordered table.
 *
 * ─── Column shape ─────────────────────────────────────────────────────────────
 * {
 *   key:       string,
 *   label:     string,
 *   width:     number | string,
 *   align:     "start" | "center" | "end",
 *   render:    (value, record) => ReactNode,   // optional
 * }
 *
 * ─── Action shape ─────────────────────────────────────────────────────────────
 * {
 *   key:         string,
 *   label:       string,                          // tooltip text
 *   icon:        string,                          // Iconify icon string
 *   variant:     string,                          // Bootstrap button variant
 *   visible:     boolean | (record) => boolean,   // global permission gate
 *   visibleWhen: (record) => boolean,             // per-row condition (optional)
 *   disabled:    boolean | (record) => boolean,   // optional
 *   onClick:     (record) => void,
 * }
 *
 * Visibility resolution per row:
 *   visible=false              → button never rendered (filtered out before reaching TableView)
 *   visible=true, no visibleWhen → always shown
 *   visible=true, visibleWhen  → shown only when visibleWhen(record) === true
 */
const TableView = ({
    data      = [],
    columns   = [],
    actions   = [],
    loading   = false,
    emptyText = "No records found.",
    emptyAction = null,
    striped   = false,
    bordered  = false,
    onRowClick = null,
    srStartsFrom = 0,
    rowClassName = null,   // (record) => string  e.g. (r) => r.status === "inactive" ? "table-danger" : ""
                            /**
                             * table-success, table-danger, table-warning
                             */
}) => {
    const hasActions = actions.length > 0;
    const colSpan    = columns.length + (hasActions ? 1 : 0) + 1; // +1 for # column

    const thStyle = {
        whiteSpace:      "nowrap",
        fontWeight:      600,
        fontSize:        "0.78rem",
        letterSpacing:   "0.05em",
        color:           "#8a929d",
        backgroundColor: "var(--bs-light-bg-subtle)",
        paddingTop:      "0.75rem",
        paddingBottom:   "0.75rem",
    };

    const renderBody = () => {
        if (loading) {
            return (
                <tr>
                    <td colSpan={colSpan} className="text-center py-5 border-0">
                        <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                        <span className="text-muted">Loading records…</span>
                    </td>
                </tr>
            );
        }

        if (!data.length) {
            return (
                <tr>
                    <td colSpan={colSpan} className="text-center py-5 border-0">
                        <IconifyIcon
                            icon="solar:inbox-broken"
                            className="text-muted d-block mx-auto mb-1"
                            style={{ fontSize: 38 }}
                        />
                        <span className="text-muted d-block">{emptyText}</span>
                        {emptyAction?.onClick && (
                            <Button
                                variant={emptyAction.variant || "primary"}
                                size="sm"
                                className="mt-3"
                                onClick={emptyAction.onClick}
                            >
                                {emptyAction.icon && <IconifyIcon icon={emptyAction.icon} className="me-1" />}
                                {emptyAction.label || "Create"}
                            </Button>
                        )}
                    </td>
                </tr>
            );
        }

        return data.map((record, idx) => (
            <tr
                key={record.id ?? idx}
                className={typeof rowClassName === "function" ? rowClassName(record) : ""}
                style={{ verticalAlign: "middle", cursor: onRowClick ? "pointer" : "default" }}
                onClick={(e) => onRowClick?.(record, e)}
            >
                <td className="text-muted" style={{ width: 40 }}>{idx + srStartsFrom + 1}</td>

                {columns.map((col) => {
                    const value = col.key != null ? record[col.key] : undefined;
                    return (
                        <td
                            key={col.id ?? col.key}
                            style={{
                                width:         col.width,
                                textAlign:     col.align ?? "start",
                                whiteSpace:    "nowrap",
                                verticalAlign: "middle",
                            }}
                        >
                            {typeof col.render === "function"
                                ? col.render(value, record)
                                : <span className="text-dark">{value ?? "—"}</span>}
                        </td>
                    );
                })}

                {hasActions && (
                    <td style={{ whiteSpace: "nowrap", width: 1 }} onClick={e => e.stopPropagation?.()}>
                        <div className="d-flex gap-1 align-items-center">
                            {actions.map((action) => (
                                <ActionButton key={action.key} action={action} record={record} />
                            ))}
                        </div>
                    </td>
                )}
            </tr>
        ));
    };

    return (
        <div className="table-responsive">
            <table
                className={[
                    "table align-middle text-nowrap table-hover mb-0",
                    striped  ? "table-striped"  : "",
                    bordered ? "table-bordered" : "",
                ].filter(Boolean).join(" ")}
            >
                <thead className="bg-light-subtle">
                    <tr>
                        <th style={{ ...thStyle, width: 40 }}>#</th>
                        {columns.map((col, ind) => (
                            <th
                                key={ind}
                                style={{
                                    ...thStyle,
                                    width:     col.width,
                                    textAlign: col.align ?? "start",
                                }}
                            >
                                {col.label}
                            </th>
                        ))}
                        {hasActions && (
                            <th style={{ ...thStyle }}>Actions</th>
                        )}
                    </tr>
                </thead>
                <tbody>{renderBody()}</tbody>
            </table>
        </div>
    );
};

export default memo(TableView);