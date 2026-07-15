import { STATUS_COLORS } from "../../../voucher-management/utils/helper";
import formatDate from "@/utils/formatDate";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Row, Col, Card, CardBody, CardHeader, Badge, Spinner, Form, Alert } from "react-bootstrap";
import Button from '@/components/ui/AppButton'
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import { voucherApi } from "../../../voucher-management/utils/voucherApi";
import { useCompanyFormData } from "../../../voucher-management/utils/useCompanyFormData";

// ─── Small presentational helpers ────────────────────────────────────────────

/** Labelled read-only field */
const InfoField = ({ label, children, value, isId }) => (
    <div className="d-flex flex-column">
        <span className="text-muted fs-12 mb-1 d-block">{label}</span>
        <span className={`text-dark fw-semibold fs-13${isId ? ' font-monospace' : ''}`}>
            {children ?? value ?? "—"}
        </span>
    </div>
);

/** Ensure a backend-provided frontend_route (no leading slash) is app-absolute. */
const toHref = (route) => (route ? (route.startsWith("/") ? route : `/${route}`) : "#");

/** A single clickable source-document chip. */
const SourceDocLink = ({ doc }) => {
    if (!doc?.frontend_route) return null;
    return (
        <Link
            href={toHref(doc.frontend_route)}
            className="btn btn-soft-primary btn-sm d-inline-flex align-items-center gap-1"
            target="_blank"
            rel="noopener noreferrer"
        >
            <IconifyIcon icon="solar:link-broken" className="fs-13" />
            <span className="fw-semibold">{doc.source_type}:</span>
            <span className="font-monospace">{doc.source_label}</span>
        </Link>
    );
};

/** Required asterisk */
const Req = () => <span className="text-danger ms-1">*</span>;

// Keys we pull from entry when entering edit mode
const EDIT_FIELDS = ["company","journal","date","period","currency","reference","narration","external_id","coa_entity_type","coa_entity_id","coa_entity_name","reference_id"];

// ─── Component ────────────────────────────────────────────────────────────────

const EntryInfoSection = ({ onEditingChange, entry, uiPermissions, onSaved, showAlert }) => {

    const [editing,    setEditing]    = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData,   setFormData]   = useState({});
    const [saveError,  setSaveError]  = useState("");

    const { journals, periods, currencies, coaConfig, loading: companyDataLoading, handleCoaConfigChange, entityTypeIds, load: loadCompanyData } = useCompanyFormData(showAlert);

    // ── Edit mode lifecycle ────────────────────────────────────────────────

    const startEditing = () => {
        setFormData(Object.fromEntries(EDIT_FIELDS.map(k => [k, entry[k] || ""])));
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
            const next = { ...prev, [name]: value };
            if (name === "coa_entity_id") {
                const opt = entityTypeIds.find(o => o.value === value);
                next.coa_entity_name = opt?.label ?? "";
            }
            return next;
        });
        if (name === "coa_entity_type" && value) handleCoaConfigChange(value);
    };

    // Auto-match fiscal period when date changes
    useEffect(() => {
        if (!formData.date || !periods.length) return;
        const d = new Date(formData.date);
        const match = periods.find(p => d >= new Date(p.start_date) && d <= new Date(p.end_date));
        if (match) setFormData(prev => ({ ...prev, period: match.id }));
    }, [formData.date, periods]);

    // Auto-set currency when voucher changes
    useEffect(() => {
        if (!formData.journal || !journals.length) return;
        const j = journals.find(x => x.id === formData.journal);
        if (j?.default_currency) setFormData(prev => ({ ...prev, currency: j.default_currency }));
    }, [formData.journal, journals]);

    // ── Save ───────────────────────────────────────────────────────────────

    const handleSave = async (e) => {
        e.preventDefault();
        setSaveError("");
        setSubmitting(true);
        try {
            const payload = {
                journal:   formData.journal,
                date:      formData.date,
                period:    formData.period,
                currency:  formData.currency,
                reference: formData.reference || "",
                narration: formData.narration || "",
                ...(formData.external_id && { external_id: formData.external_id }),
                ...(coaConfig && {
                    coa_entity_type: formData.coa_entity_type,
                    coa_entity_id:   formData.coa_entity_id,
                    coa_entity_name: formData.coa_entity_name || "",
                    reference_id:    formData.reference_id,
                }),
            };
            await voucherApi.update(entry.id, payload);
            showAlert("Entry updated successfully", "success");
            setEditing(false);
            onEditingChange?.(false);
            onSaved();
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
                            Voucher Information
                            {entry.is_system_generated && (
                                <Badge bg="info-subtle" text="info" className="d-inline-flex align-items-center gap-1 fs-11 fw-semibold">
                                    <IconifyIcon icon="solar:cpu-bolt-broken" className="fs-12" />
                                    Auto-generated{entry.system_source ? ` · from ${entry.system_source}` : ""}
                                </Badge>
                            )}
                        </span>
                        {canEdit && (
                            <Button variant="soft-warning" size="sm" onClick={startEditing}>
                                <IconifyIcon icon="solar:pen-2-broken" className="" /> Edit
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <CardBody className="p-3">
                    <Row className="gx-3 gy-3">
                        {[
                            { label: "Voucher No", value: entry.doc_no || "DRAFT", isId: true, col: { xl: 3, lg: 4, sm: 6 } },
                            { label: "Voucher Type", value: `${entry.journal_name} (${entry.journal_code})`, col: { xl: 3, lg: 4, sm: 6 } },
                            { label: "Period", value: entry.period_name, col: { xl: 3, lg: 4, sm: 6 } },
                            { label: "Voucher Date", value: entry.date, col: { xl: 3, lg: 4, sm: 6 } },
                            ...(entry.coa_entity_type ? [{ label: "Entity Type", value: entry.coa_entity_type, col: { xl: 3, lg: 4, sm: 6 } }] : []),
                            ...(entry.coa_entity_name ? [{ label: "Entity Name", value: entry.coa_entity_name, col: { xl: 3, lg: 4, sm: 6 } }] : []),
                            ...(entry.reference_id ? [{ label: "Reference ID", value: entry.reference_id, isId: true, col: { xl: 3, lg: 4, sm: 6 } }] : []),
                            {
                                label: "Status",
                                col: { xl: 3, lg: 4, sm: 6 },
                                value: (
                                    <Badge bg={STATUS_COLORS[entry.status] ?? "secondary"} className="px-2 py-1 fs-12">
                                        {entry.status}
                                    </Badge>
                                )
                            },
                            { label: "Reference", value: entry.reference || "—", col: { xs: 12 } },
                            { label: "Narration", value: entry.narration || "—", col: { xs: 12 } },
                        ].map(({ label, value, isId, col }) => (
                            <Col key={label} {...col}>
                                <InfoField label={label} value={value} isId={isId} />
                            </Col>
                        ))}

                        {/* Source & related documents — click through to the originating GRN / PO / Bill */}
                        {(entry.source_document || (entry.related_documents?.length ?? 0) > 0) && (
                            <Col xs={12}>
                                <div className="border-top pt-3 mt-1">
                                    <span className="text-muted fs-12 mb-2 d-block d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:link-circle-broken" className="fs-14" />
                                        Related Documents
                                    </span>
                                    <div className="d-flex flex-wrap gap-2">
                                        <SourceDocLink doc={entry.source_document} />
                                        {(entry.related_documents || []).map((doc) => (
                                            <SourceDocLink key={`${doc.source_model}-${doc.source_id}`} doc={doc} />
                                        ))}
                                    </div>
                                </div>
                            </Col>
                        )}
                    </Row>
                </CardBody>
            </Card>
        );
    }

    // ── Edit form ──────────────────────────────────────────────────────────

    const busy    = companyDataLoading || submitting;
    const ph      = (label) => companyDataLoading ? `Loading ${label}…` : `Select ${label}`;

    return (
        <Card className="border h-100 border-warning">
            <CardHeader className="py-2 border-bottom bg-warning bg-opacity-10">
                <span className="fw-medium d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16 text-warning" />
                    Edit Voucher Information
                </span>
            </CardHeader>
            <CardBody className="p-3">
                {saveError && (
                    <Alert variant="danger" className="py-2 mb-3 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-circle-broken" className="fs-16 flex-shrink-0" />
                        {saveError}
                    </Alert>
                )}

                <Form onSubmit={handleSave}>
                    <Row className="g-2">

                        <Col xs={12}>
                            <Form.Label className="small mb-1">Voucher <Req /></Form.Label>
                            {/* Voucher type cannot be changed after creation */}
                            <Form.Control 
                                type="text"
                                value={`${entry.journal_code} – ${entry.journal_name}`}
                                disabled
                                readOnly
                            />
                        </Col>

                        <Col xs={6}>
                            <Form.Label className="small mb-1">Voucher Date <Req /></Form.Label>
                            <Form.Control type="date" name="date" value={formData.date} onChange={handleChange} required disabled={busy} />
                        </Col>
                        <Col xs={6}>
                            <Form.Label className="small mb-1">Period <Req /></Form.Label>
                            <Form.Select name="period" value={formData.period} onChange={handleChange} required disabled={busy}>
                                <option value="">{ph("Period")}</option>
                                {periods.map(p => (
                                    <option key={p.id} value={p.id}>{p.name} ({formatDate(p.start_date)} – {formatDate(p.end_date)})</option>
                                ))}
                            </Form.Select>
                        </Col>

                        <Col xs={12}>
                            <Form.Label className="small mb-1">
                                Currency <Req />
                            </Form.Label>
                            {/* Currency cannot be changed after creation */}
                            <Form.Control 
                                type="text"
                                value={currencies.find(c => c.id === formData.currency)?.code}
                                disabled
                                readOnly
                            />
                        </Col>

                        <Col xs={12}>
                            <Form.Label className="small mb-1">Reference</Form.Label>
                            <Form.Control as="textarea" name="reference" value={formData.reference} onChange={handleChange} placeholder="e.g., INV-2024-001" disabled={busy} />
                        </Col>

                        <Col xs={12}>
                            <Form.Label className="small mb-1">Narration</Form.Label>
                            <Form.Control as="textarea" rows={2} name="narration" value={formData.narration} onChange={handleChange} placeholder="Description or notes…" disabled={busy} />
                        </Col>

                        {/* COA fields — only for multi-COA companies */}
                        {coaConfig && (
                            <>
                                <Col xs={12}><hr className="my-1" /></Col>
                                <Col xs={12}>
                                    <p className="small fw-semibold mb-1 d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:layers-broken" /> Chart of Accounts Context
                                    </p>
                                    <p className="small text-muted mb-2">This company uses a multiple COA structure. Provide context information below.</p>
                                </Col>
                                <Col xs={4}>
                                    <UniversalSearchableDropdown
                                        label={<Form.Label className="small mb-1">Entity Type <Req /></Form.Label>}
                                        name="coa_entity_type"
                                        options={coaConfig}
                                        value={formData.coa_entity_type}
                                        onChange={handleChange}
                                        required disabled={busy}
                                        placeholder="Select entity type"
                                    />
                                </Col>
                                <Col xs={4}>
                                    <UniversalSearchableDropdown
                                        label={<Form.Label className="small mb-1">Entity Name <Req /></Form.Label>}
                                        name="coa_entity_id"
                                        options={entityTypeIds}
                                        value={formData.coa_entity_id}
                                        onChange={handleChange}
                                        required
                                        disabled={busy || !formData.coa_entity_type}
                                        placeholder={formData.coa_entity_type ? "Select entity name" : "First select an entity type"}
                                    />
                                </Col>
                                <Col xs={4}>
                                    <Form.Label className="small mb-1">Reference ID <Req /></Form.Label>
                                    <Form.Control name="reference_id" value={formData.reference_id || ""} onChange={handleChange} required placeholder="Reference identifier" disabled={busy} />
                                </Col>
                            </>
                        )}

                        <Col xs={12} className="d-flex justify-content-end gap-2 mt-1">
                            <Button variant="outline-secondary" size="sm" type="button" onClick={cancelEditing} disabled={busy}>
                                <IconifyIcon icon="solar:close-circle-broken" className="" /> Cancel
                            </Button>
                            <Button variant="primary" size="sm" type="submit" disabled={busy}>
                                {submitting
                                    ? <><Spinner size="sm" animation="border" className="" /> Saving…</>
                                    : <><IconifyIcon icon="solar:diskette-broken" className="" /> Save Changes</>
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