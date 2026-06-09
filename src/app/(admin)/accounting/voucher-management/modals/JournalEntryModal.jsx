import { useState, useEffect, useMemo } from 'react';
import { toOpt } from '../utils/helper';
import { Modal, Button, Form, Row, Col, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import formatDate from '@/utils/formatDate';
import { useCompanyFormData } from '../utils/useCompanyFormData';
import { journalEntryApi } from '../utils/journalApi';

const JournalEntryModal = ({
    show, mode, entry, onHide, onSave, submitting, error, companies, selectedComp, companiesLoading = false
}) => {

    const [nextCode, setNextCode] = useState('');
    const [formData, setFormData] = useState({
        company: '',
        journal: '',
        date: '',
        period: '',
        currency: '',
        reference: '',
        narration: '',
        external_id: '',
        coa_entity_type: '',
        coa_entity_id: '',
        coa_entity_name: '',
        reference_id: ''
    });

    const {
        journals, periods, currencies, coaConfig,
        loading: companyDataLoading,
        entityTypeIds,
        handleCoaConfigChange,
        load: loadCompanyData,
        reset: resetCompanyData,
    } = useCompanyFormData();  // no showAlert here — modal swallows company errors silently already


    // Populate form when editing or viewing
    useEffect(() => {
        setNextCode('')
        if (entry && mode !== 'create' && show) {
            setNextCode(entry.doc_no)
            setFormData({
                company: entry.company || '',
                journal: entry.journal || '',
                date: entry.date || '',
                period: entry.period || '',
                currency: entry.currency || '',
                reference: entry.reference || '',
                narration: entry.narration || '',
                external_id: entry.external_id || '',
                coa_entity_type: entry.coa_entity_type || '',
                coa_entity_id: entry.coa_entity_id || '',
                coa_entity_name: entry.coa_entity_name || '',
                reference_id: entry.reference_id || ''
            });

            // Fetch company-specific data for edit/view mode
            if (entry.company) {
                loadCompanyData(entry.company);
            }
        } else if (mode === 'create' && show) {
            setFormData({
                company: '',
                journal: '',
                date: new Date().toISOString().split('T')[0],
                period: '',
                currency: '',
                reference: '',
                narration: '',
                external_id: '',
                coa_entity_type: '',
                coa_entity_id: '',
                coa_entity_name: '',
                reference_id: ''
            });
            // Clear company-specific data
            //resetCompanyData();
            handleChange("company", selectedComp)
        }
    }, [entry, mode, show]);

    useEffect(()=>{
        if(error) window.scrollTo({ top: 0, behavior: 'smooth' });
    },[error])

    // Auto-select period when date changes
    useEffect(() => {
        if (formData.date && formData.company && periods.length > 0) {
            findPeriodForDate(formData.date);
        }
    }, [formData.date, periods]);

    // Set currency when journal changes
    useEffect(() => {
        if (formData.journal && journals.length > 0) {
            const selectedJournal = journals.find(j => j.id === formData.journal);
            if (selectedJournal && selectedJournal.default_currency) {
                setFormData(prev => ({ ...prev, currency: selectedJournal.default_currency }));
            }
        }
    }, [formData.journal, journals]);

    useEffect(() => {
        if (mode != 'create') return;
        if ( !formData.journal || !formData.date) {
            setNextCode('');
            return;
        }

        let cancelled = false; // prevent stale state updates if deps change mid-flight

        const fetchNextCode = async () => {
            try {
                const next = await journalEntryApi.getNextVouCode(formData.journal, formData.date);
                if (!cancelled) {
                    setNextCode(next || ''); // if API returns null/undefined, reset to empty string
                }
            } catch {
                if (!cancelled) setNextCode('');
            }
        };
        fetchNextCode();
        return () => { cancelled = true; }; // cleanup on re-render or unmount
    }, [formData.date, formData.journal, mode]);

    const findPeriodForDate = (dateStr) => {
        if (!dateStr || periods.length === 0) return;

        const entryDate = new Date(dateStr);
        const matchingPeriod = periods.find(period => {
            const startDate = new Date(period.start_date);
            const endDate = new Date(period.end_date);
            return entryDate >= startDate && entryDate <= endDate;
        });

        if (matchingPeriod) {
            setFormData(prev => ({ ...prev, period: matchingPeriod.id }));
        }
    };

    const handleChange = async (name, value) => {
        //const { name, value } = e.target;

        setFormData(prev => {
            if( name === 'coa_entity_id' ){
                const selectedOption = entityTypeIds.find(opt => opt.value === value);
                return { ...prev, [name]: value, coa_entity_name: selectedOption ? selectedOption.label : "" };
            }
            else return { ...prev, [name]: value };
        });
        
        if( name === 'coa_entity_type' && value !== "" )
            handleCoaConfigChange(value);

        // When company changes, fetch company-specific data
        if (name === 'company' && value) {
            // Clear dependent fields
            setFormData(prev => ({
                ...prev,
                company: value,
                journal: '',
                period: '',
                currency: ''
            }));
            loadCompanyData(value);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const submitData = {
            company: formData.company,
            journal: formData.journal,
            date: formData.date,
            period: formData.period,
            currency: formData.currency,
            reference: formData.reference || '',
            narration: formData.narration || '',
            reference_id: formData.reference_id || '',
        };

        // Add optional fields
        if (formData.external_id) {
            submitData.external_id = formData.external_id;
        }

        // Add COA fields if applicable
        if (coaConfig) {
            submitData.coa_entity_type = formData.coa_entity_type;
            submitData.coa_entity_id = formData.coa_entity_id;
        }

        onSave(submitData);
    };

    const companyOptions  = useMemo(() => toOpt(companies,  c => c.id,         c => c.company_name),              [companies]);
    const journalOptions  = useMemo(() => toOpt(journals,   j => j.id,         j => `${j.code} - ${j.name}`),     [journals]);
    const periodOptions   = useMemo(() => toOpt(periods,    p => p.id,         p => `${p.name} (${formatDate(p.start_date)} - ${formatDate(p.end_date)})`), [periods]);
    const currencyOptions = useMemo(() => toOpt(currencies, c => c.id,         c => `${c.code} - ${c.name}`),     [currencies]);

    const isReadOnly = mode === 'view';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static" enforceFocus={false}>
            <Modal.Header closeButton className="d-flex align-items-center">
                <Modal.Title className="d-flex align-items-center flex-grow-1">
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' :
                            mode === 'edit'   ? 'solar:pen-2-broken'      : 'solar:eye-broken'}
                        className="me-2"
                    />
                    {mode === 'create' ? 'Create Voucher' :
                    mode === 'edit'   ? 'Edit Voucher'   : 'View Voucher'}
                </Modal.Title>

                {nextCode && (
                    <span className="text-body fw-bold me-2">
                        {nextCode}
                    </span>
                )}
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {companiesLoading && (
                        <div className="d-flex align-items-center gap-2 mb-3 text-info fs-14">
                            <Spinner animation="border" size="sm" />
                            <span>Loading companies...</span>
                        </div>
                    )}

                    {companyDataLoading && (
                        <div className="d-flex align-items-center gap-2 mb-3 text-info fs-14">
                            <Spinner animation="border" size="sm" />
                            <span>Loading company data...</span>
                        </div>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    name="company"
                                    options={companyOptions}
                                    value={formData.company}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    placeholder="Select Company"
                                    required
                                    disabled={isReadOnly || companiesLoading || mode === 'edit'}
                                    showIcon={false}
                                />
                                {mode === 'create' && (
                                    <Form.Text className="text-muted">
                                        Select a company to load journals, periods, and currencies
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Voucher Type <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    name="journal"
                                    options={journalOptions}
                                    value={formData.journal}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    placeholder={!formData.company ? 'Select company first' : 'Select Voucher Type'}
                                    required
                                    disabled={isReadOnly || !formData.company || companyDataLoading || mode === 'edit'}
                                    showIcon={false}
                                />
                            </Form.Group>
                        </Col>

                        <div className="alert-info-custom p-2 rounded bg-light border text-muted mb-3 d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-16" />
                            <small>
                                Date must be within the selected period.
                            </small>
                        </div>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    required
                                    disabled={isReadOnly}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Period <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    name="period"
                                    options={periodOptions}
                                    value={formData.period}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    placeholder={!formData.company ? 'Select company first' : 'Select Period'}
                                    required
                                    disabled={isReadOnly || !formData.company || companyDataLoading}
                                    showIcon={false}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    name="currency"
                                    options={currencyOptions}
                                    value={formData.currency}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    placeholder={!formData.company ? 'Select company first' : 'Select Currency'}
                                    required
                                    disabled   // always disabled — auto-set from journal
                                    showIcon={false}
                                />
                                <Form.Text className="text-muted">
                                    Auto-set from journal
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Reference</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="reference"
                                    value={formData.reference}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    disabled={isReadOnly}
                                    placeholder="e.g., INV-2024-001"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Narration</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="narration"
                                    value={formData.narration}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    disabled={isReadOnly}
                                    placeholder="Enter description or notes for this entry..."
                                />
                            </Form.Group>
                        </Col>

                        {/* <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>External ID</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="external_id"
                                    value={formData.external_id}
                                    onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    disabled={isReadOnly}
                                    placeholder="Optional external reference ID"
                                />
                                <Form.Text className="text-muted">
                                    Reference ID from external system (optional)
                                </Form.Text>
                            </Form.Group>
                        </Col> */}
                    </Row>

                    {/* COA Context Fields - Only for MULTIPLE COA */}
                    {coaConfig && (
                        <>
                            <hr />
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:layers-broken" className="me-2" />
                                Chart of Accounts Context
                            </h6>
                            <div className="alert-info-custom p-2 rounded bg-light border text-muted mb-3 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-16" />
                                <small>
                                    This company uses multiple COA structure. Please provide COA context information.
                                </small>
                            </div>

                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <UniversalSearchableDropdown
                                            label="Entity Type"
                                            name="coa_entity_type"
                                            options={coaConfig || []}
                                            value={formData.coa_entity_type}
                                            onChange={(e) => handleChange(e.target.name, e.target.value)}
                                            required={!!coaConfig}
                                            disabled={isReadOnly}
                                            placeholder={entry?.coa_entity_type || "Select entity type"}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col xs={4}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            label={<><span className="small">Entity Type ID</span><span className="text-danger">*</span></>}
                                            name="coa_entity_id"
                                            options={entityTypeIds || []}
                                            value={formData.coa_entity_id}
                                            onChange={(e) => handleChange(e.target.name, e.target.value)}
                                            required
                                            disabled={isReadOnly}
                                            placeholder={formData.coa_entity_type ? "Select entity type ID" : "First select an entity type"}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Reference ID<span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="reference_id"
                                            value={formData.reference_id}
                                            onChange={(e) => handleChange(e.target.name, e.target.value)}
                                            required={coaConfig}
                                            disabled={isReadOnly}
                                            placeholder="Reference identifier"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </>
                    )}

                    {mode === 'view' && entry && (
                        <>
                            <hr />
                            <h6 className="mb-3">Entry Status</h6>
                            <Row>
                                <Col md={6}>
                                    <p className="mb-2">
                                        <strong>Document Number:</strong> {entry.doc_no || 'Not assigned yet'}
                                    </p>
                                    <p className="mb-2">
                                        <strong>Status:</strong>{' '}
                                        <span className={`badge bg-${entry.status === 'DRAFT' ? 'secondary' :
                                            entry.status === 'POSTED' ? 'success' : 'danger'
                                            }`}>
                                            {entry.status}
                                        </span>
                                    </p>
                                </Col>
                                {entry.reversal_of && (
                                    <Col md={6}>
                                        <div className="alert-warning-custom p-2 rounded bg-light border text-muted mb-0 d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:info-circle-broken" className="text-warning fs-16" />
                                            <small>
                                                <strong>Reversal of:</strong> {entry.reversal_of}
                                            </small>
                                        </div>
                                    </Col>
                                )}
                            </Row>
                        </>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        {mode === 'view' ? 'Close' : 'Cancel'}
                    </Button>
                    {mode !== 'view' && (
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={submitting || companiesLoading || companyDataLoading}
                        >
                            {submitting ? (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                    Save Voucher
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default JournalEntryModal;