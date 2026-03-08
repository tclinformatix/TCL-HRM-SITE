"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Spinner, Table } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { journalEntryApi, journalLineApi } from "../../../journal-entry/utils/journalApi";
import LoadingComponent from "@/components/LoadingComponent";
import { STATUS_COLORS, fmt, toOpt } from "../../../journal-entry/utils/helper";
import formatDate from "@/utils/formatDate";
import SignatoryCard from "./SignatoryCard"
import EntryInfoSection from "./EntryInfoSection";
import LineRow from "./LineRow";

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_LINE = { account: "", cost_center: "", description: "", debit: "0.00", credit: "0.00" };



// ─── Main Component ───────────────────────────────────────────────────────────
import { useModal } from "@/hooks/useModalView";
import ActionConfirmModal from "@/components/modals/ActionConfirmModal";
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
const JournalDetailsTab = ({ uiPermissions, entryId, compId = null, onBack, showAlert }) => {

    // ── Entry + line dropdown data ─────────────────────────────────────────
    const [entry, setEntry] = useState(null);
    const [accountOptions, setAccountOptions] = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);

    // ── Inline line editing ────────────────────────────────────────────────
    const [newLine, setNewLine] = useState(EMPTY_LINE);
    const [editingEntry, setEditingEntry] = useState(false);
    const [editingLineId, setEditingLineId] = useState(null);
    const [editingData, setEditingData] = useState(null);
    const [modalError, setModalError] = useState("");

    // ── Loading flags (split so both fetches run in parallel) ─────────────
    const [entryLoading, setEntryLoading] = useState(false);
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);  // submit / resubmit

    // ── Modals ───────────────────────────────────────────────────────────────
    const submitModal = useModal();
    const resubmitModal = useModal();

    // ── Data fetchers ────────────────────────────────────────────────────────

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
            setActionLoading(true);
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
        finally { setActionLoading(false); }
    };

    const handleSaveLine = async (line) => {
        if(editingData.debit === "" ) editingData.debit = "0";
        if(editingData.credit === "" ) editingData.credit = "0";
        if(Number(editingData.debit) === 0 && Number(editingData.credit) === 0) {
            showAlert("Either Debit or Credit must be greater than zero", "warning");
            return;
        }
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

    // Object-lookup pattern: adding a new action is just one entry per table.
    const handleEntryAction = useCallback(async (action) => {
        const docNo = entry?.doc_no || "DRAFT";

        // dynamic property access
        const apiCall = { submit: () => journalEntryApi.submitJournal(entry.id), resubmit: () => journalEntryApi.resubmit(entry.id) }[action];
        const label = { submit: "posted", resubmit: "resubmitted" }[action];

        setActionLoading(true);
        try {
            await apiCall();
            showAlert(`Journal entry ${label} successfully`);
            loadEntry();
        } catch (err) {
            setModalError(err.message || `Failed to ${action} journal entry`, "danger");
            setTimeout(() => setModalError(""), 5000); // Clear error after 5 seconds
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
    const signatories = useMemo(() => entry?.signatory_details ?? {}, [entry]);

    // ── Guards ─────────────────────────────────────────────────────────────

    if (entryLoading || utilsLoading) 
        return <LoadingComponent subName="Accounting" title="Journal Lines" message="Loading entry details…" />;
    
    if (!entry) return null;

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Page Header ─────────────────────────────────────────────── */}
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
                    
                </div>

                <Row className="g-3">

                    {/* ── Entry Information (inline-editable) ──────────── */}
                    <Col xs={12}>
                        <EntryInfoSection
                            onEditingChange={setEditingEntry}
                            entry={entry}
                            uiPermissions={uiPermissions}
                            onSaved={loadEntry}
                            showAlert={showAlert}
                        />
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
                                                        actionLoading={actionLoading}
                                                    />
                                                ) : (
                                                    <LineRow 
                                                        key={line.id} 
                                                        mode="read"
                                                        line={line} 
                                                        entryStatus={entry.status}
                                                        onEdit={startEdit} 
                                                        onDelete={handleDeleteLine}
                                                        actionLoading={actionLoading}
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
                                                    actionLoading={actionLoading}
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

                    <Col xs={12}>
                        <div className="d-flex align-items-center justify-content-end gap-2">
                            {isDraft && uiPermissions.canUpdate && (
                                <Button 
                                    variant="success" 
                                    disabled={actionLoading || !isBalanced || editingEntry} 
                                    onClick={() => submitModal.show()}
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
                                    variant="primary" 
                                    disabled={actionLoading} 
                                    onClick={() => resubmitModal.show()}
                                >
                                    {actionLoading
                                        ? <><Spinner size="sm" animation="border" className="me-1" /> Resubmitting…</>
                                        : <><IconifyIcon icon="solar:restart-broken" className="me-1" /> Resubmit</>
                                    }
                                </Button>
                            )}
                        </div>
                    </Col>

                    {/* ── Signatories ──────────────────────────────────── */}
                    <Col xs={12}>
                        <SignatoryCard signatory_details={signatories} />
                    </Col>

                </Row>
            </div>
           {(submitModal.open || resubmitModal.open) &&
                <ActionConfirmModal 
                    show={submitModal.open || resubmitModal.open}
                    onHide={() => { submitModal.hide(); resubmitModal.hide(); }}
                    onConfirm={() => {
                        if(submitModal.open) handleEntryAction("submit");
                        else if(resubmitModal.open) handleEntryAction("resubmit");
                    }}
                    actionName={submitModal.open ? "Submit" : "Resubmit"}
                    variant={submitModal.open ? "success" : "primary"}
                    submitting={actionLoading}
                    message={submitModal.open 
                        ? `Post entry "${entry?.doc_no || "DRAFT"}"?` 
                        : `Resubmit entry "${entry?.doc_no || "DRAFT"}"?`
                    }
                    error={modalError}
                />
            }
        </>
    );
};

export default JournalDetailsTab;