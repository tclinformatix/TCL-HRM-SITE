import { Button, Form, Spinner } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { STATUS_COLORS, fmt, toOpt } from "../../../journal-entry/utils/helper";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown"; // adjust path

/**
 * A single table row — three display modes:
 *  - "read" → read-only row with Edit / Delete action buttons
 *  - "edit" → inline form pre-filled with the current line values
 *  - "new"  → blank inline form pinned to the bottom of the table
 */

const isLineValid = (l) => !!l.account && !!l.cost_center;

// Shared style for small square icon-buttons
const ICON_BTN = { style: { width: 30, height: 30, padding: 0 }, className: "d-inline-flex align-items-center justify-content-center" };

const LineRow = ({ 
    mode = "read",
    entryStatus, line,
    onEdit, onDelete,
    formData,
    onChange, onSubmit, onCancel,
    accountOptions = [], costCenterOptions = [],
    actionLoading = false
}) => {

    if (mode === "read") return (
        <tr>
            <td className="text-muted text-center" style={{ width: 36 }}>{line.line_no}</td>
            <td style={{ whiteSpace: "nowrap" }}>
                <div className="fw-medium">{line.account_name}</div>
                <code className="text-primary small">Code: {line.account_code}</code>
            </td>
            <td>
                <span className="text-muted small">{line.cost_center_name || "—"}</span>
            </td>
            <td style={{ minWidth: 200, width: "45%" }}>
                <span className="text-muted small">{line.description || "—"}</span>
            </td>
            <td className="text-end text-success fw-medium" style={{ whiteSpace: "nowrap", width: 90 }}>
                {fmt(line.debit)}
            </td>
            <td className="text-end text-danger  fw-medium" style={{ whiteSpace: "nowrap", width: 90 }}>
                {fmt(line.credit)}
            </td>
            <td style={{ width: 72 }}>
                <div className="d-flex gap-1 justify-content-center">
                    <Button 
                        variant="soft-warning" 
                        size="sm" title="Edit" 
                        onClick={() => onEdit(line)} disabled={entryStatus !== "DRAFT" || actionLoading} 
                        {...ICON_BTN}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                    </Button>
                    <Button 
                        variant="soft-danger" 
                        size="sm" 
                        title="Delete" 
                        onClick={() => onDelete(line)} 
                        disabled={entryStatus !== "DRAFT" || actionLoading} 
                        {...ICON_BTN}
                    >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                    </Button>
                </div>
            </td>
        </tr>
    );

    // ── Shared form (edit + new) ───────────────────────────────────────────
    const isNew = mode === "new";
    const isValid = isLineValid(formData);

    const selectField = (field, options, placeholder) => (
        <UniversalSearchableDropdown
            options={options}
            value={formData[field] ?? ""}
            onChange={e => onChange(field, e.target.value || "")}
            placeholder={placeholder}
            name={field}
            showIcon={false}
            required
        />
    );

    return (
        <tr className={isNew ? "table-light" : "table-warning"}>
            <td style={{ width: 20 }} />
            <td style={{ minWidth: 180, padding: "6px 8px" }}>{selectField("account", accountOptions, "-- Account")}</td>
            <td style={{ minWidth: 160, padding: "6px 8px" }}>{selectField("cost_center", costCenterOptions, "-- Cost Center")}</td>
            <td style={{ width: "40%", padding: "6px 8px" }}>
                <Form.Control size="sm" value={formData.description} onChange={e => onChange("description", e.target.value)} placeholder="Description *" />
            </td>
            {["debit", "credit"].map(field => (
                <td key={field} style={{ width: 100, padding: "4px 6px" }}>
                    <Form.Control
                        size="sm"
                        type="number" 
                        min="0" step="0.01" 
                        value={formData[field]}
                        onChange={e => {
                            e.preventDefault();
                            const val = (e.target.value === "" ) ? onChange(field, "0") : 
                            onChange(field, e.target.value);
                        }} 
                        onWheel={e => e.preventDefault()} 
                        className="text-end" 
                    />
                </td>
            ))}
            <td className="text-center" style={{ width: 90, padding: "4px 6px" }}>
                {actionLoading ? <Spinner animation="border" variant="primary" /> : 
                    <div className="d-flex gap-1 justify-content-center">
                        <Button 
                            variant={isNew ? "soft-success" : "soft-primary"} 
                            size="sm" 
                            onClick={onSubmit} 
                            disabled={!isValid || actionLoading}
                            title={"Add Line"} 
                            {...ICON_BTN}
                        >
                            <IconifyIcon icon={isNew ? "solar:add-circle-broken" : "solar:check-circle-broken"} className="fs-16" />
                        </Button>
                        {!isNew && (
                            <Button variant="soft-secondary" size="sm" onClick={onCancel} title="Cancel" {...ICON_BTN}>
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                            </Button>
                        )}
                    </div>
                }
            </td>
        </tr>
    );
};

export default LineRow;