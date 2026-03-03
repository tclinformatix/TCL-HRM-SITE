"use client";

import { useState, useEffect, useCallback } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Spinner, Form, Table, Alert } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { journalEntryApi, journalLineApi, utilsApi } from "../utils/journalApi";
import LoadingComponent from "@/components/LoadingComponent";
import { STATUS_COLORS } from "../utils/helper";
import formatDate from "@/utils/formatDate";
import SignatoryCard from "./SignatoryCard"
import EntryInfoSection from "./EntryInfoSection";

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_LINE = { account: "", cost_center: "", description: "", debit: "0.00", credit: "0.00" };

const isLineValid = (l) => !!l.account && !!l.cost_center;

// Shared style for small square icon-buttons
const ICON_BTN = { style: { width: 30, height: 30, padding: 0 }, className: "d-inline-flex align-items-center justify-content-center" };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v) => parseFloat(v || 0).toFixed(2);
const toOpt = (arr, getValue, getLabel) => arr.map(i => ({ value: getValue(i), label: getLabel(i) }));


// ─── Sub-components ───────────────────────────────────────────────────────────


/**
 * A single table row — three display modes:
 *  - "read" → read-only row with Edit / Delete action buttons
 *  - "edit" → inline form pre-filled with the current line values
 *  - "new"  → blank inline form pinned to the bottom of the table
 */
const LineRow = ({ 
    mode = "read", 
    entryStatus, line, 
    onEdit, onDelete, 
    formData, 
    onChange, onSubmit, onCancel, 
    accountOptions = [], costCenterOptions = [] 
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
                        onClick={() => onEdit(line)} disabled={entryStatus !== "DRAFT"} 
                        {...ICON_BTN}
                    >
                        <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                    </Button>
                    <Button 
                        variant="soft-danger" 
                        size="sm" 
                        title="Delete" 
                        onClick={() => onDelete(line)} 
                        disabled={entryStatus !== "DRAFT"} 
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
        <Form.Select size="sm" value={formData[field] ?? ""} onChange={e => onChange(field, e.target.value || "")} required>
            <option value="">{placeholder}</option>
            {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Form.Select>
    );

    return (
        <tr className={isNew ? "table-light" : "table-warning"}>
            <td style={{ width: 36 }} />
            <td style={{ minWidth: 180, padding: "6px 8px" }}>{selectField("account", accountOptions, "-- Account *")}</td>
            <td style={{ minWidth: 160, padding: "6px 8px" }}>{selectField("cost_center", costCenterOptions, "-- Cost Center *")}</td>
            <td style={{ width: "45%", padding: "6px 8px" }}>
                <Form.Control size="sm" value={formData.description} onChange={e => onChange("description", e.target.value)} placeholder="Description" />
            </td>
            {["debit", "credit"].map(field => (
                <td key={field} style={{ width: 90, padding: "6px 8px" }}>
                    <Form.Control 
                        size="sm" 
                        type="number" 
                        min="0" step="0.01" 
                        value={formData[field]}
                        onChange={e => onChange(field, e.target.value)} 
                        onWheel={e => e.preventDefault()} 
                        className="text-end" 
                    />
                </td>
            ))}
            <td style={{ width: 100, padding: "6px 8px" }}>
                <div className="d-flex gap-1 justify-content-center">
                    <Button 
                        variant={isNew ? "soft-success" : "soft-primary"} 
                        size="sm" 
                        onClick={onSubmit} 
                        disabled={!isValid}
                        title={isNew ? "Add Line" : "Save"} 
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
            </td>
        </tr>
    );
};

// ─── Entry Information Section ─────────────────────────────────────────────────

/**
 * Renders the entry header as read-only InfoFields normally.
 * When the user clicks "Edit" (only shown for DRAFT + canUpdate), it switches
 * to an inline form — fetching company-specific journals / periods / currencies
 * on demand. Saves via journalEntryApi.update() and calls onSaved() to
 * trigger a re-fetch in the parent.
 *
 * Auto-behaviours (mirrors JournalEntryModal):
 *  • Date change  → auto-matches the correct fiscal period
 *  • Journal change → auto-sets the journal's default currency
 */

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Full detail view for a journal entry:
 * editable header info, signatories panel, and inline-editable line items.
 *
 * @prop {string}   entryId       — journal entry UUID
 * @prop {string}   compId        — company UUID (for line-item dropdowns)
 * @prop {Function} onBack        — called when Back is clicked
 * @prop {Function} showAlert     — (message, variant?) => void
 * @prop {object}   uiPermissions — { canCreate, canUpdate, canDelete }
 */
const JournalLinesTab = ({ uiPermissions, entryId, compId, onBack, showAlert }) => {

    // ── Entry + line dropdown data ─────────────────────────────────────────
    const [entry, setEntry] = useState(null);
    const [accountOptions, setAccountOptions] = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);

    // ── Inline line editing ────────────────────────────────────────────────
    const [newLine, setNewLine] = useState(EMPTY_LINE);
    const [editingLineId, setEditingLineId] = useState(null);
    const [editingData, setEditingData] = useState(null);

    // ── Loading flags (split so both fetches run in parallel) ─────────────
    const [entryLoading, setEntryLoading] = useState(true);
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);  // submit / resubmit

    // ── Data fetchers ──────────────────────────────────────────────────────

    const loadEntry = useCallback(async () => {
        setEntryLoading(true);
        try { setEntry(await journalEntryApi.get(entryId)); }
        catch (err) { showAlert(err.message || "Failed to load entry", "danger"); }
        finally { setEntryLoading(false); }
    }, [entryId, showAlert]);

    const loadUtils = useCallback(async () => {
        if (!compId) return;
        setUtilsLoading(true);
        try {
            const data = await journalLineApi.getUtils(compId);
            if (Array.isArray(data?.accounts)) setAccountOptions(toOpt(data.accounts, a => a.id, a => a.name));
            if (Array.isArray(data?.cost_centers)) setCostCenterOptions(toOpt(data.cost_centers, c => c.id, c => c.cost_center_name));
        } catch (err) { showAlert(err.message || "Failed to load dropdowns", "danger"); }
        finally { setUtilsLoading(false); }
    }, [compId, showAlert]);

    // Both fetches fire in parallel on mount
    useEffect(() => { loadEntry(); loadUtils(); }, [loadEntry, loadUtils]);

    // ── Line CRUD ──────────────────────────────────────────────────────────

    const startEdit = (line) => { 
        setEditingLineId(line.id); 
        setEditingData(
            { 
                account: String(line.account ?? ""), 
                cost_center: String(line.cost_center ?? ""), 
                description: line.description || "", 
                debit: line.debit, 
                credit: line.credit 
            }
        ); 
    };
    
    const cancelEdit = () => { setEditingLineId(null); setEditingData(null); };

    const handleAddLine = async () => {
        try {
            await journalLineApi.create(
                { 
                    entry_id: entryId, 
                    account_id: newLine.account, 
                    cost_center_id: newLine.cost_center, 
                    description: newLine.description || "", 
                    debit: newLine.debit, 
                    credit: newLine.credit 
                });
            showAlert("Line added successfully", "success");
            setNewLine(EMPTY_LINE);
            loadEntry();
        } catch (err) { showAlert(err.message || "Failed to add line", "danger"); }
    };

    const handleSaveLine = async (line) => {
        try {
            await journalLineApi.update(line.id, 
                { 
                    account_id: editingData.account, 
                    cost_center_id: editingData.cost_center, 
                    description: editingData.description || "", 
                    debit: editingData.debit, 
                    credit: editingData.credit 
                });
            showAlert("Line updated successfully", "success");
            cancelEdit();
            loadEntry();
        } catch (err) { showAlert(err.message || "Failed to update line", "danger"); }
    };

    const handleDeleteLine = async (line) => {
        if (!window.confirm(`Delete line #${line.line_no}?`)) return;
        try {
            await journalLineApi.delete(line.id);
            showAlert("Line deleted successfully", "success");
            cancelEdit();
            loadEntry();
        } catch (err) { showAlert(err.message || "Failed to delete line", "danger"); }
    };

    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await journalLineApi.getLineTemplatesXlsx(entryId);
            console.log("Received blob:", blob);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `journal_lines_template_${entry?.doc_no || entryId}.xlsx`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            showAlert(err.message || "Failed to download template", "danger");
        }
    }, [entryId, entry?.doc_no, showAlert]);

    // Object-lookup pattern: adding a new action is just one entry per table.

    const handleEntryAction = useCallback(async (action) => {
        const docNo = entry?.doc_no || "DRAFT";
        const confirmMsg = { submit: `Post entry "${docNo}"?`, resubmit: `Resubmit entry "${docNo}"?` };
        if (!window.confirm(confirmMsg[action])) return;

        // dynamic property access
        const apiCall = { submit: () => journalEntryApi.submitJournal(entry.id), resubmit: () => journalEntryApi.resubmit(entry.id) }[action];
        const label = { submit: "posted", resubmit: "resubmitted" }[action];

        setActionLoading(true);
        try {
            await apiCall();
            showAlert(`Journal entry ${label} successfully`);
            loadEntry();
        } catch (err) {
            showAlert(err.message || `Failed to ${action} journal entry`, "danger");
        } finally {
            setActionLoading(false);
        }
    }, [entry, showAlert, loadEntry]);

    // ── Derived ────────────────────────────────────────────────────────────

    const totals = (entry?.lines ?? []).reduce(
        (acc, l) => ({ debit: acc.debit + parseFloat(l.debit || 0), credit: acc.credit + parseFloat(l.credit || 0) }),
        { debit: 0, credit: 0 }
    );
    const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2);
    const isDraft = entry?.status === "DRAFT";
    const signatories = entry?.signatory_details
        ? Object.entries(entry.signatory_details).sort(([a], [b]) => +a - +b)
        : [];

    // ── Guards ─────────────────────────────────────────────────────────────

    if (entryLoading || utilsLoading) 
        return <LoadingComponent subName="Accounting" title="Journal Lines" message="Loading entry details…" />;
    
    if (!entry) return null;

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <div className="p-3">

            {/* ── Page Header ──────────────────────────────────────── */}
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                <div className="d-flex align-items-center gap-3">
                    <Button variant="outline-secondary" size="sm" onClick={onBack}>
                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
                    </Button>
                    <div>
                        <h5 className="mb-0 fw-bold">{entry.doc_no || "DRAFT"}</h5>
                        <small className="text-muted">{entry.journal_name} · {entry.period_name}</small>
                    </div>
                </div>

                {/* Submit / Resubmit — Submit is disabled when lines are unbalanced */}
                <div className="d-flex align-items-center gap-2">
                    {isDraft && uiPermissions.canUpdate && (
                        <Button 
                            variant="soft-success" 
                            disabled={actionLoading || !isBalanced} 
                            onClick={() => handleEntryAction("submit")}
                            title={"Submit Journal"}
                        >
                            {actionLoading
                                ? <><Spinner size="sm" animation="border" className="me-1" /> Posting…</>
                                : <><IconifyIcon icon="solar:check-circle-broken" className="me-1" /> Submit</>
                            }
                        </Button>
                    )}
                    {entry.can_be_resubmitted && uiPermissions.canUpdate && (
                        <Button 
                            variant="soft-primary" 
                            disabled={actionLoading} 
                            onClick={() => handleEntryAction("resubmit")}
                        >
                            {actionLoading
                                ? <><Spinner size="sm" animation="border" className="me-1" /> Resubmitting…</>
                                : <><IconifyIcon icon="solar:restart-broken" className="me-1" /> Resubmit</>
                            }
                        </Button>
                    )}
                </div>
            </div>

            <Row className="g-3">

                {/* ── Entry Information (inline-editable) ──────────── */}
                <Col xs={12} md={8}>
                    <EntryInfoSection
                        entry={entry}
                        uiPermissions={uiPermissions}
                        onSaved={loadEntry}
                        showAlert={showAlert}
                    />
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
                                : signatories.map(([seq, info]) => <SignatoryCard key={seq} seq={seq} info={info} />)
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
                                <div className="d-flex align-items-center gap-2">   {/* ← wrap in div */}
                                    <Button
                                        variant="soft-secondary"
                                        size="sm"
                                        onClick={handleDownloadTemplate}
                                        title="Download line items template (.xlsx)"
                                    >
                                        <IconifyIcon icon="solar:file-download-broken" className="me-1" />
                                        Template
                                    </Button>
                                    <Badge bg={isBalanced ? "success" : "danger"} className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon={isBalanced ? "solar:check-circle-broken" : "solar:danger-circle-broken"} />
                                        {isBalanced ? "Balanced" : "Unbalanced"}
                                    </Badge>
                                </div>
                            </div>
                        </CardHeader>
                        <CardBody className="p-0">
                            <div className="table-responsive">
                                <Table className="align-middle mb-0 table-hover table-bordered">
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            {[["#", "center"], 
                                            ["Account", "start"], 
                                            ["Cost Center", "start"], 
                                            ["Description", "start"], 
                                            ["Debit", "end"], 
                                            ["Credit", "end"], 
                                            ["Actions", "center"]].map(([h, align]) => (
                                                <th 
                                                    key={h} 
                                                    className="small fw-semibold text-muted py-2" 
                                                    style={{ whiteSpace: "nowrap", textAlign: align }}
                                                >
                                                    {h}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(entry.lines ?? []).map(line =>
                                            editingLineId === line.id && uiPermissions.canUpdate ? (
                                                <LineRow 
                                                    key={line.id} 
                                                    mode="edit"
                                                    formData={editingData}
                                                    onChange={(f, v) => setEditingData(p => ({ ...p, [f]: v }))}
                                                    onSubmit={() => handleSaveLine(line)}
                                                    onCancel={cancelEdit}
                                                    accountOptions={accountOptions}
                                                    costCenterOptions={costCenterOptions}
                                                />
                                            ) : (
                                                <LineRow 
                                                    key={line.id} 
                                                    mode="read"
                                                    line={line} 
                                                    entryStatus={entry.status}
                                                    onEdit={startEdit} 
                                                    onDelete={handleDeleteLine}
                                                />
                                            )
                                        )}

                                        {/* New-line form — only visible for DRAFT entries */}
                                        {uiPermissions.canCreate && isDraft && (
                                            <LineRow mode="new"
                                                formData={newLine}
                                                onChange={(f, v) => setNewLine(p => ({ ...p, [f]: v }))}
                                                onSubmit={handleAddLine}
                                                accountOptions={accountOptions}
                                                costCenterOptions={costCenterOptions}
                                            />
                                        )}

                                        {/* Totals row */}
                                        <tr className="table-light fw-bold">
                                            <td colSpan={4} className="text-end pe-3 text-muted small">Totals</td>
                                            <td className="text-end text-success">{fmt(totals.debit)}</td>
                                            <td className="text-end text-danger">{fmt(totals.credit)}</td>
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