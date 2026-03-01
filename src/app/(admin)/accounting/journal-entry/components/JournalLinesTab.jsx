"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Row, Col, Card, CardBody, CardHeader, Badge, Button,
    Spinner, Form, Table,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { journalEntryApi, journalLineApi } from "../utils/journalApi";

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
    DRAFT: "secondary", SUBMITTED: "info", POSTED: "success",
    REVERSED: "danger", ARCHIVED: "dark",
};

// ✅ Empty string instead of null — keeps Form.Select controlled at all times
const EMPTY_LINE = {
    account: "", cost_center: "",
    description: "", debit: "0.00", credit: "0.00",
};

const isLineValid = (line) => !!line.account && !!line.cost_center;

// Shared style for all small action icon-buttons
const ACTION_BTN = {
    style: { width: 30, height: 30, padding: 0 },
    className: "d-inline-flex align-items-center justify-content-center",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Read-only labelled field used in the Entry Information card */
const InfoField = ({ label, value, children }) => (
    <div>
        <div className="text-muted small mb-1">{label}</div>
        <div className="fw-medium text-dark">{children ?? value ?? "—"}</div>
    </div>
);

/** Single approval signatory card */
const SignatoryCard = ({ seq, info }) => {
    const { status, role, sequence_approver_informtion: approver, action_at } = info;
    const statusColor = { Pending: "warning", Approved: "success", Rejected: "danger" }[status] ?? "secondary";

    return (
        <div className="d-flex align-items-start gap-3 p-3 border rounded bg-light">
            {/* Sequence number circle */}
            <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 fw-bold"
                style={{ width: 36, height: 36, fontSize: 13 }}
            >
                {seq}
            </div>

            <div className="flex-grow-1 min-w-0">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <span className="fw-semibold text-dark">{approver?.full_name || "—"}</span>
                    <Badge bg={statusColor} className="text-capitalize">{status}</Badge>
                </div>
                <div className="small text-muted mt-1">
                    <span className="me-3">
                        <IconifyIcon icon="solar:user-id-broken" className="me-1" />
                        {approver?.id}
                    </span>
                    <span className="me-3">Role: {role}</span>
                    {action_at && (
                        <span>
                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                            {action_at}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

/**
 * Unified table row for journal lines.
 *
 * mode="read" — shows line data with Edit / Delete buttons
 * mode="edit" — inline form pre-filled from formData (Save + Cancel buttons)
 * mode="new"  — blank inline form at the bottom of the table (Add button)
 *
 * Required props by mode:
 *   read → line, onEdit, onDelete
 *   edit → formData, onChange, onSubmit, onCancel, accountOptions, costCenterOptions
 *   new  → formData, onChange, onSubmit, accountOptions, costCenterOptions
 */
const LineRow = ({
    mode = "read",
    entryStatus = 'DRAFT',
    line,
    onEdit,
    onDelete,
    // form-mode (edit + new)
    formData,
    onChange,
    onSubmit,
    onCancel,
    accountOptions    = [],
    costCenterOptions = [],
}) => {

    // ── Read mode ────────────────────────────────────────────────────────
    if (mode === "read") {
        return (
            <tr>
                <td className="text-muted text-center" style={{ width: 36 }}>
                    {line.line_no}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                    <div className="fw-medium">{line.account_name}</div>
                    <code className="text-primary small">Code: {line.account_code}</code>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                    <span className="text-muted small">{line.cost_center_name || "—"}</span>
                </td>

                {/* ✅ Description: no wrapping constraint — takes all available width */}
                <td style={{ minWidth: 200, width: "45%" }}>
                    <span className="text-muted small">{line.description || "—"}</span>
                </td>

                {/* ✅ Debit / Credit: compact fixed width */}
                <td className="text-end text-success fw-medium" style={{ whiteSpace: "nowrap", width: 90 }}>
                    {parseFloat(line.debit).toFixed(2)}
                </td>
                <td className="text-end text-danger fw-medium" style={{ whiteSpace: "nowrap", width: 90 }}>
                    {parseFloat(line.credit).toFixed(2)}
                </td>

                <td style={{ width: 72 }}>
                    <div className="d-flex gap-1 justify-content-center">
                        <Button 
                            variant="soft-warning" 
                            size="sm" 
                            title="Edit"
                            onClick={() => onEdit(line)}
                            disabled={entryStatus !== 'DRAFT'}
                            {...ACTION_BTN}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                        </Button>
                        <Button 
                            variant="soft-danger" 
                            size="sm" 
                            title="Delete"
                            onClick={() => onDelete(line)} 
                            disabled={entryStatus !== 'DRAFT'}
                            {...ACTION_BTN}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                        </Button>
                    </div>
                </td>
            </tr>
        );
    }

    // ── Form mode — shared by "edit" and "new" ───────────────────────────
    const isNew   = mode === "new";
    const isValid = isLineValid(formData);

    return (
        <tr className={isNew ? "table-light" : "table-warning"} style={{ overflow: "visible" }}>
            {/* Sequence placeholder */}
            <td style={{ width: 36 }} />

            {/* Account — required */}
            <td style={{ minWidth: 180, padding: "6px 8px" }}>
                <Form.Select
                    value={formData.account ?? ""}          // ✅ null-safe for controlled input
                    onChange={(e) => onChange("account", e.target.value || "")}
                    required
                >
                    <option value="">-- Select Account * --</option>
                    {accountOptions.map((a) => (
                        <option key={a.value} value={a.value}>{a.label}</option>
                    ))}
                </Form.Select>
            </td>

            {/* Cost Center — required */}
            <td style={{ minWidth: 160, padding: "6px 8px" }}>
                <Form.Select
                    value={formData.cost_center ?? ""}      // ✅ null-safe for controlled input
                    onChange={(e) => onChange("cost_center", e.target.value || "")}
                    required
                >
                    <option value="">-- Select Cost Center * --</option>
                    {costCenterOptions.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                </Form.Select>
            </td>

            {/* Description — optional, takes extra space */}
            <td style={{ width: "45%", padding: "6px 8px",}}>
                <Form.Control
                    size="sm"
                    value={formData.description}
                    required
                    onChange={(e) => onChange("description", e.target.value)}
                    placeholder="Description"
                />
            </td>

            {/* Debit — compact */}
            <td style={{ width: 90, padding: "6px 8px", whiteSpace: "nowrap" }}>
                <Form.Control
                    size="sm" type="number" min="0" step="0.01"
                    value={formData.debit}
                    onChange={(e) => onChange("debit", e.target.value)}
                    onWheel={(e) => e.preventDefault()}
                    className="text-end"
                />
            </td>

            {/* Credit — compact */}
            <td style={{ width: 100, padding: "6px 8px", whiteSpace: "nowrap" }}>
                <Form.Control
                    size="sm" type="number" min="0" step="0.01"
                    value={formData.credit}
                    onChange={(e) => onChange("credit", e.target.value)}
                    onWheel={(e) => e.preventDefault()}
                    className="text-end"
                />
            </td>

            {/* Action buttons */}
            <td style={{ width: 100, padding: "6px 8px" }}>
                <div className="d-flex gap-1 justify-content-center">
                    <Button
                        variant={isNew ? "soft-success" : "soft-primary"}
                        size="sm"
                        title={isNew ? "Add Line" : "Save Changes"}
                        onClick={onSubmit}
                        disabled={!isValid}
                        {...ACTION_BTN}
                    >
                        <IconifyIcon
                            icon={isNew ? "solar:add-circle-broken" : "solar:check-circle-broken"}
                            className="fs-16"
                        />
                    </Button>

                    {/* Cancel — only in edit mode */}
                    {!isNew && (
                        <Button variant="soft-secondary" size="sm" title="Cancel"
                            onClick={onCancel} {...ACTION_BTN}
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                        </Button>
                    )}
                </div>
            </td>
        </tr>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * Displays a journal entry's header info, signatories, and editable line items.
 *
 * @prop {string}   entryId   — journal entry UUID (from URL param)
 * @prop {string}   compId    — company UUID (from URL param, used to fetch dropdowns)
 * @prop {Function} onBack    — called when Back button is clicked
 * @prop {Function} showAlert — (message, type?) => void
 */
const JournalLinesTab = ({ uiPermissions, entryId, compId, onBack, showAlert }) => {

    const [entry,             setEntry]             = useState(null);
    const [entryLoading,      setEntryLoading]      = useState(true);   // ✅ split into two loading flags
    const [utilsLoading,      setUtilsLoading]      = useState(true);   //    so both fetches can run in parallel
    const [newLine,           setNewLine]           = useState(EMPTY_LINE);
    const [editingLineId,     setEditingLineId]     = useState(null);   // id of the line currently being edited
    const [editingData,       setEditingData]       = useState(null);   // form state for the line being edited
    const [accountOptions,    setAccountOptions]    = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);

    // ── Fetch journal entry (header + lines + signatories) ────────────────
    const loadEntry = useCallback(async () => {
        setEntryLoading(true);
        try {
            const data = await journalEntryApi.get(entryId);
            setEntry(data);
        } catch (err) {
            showAlert(err.message || "Failed to load entry", "danger");
        } finally {
            setEntryLoading(false);
        }
    }, [entryId, showAlert]);

    // ── Fetch account and cost-center dropdown options ─────────────────────
    const loadUtils = useCallback(async () => {
        if (!compId) return;
        setUtilsLoading(true);
        try {
            const data = await journalLineApi.getUtils(compId);
            if (Array.isArray(data?.accounts))
                setAccountOptions(data.accounts.map((a) => ({ value: a.id, label: a.name })));
            if (Array.isArray(data?.cost_centers))
                setCostCenterOptions(data.cost_centers.map((c) => ({ value: c.id, label: c.cost_center_name })));
        } catch (err) {
            showAlert(err.message || "Failed to load dropdowns", "danger");
        } finally {
            setUtilsLoading(false);
        }
    }, [compId, showAlert]);                            // ✅ showAlert added to deps

    // Run both fetches in parallel on mount
    useEffect(() => {
        loadEntry();
        loadUtils();
    }, [loadEntry, loadUtils]);

    // ── Edit helpers ───────────────────────────────────────────────────────
    const startEdit = (line) => {
        setEditingLineId(line.id);
        setEditingData({
            account:     String(line.account     ?? ""), // ✅ coerce to string — IDs can be numbers
            cost_center: String(line.cost_center ?? ""),
            description: line.description || "",
            debit:       line.debit,
            credit:      line.credit,
        });
    };

    const cancelEdit = () => {
        setEditingLineId(null);
        setEditingData(null);
    };

    // ── Add new line ───────────────────────────────────────────────────────
    const handleAddLine = async () => {
        try {
            await journalLineApi.create({
                entry_id:       entryId,
                account_id:     newLine.account,
                cost_center_id: newLine.cost_center,
                description:    newLine.description || "",
                debit:          newLine.debit,
                credit:         newLine.credit,
            });
            showAlert("New line added", "success");
            setNewLine(EMPTY_LINE);
            loadEntry();                                // refresh lines only, not dropdowns
        } catch (err) {
            showAlert(err.message || "Failed to add line", "danger");
        }
    };

    // ── Save an edited line ────────────────────────────────────────────────
    const handleSaveLine = async (line) => {
        try {
            await journalLineApi.update(line.id, {
                account_id:     editingData.account,    // ✅ was incorrectly using newLine before
                cost_center_id: editingData.cost_center,
                description:    editingData.description || "",
                debit:          editingData.debit,
                credit:         editingData.credit,
            });
            showAlert("Line updated", "success");
            cancelEdit();
            loadEntry();
        } catch (err) {
            showAlert(err.message || "Failed to update line", "danger");
        }
    };

    // ── Delete a line ──────────────────────────────────────────────────────
    const handleDeleteLine = async (line) => {
        // ✅ was window.alert() which always returns undefined → delete never ran
        if (!window.confirm(`Delete line #${line.line_no}?`)) return;
        try {
            await journalLineApi.delete(line.id);
            showAlert("Line deleted", "success");
            cancelEdit();
            loadEntry();
        } catch (err) {
            showAlert(err.message || "Failed to delete line", "danger");
        }
    };

    // ── Derived totals (re-computed only when entry changes) ──────────────
    const totals = (entry?.lines ?? []).reduce(
        (acc, l) => ({
            debit:  acc.debit  + parseFloat(l.debit  || 0),
            credit: acc.credit + parseFloat(l.credit || 0),
        }),
        { debit: 0, credit: 0 }
    );
    const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2);

    // Sort signatory_details object by key (sequence number) into an array
    const signatories = entry?.signatory_details
        ? Object.entries(entry.signatory_details)
              .sort(([a], [b]) => +a - +b)
              .map(([seq, info]) => ({ seq, info }))
        : [];

    // ── Loading guard — wait for both fetches ──────────────────────────────
    if (entryLoading || utilsLoading) return (
        <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-2 text-muted small">Loading entry details…</p>
        </div>
    );

    if (!entry) return null;

    const headerFields = [
        { label: "Document No", value: entry.doc_no || "DRAFT" },
        { label: "Date",        value: entry.date ? new Date(entry.date).toLocaleDateString() : "—" },
        { label: "Journal",     value: `${entry.journal_name} (${entry.journal_code})` },
        { label: "Period",      value: entry.period_name },
        { label: "Currency",    value: entry.currency_code },
        { label: "Reference",   value: entry.reference },
    ];

    // Align header cells to match data alignment
    const thAlign = (h) =>
        ["Debit", "Credit"].includes(h) ? "end" : ["#", "Actions"].includes(h) ? "center" : "start";

    // ─── Render ───────────────────────────────────────────────────────────
    return (
        <div className="p-3">

            {/* ── Page Header ──────────────────────────────────────── */}
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                <div className="d-flex align-items-center gap-3">
                    <Button variant="outline-secondary" size="sm" onClick={onBack}>
                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                        Back
                    </Button>
                    <div>
                        <h5 className="mb-0 fw-bold">{entry.doc_no || "DRAFT"}</h5>
                        <small className="text-muted">{entry.journal_name} · {entry.period_name}</small>
                    </div>
                </div>
                <Badge bg={STATUS_COLORS[entry.status] ?? "secondary"} className="fs-12 px-3 py-2">
                    {entry.status}
                </Badge>
            </div>

            <Row className="g-3">

                {/* ── Entry Information ────────────────────────────── */}
                <Col xs={12} md={8}>
                    <Card className="border h-100">
                        <CardHeader className="py-2 border-bottom">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary" />
                                Entry Information
                            </span>
                        </CardHeader>
                        <CardBody>
                            <Row className="g-3">
                                {headerFields.map(({ label, value }) => (
                                    <Col key={label} xs={6} md={4}>
                                        <InfoField label={label} value={value} />
                                    </Col>
                                ))}
                                {entry.narration && (
                                    <Col xs={12}>
                                        <InfoField label="Narration" value={entry.narration} />
                                    </Col>
                                )}
                            </Row>
                        </CardBody>
                    </Card>
                </Col>

                {/* ── Signatories ──────────────────────────────────── */}
                <Col xs={12} md={4}>
                    <Card className="border h-100">
                        <CardHeader className="py-2 border-bottom">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
                                Signatories
                                <Badge bg="primary" pill>{signatories.length}</Badge>
                            </span>
                        </CardHeader>
                        <CardBody className="d-flex flex-column gap-2">
                            {signatories.length === 0
                                ? <span className="text-muted small">No signatories assigned.</span>
                                : signatories.map(({ seq, info }) => (
                                    <SignatoryCard key={seq} seq={seq} info={info} />
                                ))
                            }
                        </CardBody>
                    </Card>
                </Col>

                {/* ── Journal Lines ─────────────────────────────────── */}
                <Col xs={12}>
                    <Card className="border">
                        <CardHeader className="py-2 border-bottom">
                            <div className="d-flex align-items-center justify-content-between">
                                <span className="fw-medium d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:list-broken" className="fs-16 text-primary" />
                                    Journal Lines
                                    <Badge bg="primary" pill>{entry.lines?.length ?? 0}</Badge>
                                </span>
                                <Badge bg={isBalanced ? "success" : "danger"} className="d-flex align-items-center gap-1">
                                    <IconifyIcon icon={isBalanced ? "solar:check-circle-broken" : "solar:danger-circle-broken"} />
                                    {isBalanced ? "Balanced" : "Unbalanced"}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardBody className="p-0">
                            <div className="table-responsive" style={{ overflowY: "visible" }}>
                                <Table className="table align-middle mb-0 table-hover table-bordered">
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            {["#", "Account", "Cost Center", "Description", "Debit", "Credit", "Actions"].map((h) => (
                                                <th key={h}
                                                    className="small fw-semibold text-muted py-2"
                                                    style={{ whiteSpace: "nowrap", textAlign: thAlign(h) }}
                                                >{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(entry.lines ?? []).map((line) =>
                                            editingLineId === line.id && uiPermissions.canUpdate ? (
                                                // Inline edit form for this specific line
                                                <LineRow
                                                    key={line.id}
                                                    mode="edit"
                                                    formData={editingData}
                                                    onChange={(f, v) => setEditingData(prev => ({ ...prev, [f]: v }))}
                                                    onSubmit={() => handleSaveLine(line)}
                                                    onCancel={cancelEdit}
                                                    accountOptions={accountOptions}
                                                    costCenterOptions={costCenterOptions}
                                                />
                                            ) : (
                                                // Read-only display row
                                                <LineRow
                                                    key={line.id}
                                                    mode="read"
                                                    line={line}
                                                    onEdit={startEdit}
                                                    onDelete={handleDeleteLine}
                                                    entryStatus={entry.status}
                                                />
                                            )
                                        )}

                                        {/* Always-visible new line form at the bottom */}
                                        {uiPermissions.canCreate && entry.status == 'DRAFT' && 
                                        <LineRow
                                            mode="new"
                                            formData={newLine}
                                            onChange={(f, v) => setNewLine(prev => ({ ...prev, [f]: v }))}
                                            onSubmit={handleAddLine}
                                            accountOptions={accountOptions}
                                            costCenterOptions={costCenterOptions}
                                        />}

                                        {/* Totals summary row */}
                                        <tr className="table-light fw-bold">
                                            <td colSpan={4} className="text-end pe-3 text-muted small">Totals</td>
                                            <td className="text-end text-success">{totals.debit.toFixed(2)}</td>
                                            <td className="text-end text-danger">{totals.credit.toFixed(2)}</td>
                                            <td />
                                        </tr>
                                    </tbody>
                                </Table>
                            </div>
                        </CardBody>
                    </Card>
                </Col>

            </Row>
        </div>
    );
};

export default JournalLinesTab;