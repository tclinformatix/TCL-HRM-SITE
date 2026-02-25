// "use client";

// import { memo } from "react";
// import { Button, Spinner } from "react-bootstrap";
// import IconifyIcon from "@/components/wrappers/IconifyIcon";

// // ─────────────────────────────────────────────────────────────────────────────
// // ActionButton
// // ─────────────────────────────────────────────────────────────────────────────
// const ActionButton = memo(({ action, record }) => {
//     const { label, icon, variant = "light", visible, onClick, disabled = false } = action;

//     const isVisible = typeof visible === "function" ? visible(record) : visible !== false;
//     if (!isVisible) return null;

//     return (
//         <Button
//             variant={variant} // Ensure you pass "soft-primary", "soft-info", etc., from the parent
//             size="sm"
//             title={label}
//             onClick={() => onClick?.(record)}
//             disabled={typeof disabled === "function" ? disabled(record) : disabled}
//             className="d-inline-flex align-items-center justify-content-center"
//             style={{ width: '32px', height: '32px', padding: 0 }} // Square "soft" buttons
//         >
//             {icon && <IconifyIcon icon={icon} className="fs-18" />}
//         </Button>
//     );
// });
// ActionButton.displayName = "ActionButton";

// // ─────────────────────────────────────────────────────────────────────────────
// // EngineViewTable
// // ─────────────────────────────────────────────────────────────────────────────
// /**
//  * Pure, stateless, reusable table.
//  * No filtering or pagination — own those in the parent.
//  *
//  * ─── Props ────────────────────────────────────────────────────────────────────
//  * @prop {object[]}  data           Row objects to display.
//  * @prop {Column[]}  columns        Column definitions (see shape below).
//  * @prop {Action[]}  [actions]      Action button definitions (see shape below).
//  * @prop {boolean}   [loading]      Show a loading spinner.
//  * @prop {string}    [rowKey]       Field used as React key. Default: "id".
//  * @prop {string}    [emptyText]    Message shown when data is empty.
//  * @prop {boolean}   [striped]      Enable striped rows.
//  * @prop {boolean}   [bordered]     Enable bordered table.
//  *
//  * ─── Column shape ─────────────────────────────────────────────────────────────
//  * {
//  *   key:       string,                       // record[key] passed as first arg to render()
//  *   label:     string,                       // <th> heading
//  *   width:     number | string,              // e.g. 160 or "20%"
//  *   align:     "start" | "center" | "end",  // text-align for th + td
//  *   render:    (value, record) => ReactNode, // optional — plain text shown if omitted
//  * }
//  *
//  * ─── Action shape ─────────────────────────────────────────────────────────────
//  * {
//  *   key:     string,
//  *   label:   string,                         // tooltip text
//  *   icon:    string,                         // Iconify icon string
//  *   variant: string,                         // Bootstrap button variant
//  *   visible: boolean | (record) => boolean,  // hide globally or per-row
//  *   onClick: (record) => void,
//  * }
//  */

// const TableView = ({
//     data      = [],
//     columns   = [],
//     actions   = [],
//     loading   = false,
//     emptyText = "No records found.",
//     striped   = false,
//     bordered  = false,
// }) => {
//     const hasActions = actions.length > 0;
//     const colSpan    = columns.length + (hasActions ? 1 : 0);

//     // ── Shared <th> style ─────────────────────────────────────────────────────
//     const thStyle = {
//         whiteSpace:    "nowrap",
//         fontWeight:    600,
//         fontSize:      "0.78rem",
//         letterSpacing: "0.05em",
//         color:         "#8a929d",
//         backgroundColor: "var(--bs-light-bg-subtle)", // Matches bg-light-subtle
//         paddingTop:    "0.75rem",
//         paddingBottom: "0.75rem",
//     };

//     // ── Body ──────────────────────────────────────────────────────────────────
//     const renderBody = () => {
//         if (loading) {
//             return (
//                 <tr>
//                     <td colSpan={colSpan} className="text-center py-5 border-0">
//                         <Spinner animation="border" variant="primary" size="sm" className="me-2" />
//                         <span className="text-muted">Loading records…</span>
//                     </td>
//                 </tr>
//             );
//         }

//         if (!data.length) {
//             return (
//                 <tr>
//                     <td colSpan={colSpan} className="text-center py-5 border-0">
//                         <IconifyIcon
//                             icon="solar:inbox-broken"
//                             className="text-muted d-block mx-auto mb-1"
//                             style={{ fontSize: 38 }}
//                         />
//                         <span className="text-muted">{emptyText}</span>
//                     </td>
//                 </tr>
//             );
//         }

//         return data.map((record, indx) => (
//             <tr key={indx} style={{ verticalAlign: "middle" }}>
//                 <td>{indx + 1}</td>
//                 {columns.map((col) => {
//                     const value = col.key != null ? record[col.key] : undefined;
//                     return (
//                         <td
//                             key={col.key ?? col.label}
//                             style={{
//                                 width:     col.width,
//                                 textAlign: col.align ?? "start",
//                                 whiteSpace: "nowrap",
//                                 verticalAlign: "middle",
//                             }}
//                         >
//                             {/* If render() is provided, use it. Otherwise print plain text. */}
//                             {typeof col.render === "function"
//                                 ? col.render(value, record)
//                                 : <span className="text-dark">{value ?? "—"}</span>
//                             }
//                         </td>
//                     );
//                 })}

//                 {hasActions && (
//                     <td style={{ whiteSpace: "nowrap", width: 1 }}>
//                         <div className="d-flex gap-1 align-items-center">
//                             {actions.map((action) => (
//                                 <ActionButton key={action.key} action={action} record={record} />
//                             ))}
//                         </div>
//                     </td>
//                 )}
//             </tr>
//         ));
//     };

//     // ── Render ────────────────────────────────────────────────────────────────
//     return (
//         <div className="table-responsive">
//             <table
//                 className={[
//                     "table align-middle text-nowrap table-hover mb-",
//                     striped  ? "table-striped"  : "",
//                     bordered ? "table-bordered" : "table-nowrap",
//                 ].filter(Boolean).join(" ")}
//             >
//                 <thead className="bg-light-subtle">
//                     <tr>
//                         <td>#</td>
//                         {columns.map((col) => (
//                             <th
//                                 key={col.key ?? col.label}
//                                 style={{
//                                     ...thStyle,
//                                     width:     col.width,
//                                     textAlign: col.align ?? "start",
//                                 }}
//                             >
//                                 {col.label}
//                             </th>
//                         ))}
//                         {hasActions && (
//                             <th style={{ ...thStyle }}>Actions</th>
//                         )}
//                     </tr>
//                 </thead>
//                 <tbody>{renderBody()}</tbody>
//             </table>
//         </div>
//     );
// };

// export default memo(TableView);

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
    striped   = false,
    bordered  = false,
    onRowClick = (record) => {}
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
                        <span className="text-muted">{emptyText}</span>
                    </td>
                </tr>
            );
        }

        return data.map((record, idx) => (
            <tr key={record.id ?? idx} style={{ verticalAlign: "middle" }} >
                <td className="text-muted" style={{ width: 40 }} onClick={() => onRowClick(record)}>{idx + 1}</td>

                {columns.map((col) => {
                    const value = col.key != null ? record[col.key] : undefined;
                    return (
                        <td
                            key={col.key ?? col.label}
                            style={{
                                width:         col.width,
                                textAlign:     col.align ?? "start",
                                whiteSpace:    "nowrap",
                                verticalAlign: "middle",
                            }}
                            onClick={()=>onRowClick(record)}
                        >
                            {typeof col.render === "function"
                                ? col.render(value, record)
                                : <span className="text-dark">{value ?? "—"}</span>}
                        </td>
                    );
                })}

                {hasActions && (
                    <td style={{ whiteSpace: "nowrap", width: 1 }}>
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
                        {columns.map((col) => (
                            <th
                                key={col.key ?? col.label}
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