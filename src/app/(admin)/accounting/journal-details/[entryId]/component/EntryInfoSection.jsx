import { STATUS_COLORS, toOpt } from "../../../journal-entry/utils/helper";
import formatDate from "@/utils/formatDate";
import { useState, useCallback, useEffect } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Spinner, Form, Alert } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import { journalEntryApi, utilsApi } from "../../../journal-entry/utils/journalApi";
import { useCompanyFormData } from '../../../journal-entry/utils/useCompanyFormData';

/** Labelled read-only display field */
const InfoField = ({ label, children, value }) => (
    <div>
        <div className="text-muted small mb-1">{label}</div>
        <div className="fw-medium text-dark">{children ?? value ?? "—"}</div>
    </div>
);

/** Required asterisk */
const Req = () => <span className="text-danger ms-1">*</span>;

const EMPTY_ENTRY = { 
    company: "", 
    journal: "", 
    date: "", 
    period: "", 
    currency: "", 
    reference: "", 
    narration: "", 
    external_id: "", 
    coa_entity_type: "", 
    coa_entity_id: "",
    coa_entity_name: "",
    reference_id: "" 
};


const EntryInfoSection = ({onEditingChange, entry, uiPermissions, onSaved, showAlert }) => {

    const [editing, setEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState(EMPTY_ENTRY);
    const [saveError, setSaveError] = useState("");

    const {
        journals, periods, currencies, coaConfig,
        loading: companyDataLoading, handleCoaConfigChange, entityTypeIds,
        load: loadCompanyData,
    } = useCompanyFormData(showAlert);

    // ── Enter edit mode: seed form from current entry ─────────────────────
    const startEditing = () => {
        setFormData({
            company: entry.company || "",
            journal: entry.journal || "",
            date: entry.date || "",
            period: entry.period || "",
            currency: entry.currency || "",
            reference: entry.reference || "",
            narration: entry.narration || "",
            external_id: entry.external_id || "",
            coa_entity_type: entry.coa_entity_type || "",
            coa_entity_id: entry.coa_entity_id || "",
            coa_entity_name: entry.coa_entity_name || "",
            reference_id: entry.reference_id || "",
        });
        setSaveError("");
        setEditing(true);
        onEditingChange?.(true);
        loadCompanyData(entry.company);
        handleCoaConfigChange(entry.coa_entity_type);
    };

    const cancelEditing = () => { setEditing(false); setSaveError(""); onEditingChange?.(false); };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => {
            if( name === 'coa_entity_id' ){
                const selectedOption = entityTypeIds.find(opt => opt.value === value);
                return { ...prev, [name]: value, coa_entity_name: selectedOption ? selectedOption.label : "" };
            }
            else return { ...prev, [name]: value };
        });
        
        if( name === 'coa_entity_type' && value !== "" )
            handleCoaConfigChange(value);
    };

    // ── Auto-match fiscal period when date changes ────────────────────────
    useEffect(() => {
        if (!formData.date || !periods.length) return;
        const d = new Date(formData.date);
        const match = periods.find(p => d >= new Date(p.start_date) && d <= new Date(p.end_date));
        if (match) setFormData(prev => ({ ...prev, period: match.id }));
    }, [formData.date, periods]);

    // ── Auto-set currency when journal changes ────────────────────────────
    useEffect(() => {
        if (!formData.journal || !journals.length) return;
        const j = journals.find(x => x.id === formData.journal);
        if (j?.default_currency) setFormData(prev => ({ ...prev, currency: j.default_currency }));
    }, [formData.journal, journals]);

    // ── Save ──────────────────────────────────────────────────────────────
    const handleSave = async (e) => {
        e.preventDefault();
        setSaveError("");
        setSubmitting(true);
        try {
            const payload = {
                journal: formData.journal,
                date: formData.date,
                period: formData.period,
                currency: formData.currency,
                reference: formData.reference || "",
                narration: formData.narration || "",
                ...(formData.external_id && { external_id: formData.external_id }),
                ...(coaConfig && {
                    coa_entity_type: formData.coa_entity_type,
                    coa_entity_id: formData.coa_entity_id,
                    reference_id: formData.reference_id,
                }),
            };
            await journalEntryApi.update(entry.id, payload);
            showAlert("Entry updated successfully", "success");
            setEditing(false);
            onSaved();      // re-fetch in parent to reflect updated values
        } catch (err) {
            setSaveError(err.message || "Failed to save entry");
        } finally {
            setSubmitting(false);
        }
    };

    // ── Read-only view ─────────────────────────────────────────────────────
    if (!editing) {
        const canEdit = uiPermissions.canUpdate && entry.status === "DRAFT";
        return (
            <Card className="border h-100">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <span className="fw-medium d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary" />
                            Entry Information
                        </span>
                        {canEdit && (
                            <Button variant="soft-warning" size="sm" onClick={startEditing}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" /> Edit
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <CardBody>
                    <Row className="g-3">
                        {[
                            { label: "Document No", value: entry.doc_no || "DRAFT" },
                            { label: "Date", value: entry.date ? new Date(entry.date).toLocaleDateString() : "—" },
                            { label: "Journal", value: `${entry.journal_name} (${entry.journal_code})` },
                            { label: "Period", value: entry.period_name },
                            { label: "Currency", value: entry.currency_code },
                            { label: "Reference", value: entry.reference },
                        ].map(({ label, value }) => (
                            <Col key={label} xs={6} md={4}><InfoField label={label} value={value} /></Col>
                        ))}
                        {/* {entry.external_id      && <Col xs={6} md={4}><InfoField label="External ID"   value={entry.external_id}      /></Col>} */}
                        {entry.narration        && <Col xs={12}><InfoField label="Narration"            value={entry.narration}         /></Col>}
                        {/* COA context — only rendered when the company uses multi-COA */}
                        {entry.coa_entity_type  && <Col xs={6} md={4}><InfoField label="Entity Type"   value={entry.coa_entity_type}  /></Col>}
                        {entry.coa_entity_id    && 
                            <Col xs={6} md={4}>
                                <InfoField label="Entity ID"
                                    value={entry.coa_entity_name}    
                                />
                            </Col>
                        }
                        {entry.reference_id     && <Col xs={6} md={4}><InfoField label="Reference ID"  value={entry.coa_entity_name}     /></Col>}
                        
                        <Col xs={12}>
                            <InfoField label="Status">
                                <Badge bg={STATUS_COLORS[entry.status] ?? "secondary"} className="px-2 py-1">{entry.status}</Badge>
                            </InfoField>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        );
    }

    // ── Edit form ──────────────────────────────────────────────────────────
    const busy = companyDataLoading || submitting;
    const placeholder = (label) => companyDataLoading ? `Loading ${label}…` : `Select ${label}`;

    return (
        <Card className="border h-100 border-warning">
            <CardHeader className="py-2 border-bottom bg-warning bg-opacity-10">
                <span className="fw-medium d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16 text-warning" />
                    Edit Entry Information
                </span>
            </CardHeader>
            <CardBody>

                {/* Inline save error */}
                {saveError && (
                    <Alert variant="danger" className="py-2 mb-3 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-circle-broken" className="fs-16 flex-shrink-0" />
                        {saveError}
                    </Alert>
                )}

                <Form onSubmit={handleSave}>
                    <Row className="g-2">

                        {/* Journal */}
                        <Col xs={12}>
                            <Form.Label className="small mb-1">
                                Journal <Req />
                            </Form.Label>
                            <Form.Select name="journal" value={formData.journal} onChange={handleChange} required disabled={busy}>
                                <option value="">{placeholder("Journal")}</option>
                                {journals.map(j => <option key={j.id} value={j.id}>{j.code} – {j.name}</option>)}
                            </Form.Select>
                        </Col>

                        {/* Date + Period — side by side */}
                        <Col xs={6}>
                            <Form.Label className="small mb-1">
                                Date <Req />
                            </Form.Label>
                            <Form.Control type="date" name="date" value={formData.date} onChange={handleChange} required disabled={busy} />
                        </Col>
                        <Col xs={6}>
                            <Form.Label className="small mb-1">
                                Period<Req />
                            </Form.Label>
                            <Form.Select name="period" value={formData.period} onChange={handleChange} required disabled={busy}>
                                <option value="">{placeholder("Period")}</option>
                                {periods.map(p => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({formatDate(p.start_date)} – {formatDate(p.end_date)})
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>

                        {/* Currency — auto-set by journal */}
                        <Col xs={12}>
                            <Form.Label className="small mb-1">
                                Currency<Req />
                                <span className="text-muted fw-normal ms-1 small">(auto-set from journal)</span>
                            </Form.Label>
                            <Form.Select name="currency" value={formData.currency} onChange={handleChange} required disabled={busy}>
                                <option value="">{placeholder("Currency")}</option>
                                {currencies.map(c => <option key={c.id} value={c.id}>{c.code} – {c.name}</option>)}
                            </Form.Select>
                        </Col>

                        {/* Reference + External ID — side by side */}
                        <Col xs={6}>
                            <Form.Label className="small mb-1">Reference</Form.Label>
                            <Form.Control name="reference" value={formData.reference} onChange={handleChange} placeholder="e.g., INV-2024-001" disabled={busy} />
                        </Col>
                        {/* <Col xs={6}>
                            <Form.Label className="small mb-1">External ID</Form.Label>
                            <Form.Control name="external_id" value={formData.external_id} onChange={handleChange} placeholder="Optional external ref" disabled={busy} />
                        </Col> */}

                        {/* Narration */}
                        <Col xs={12}>
                            <Form.Label className="small mb-1">Narration</Form.Label>
                            <Form.Control as="textarea" rows={2} name="narration" value={formData.narration}
                                onChange={handleChange} placeholder="Description or notes…" disabled={busy} />
                        </Col>

                        {/* COA fields — only shown for multi-COA companies */}
                        {coaConfig && (
                            <>
                                <Col xs={12}><hr className="my-1" /></Col>
                                <Col xs={12}>
                                    <p className="small fw-semibold mb-2 d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:layers-broken" /> Chart of Accounts Context
                                    </p>
                                    <p className="small text-muted mt-n1 mb-2">This company uses a multiple COA structure. Please provide context information below.</p>
                                </Col>
                                <Col xs={4}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            label={<><span className="small">Entity Type</span><Req /></>}
                                            name="coa_entity_type"
                                            options={coaConfig || []}
                                            value={formData.coa_entity_type}
                                            onChange={handleChange}
                                            required
                                            disabled={busy}
                                            placeholder="Select entity type"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col xs={4}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            label={<><span className="small">Entity Type ID</span><Req /></>}
                                            name="coa_entity_id"
                                            options={entityTypeIds || []}
                                            value={formData.coa_entity_id}
                                            onChange={handleChange}
                                            required
                                            disabled={busy || !formData.coa_entity_type}
                                            placeholder={formData.coa_entity_type ? "Select entity type ID" : "First select an entity type"}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col xs={4}>
                                    <Form.Label className="small mb-1">Reference ID<Req /></Form.Label>
                                    <Form.Control
                                        name="reference_id"
                                        value={formData.reference_id || ''}
                                        onChange={handleChange}
                                        required
                                        placeholder="Reference identifier"
                                        disabled={busy}
                                    />
                                </Col>
                            </>
                        )}

                        {/* Form actions */}
                        <Col xs={12} className="d-flex justify-content-end gap-2 mt-1">
                            <Button variant="outline-secondary" size="sm" type="button" onClick={cancelEditing} disabled={busy}>
                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Cancel
                            </Button>
                            <Button variant="primary" size="sm" type="submit" disabled={busy}>
                                {submitting
                                    ? <><Spinner size="sm" animation="border" className="me-1" /> Saving…</>
                                    : <><IconifyIcon icon="solar:diskette-broken" className="me-1" /> Save Changes</>
                                }
                            </Button>
                        </Col>

                    </Row>
                </Form>
            </CardBody>
        </Card>
    );
};

export default EntryInfoSection;