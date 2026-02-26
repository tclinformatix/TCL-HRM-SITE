"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Row, Col, Card, CardBody, CardHeader, Badge, Button,
    Spinner, Form, Table,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import { journalEntryApi } from "../utils/journalApi";

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
    DRAFT: "secondary", SUBMITTED: "info", POSTED: "success",
    REVERSED: "danger", ARCHIVED: "dark",
};

const EMPTY_LINE = {
    account: null, cost_center: null,
    description: "", debit: "0.00", credit: "0.00",
};

const isLineValid = (line) => !!line.account && !!line.cost_center;

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Read-only labelled field */
const InfoField = ({ label, value, children }) => (
    <div>
        <div className="text-muted small mb-1">{label}</div>
        <div className="fw-medium text-dark">{children ?? value ?? "—"}</div>
    </div>
);

/** Single signatory card */
const SignatoryCard = ({ seq, info }) => {
    const { status, role, sequence_approver_informtion: approver, action_at } = info;
    const statusColor = { Pending: "warning", Approved: "success", Rejected: "danger" }[status] ?? "secondary";
    return (
        <div className="d-flex align-items-start gap-3 p-3 border rounded bg-light">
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
 * Shared inline form row — used for both "new line" and "edit line".
 *
 * @prop {object}   data               — current line form state
 * @prop {Function} onChange           — (field, value) => void
 * @prop {Function} onSubmit           — called when Add / Save clicked
 * @prop {Function} [onCancel]         — shown only in edit mode
 * @prop {object[]} accountOptions     — [{ value, label }]
 * @prop {object[]} costCenterOptions  — [{ value, label }]
 * @prop {boolean}  isNew              — true = "Add" button, false = "Save" button
 */
const LineFormRow = ({
    data, onChange, onSubmit, onCancel,
    accountOptions, costCenterOptions, isNew = false,
}) => {
    const valid    = isLineValid(data);
    const btnStyle = { width: 30, height: 30, padding: 0 };
    const btnClass = "d-inline-flex align-items-center justify-content-center";

    return (
        <tr className={isNew ? "table-light" : "table-warning"}>
            {/* # placeholder */}
            <td style={{ width: 40 }} />

            {/* Account — required */}
            <td style={{ minWidth: 200, padding: "6px 8px" }}>
                <UniversalSearchableDropdown
                    options={accountOptions}
                    value={data.account}
                    onChange={(e) => onChange("account", e.target.value || null)}
                    placeholder="Select account… *"
                    name="account"
                    showIcon={false}
                    isInvalid={!data.account}
                    required
                />
            </td>

            {/* Cost Center — required */}
            <td style={{ minWidth: 180, padding: "6px 8px" }}>
                <UniversalSearchableDropdown
                    options={costCenterOptions}
                    value={data.cost_center}
                    onChange={(e) => onChange("cost_center", e.target.value || null)}
                    placeholder="Select cost center… *"
                    name="cost_center"
                    showIcon={false}
                    isInvalid={!data.cost_center}
                    required
                />
            </td>

            {/* Description — optional */}
            <td style={{ minWidth: 140, padding: "6px 8px" }}>
                <Form.Control
                    size="sm"
                    value={data.description}
                    onChange={(e) => onChange("description", e.target.value)}
                    placeholder="Description (optional)"
                />
            </td>

            {/* Debit */}
            <td style={{ minWidth: 110, padding: "6px 8px" }}>
                <Form.Control
                    size="sm"
                    type="number"
                    min="0"
                    step="0.01"
                    value={data.debit}
                    onChange={(e) => onChange("debit", e.target.value)}
                    onWheel ={(e) => e.preventDefault()}
                    className="text-end"
                />
            </td>

            {/* Credit */}
            <td style={{ minWidth: 110, padding: "6px 8px" }}>
                <Form.Control
                    size="sm"
                    type="number"
                    min="0"
                    step="0.01"
                    value={data.credit}
                    onChange={(e) => onChange("credit", e.target.value)}
                    onWheel ={(e) => e.preventDefault()}
                    className="text-end"
                />
            </td>

            {/* Action buttons */}
            <td className="text-center" style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                <div className="d-flex gap-1 justify-content-center">
                    {/* Add / Save — disabled when account or cost_center is null */}
                    <Button
                        variant={isNew ? "soft-success" : "soft-primary"}
                        size="sm"
                        title={isNew ? "Add Line" : "Save Changes"}
                        onClick={onSubmit}
                        disabled={!valid}
                        style={btnStyle}
                        className={btnClass}
                    >
                        <IconifyIcon
                            icon={isNew ? "solar:add-circle-broken" : "solar:check-circle-broken"}
                            className="fs-16"
                        />
                    </Button>

                    {/* Cancel — only in edit mode */}
                    {!isNew && onCancel && (
                        <Button
                            variant="soft-secondary"
                            size="sm"
                            title="Cancel"
                            onClick={onCancel}
                            style={btnStyle}
                            className={btnClass}
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                        </Button>
                    )}
                </div>
            </td>
        </tr>
    );
};

/** Read-only line row */
const LineReadRow = ({ line, onEdit, onDelete }) => {
    const btnStyle = { width: 30, height: 30, padding: 0 };
    const btnClass = "d-inline-flex align-items-center justify-content-center";
    return (
        <tr>
            <td className="text-muted text-center" style={{ width: 40 }}>{line.line_no}</td>
            <td>
                <div className="fw-medium">{line.account_name}</div>
                <code className="text-primary small">{line.account_code}</code>
            </td>
            <td><span className="text-muted small">{line.cost_center_name || "—"}</span></td>
            <td><span className="text-muted small">{line.description || "—"}</span></td>
            <td className="text-end text-success fw-medium">{parseFloat(line.debit).toFixed(2)}</td>
            <td className="text-end text-danger fw-medium">{parseFloat(line.credit).toFixed(2)}</td>
            <td>
                <div className="d-flex gap-1 justify-content-center">
                    <Button variant="soft-warning" size="sm" title="Edit"
                        onClick={() => onEdit(line)} style={btnStyle} className={btnClass}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                    </Button>
                    <Button variant="soft-danger" size="sm" title="Delete"
                        onClick={() => onDelete(line)} style={btnStyle} className={btnClass}
                    >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                    </Button>
                </div>
            </td>
        </tr>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @prop {string}   entryId           — journal entry UUID
 * @prop {Function} fetchEntry        — (id) => Promise<entry>
 * @prop {object[]} accountOptions    — [{ value, label }]  for account dropdown
 * @prop {object[]} costCenterOptions — [{ value, label }]  for cost center dropdown
 * @prop {Function} onBack            — () => void
 * @prop {Function} showAlert         — (msg, type?) => void
 *
 * Dummy line CRUD — replace bodies with real API calls:
 *   journalEntryApi.addLine(entryId, lineData)
 *   journalEntryApi.updateLine(lineId, lineData)
 *   journalEntryApi.deleteLine(lineId)
 */
const JournalLinesTab = ({
    entryId,
    onBack, 
    showAlert,
}) => {
    const [entry,             setEntry]             = useState(null);
    const [loading,           setLoading]           = useState(true);
    const [newLine,           setNewLine]           = useState(EMPTY_LINE);
    const [editingLineId,     setEditingLineId]     = useState(null);
    const [editingData,       setEditingData]       = useState(null);
    const [accountOptions,    setAccountOptions]    = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);

    // ── Fetch ──────────────────────────────────────────────────────────────
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await journalEntryApi.get(entryId);
            setEntry(data);
        } catch (err) {
            showAlert(err.message || "Failed to load entry", "danger");
        } finally {
            setLoading(false);
        }
    }, [entryId, showAlert]);

    useEffect(() => { load(); }, [load]);

    // ── Edit helpers ───────────────────────────────────────────────────────
    const startEdit = (line) => {
        setEditingLineId(line.id);
        setEditingData({
            account:     line.account,
            cost_center: line.cost_center,
            description: line.description || "",
            debit:       line.debit,
            credit:      line.credit,
        });
    };
    const cancelEdit = () => { setEditingLineId(null); setEditingData(null); };

    // ── CRUD (dummy — replace with real API calls) ─────────────────────────
    const handleAddLine = () => {
        showAlert("Add line: " + JSON.stringify(newLine));   // ← journalEntryApi.addLine(entryId, newLine)
        setNewLine(EMPTY_LINE);
        load();
    };

    const handleSaveLine = () => {
        showAlert("Line saved");                             // ← journalEntryApi.updateLine(editingLineId, editingData)
        cancelEdit();
        load();
    };

    const handleDeleteLine = (line) => {
        showAlert(`Line ${line.line_no} deleted`, "danger"); // ← journalEntryApi.deleteLine(line.id)
        load();
    };

    // ── Derived totals ─────────────────────────────────────────────────────
    const totals = (entry?.lines ?? []).reduce(
        (acc, l) => ({ debit: acc.debit + parseFloat(l.debit || 0), credit: acc.credit + parseFloat(l.credit || 0) }),
        { debit: 0, credit: 0 }
    );
    const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2);

    const signatories = entry?.signatory_details
        ? Object.entries(entry.signatory_details)
              .sort(([a], [b]) => +a - +b)
              .map(([seq, info]) => ({ seq, info }))
        : [];

    // ── Loading / empty states ─────────────────────────────────────────────
    if (loading) return (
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

                {/* ── Entry Info ───────────────────────────────────── */}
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
                            <div className="table-responsive">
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
                                            editingLineId === line.id ? (
                                                // ── Inline edit row ───────────────────────────
                                                <LineFormRow
                                                    key={line.id}
                                                    data={editingData}
                                                    onChange={(f, v) => setEditingData(prev => ({ ...prev, [f]: v }))}
                                                    onSubmit={handleSaveLine}
                                                    onCancel={cancelEdit}
                                                    accountOptions={accountOptions}
                                                    costCenterOptions={costCenterOptions}
                                                    isNew={false}
                                                />
                                            ) : (
                                                // ── Read row ──────────────────────────────────
                                                <LineReadRow
                                                    key={line.id}
                                                    line={line}
                                                    onEdit={startEdit}
                                                    onDelete={handleDeleteLine}
                                                />
                                            )
                                        )}

                                        {/* ── New line row ──────────────────────────────── */}
                                        <LineFormRow
                                            data={newLine}
                                            onChange={(f, v) => setNewLine(prev => ({ ...prev, [f]: v }))}
                                            onSubmit={handleAddLine}
                                            accountOptions={accountOptions}
                                            costCenterOptions={costCenterOptions}
                                            isNew
                                        />

                                        {/* ── Totals row ────────────────────────────────── */}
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