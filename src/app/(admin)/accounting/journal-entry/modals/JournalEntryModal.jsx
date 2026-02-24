import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { utilsApi } from '../utils/journalApi';
import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

const JournalEntryModal = ({
    show, mode, entry, onHide, onSave, submitting, error
}) => {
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
        reference_id: ''
    });

    const [companies, setCompanies] = useState([]);
    const [journals, setJournals] = useState([]);
    const [periods, setPeriods] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [companyDataLoading, setCompanyDataLoading] = useState(false);
    const [coaConfig, setCoaConfig] = useState(null);
    const [showCoaFields, setShowCoaFields] = useState(false);

    // Fetch initial data (companies only) when modal opens
    useEffect(() => {
        if (show) {
            fetchInitialData();
        }
    }, [show]);

    // Populate form when editing or viewing
    useEffect(() => {
        if (entry && mode !== 'create' && show) {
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
                reference_id: entry.reference_id || ''
            });

            // Fetch company-specific data for edit/view mode
            if (entry.company) {
                fetchCompanyData(entry.company);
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
                reference_id: ''
            });
            // Clear company-specific data
            setJournals([]);
            setPeriods([]);
            setCurrencies([]);
        }
    }, [entry, mode, show]);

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

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const utilsData = await utilsApi.getJournalUtils();
            setCompanies(utilsData.companies || []);
        } catch (error) {
            console.error('Error fetching initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanyData = async (companyId) => {
        if (!companyId) return;

        setCompanyDataLoading(true);
        try {
            // Fetch company-specific data with company_id parameter
            const utilsData = await utilsApi.getCompanyCurrencies(companyId);

            // Extract company-specific journals (filter by company field)
            const companyJournals = (utilsData.company_journals || []).filter(
                journal => journal.company === companyId
            );

            // Extract company-specific periods (flatten nested structure)
            let companyPeriods = [];
            if (utilsData.company_fiscal_period && Array.isArray(utilsData.company_fiscal_period)) {
                utilsData.company_fiscal_period.forEach(periodGroup => {
                    // Each periodGroup is an object with fiscal year range as key
                    Object.values(periodGroup).forEach(periodArray => {
                        if (Array.isArray(periodArray)) {
                            companyPeriods = [...companyPeriods, ...periodArray];
                        }
                    });
                });
            }

            // Extract company-specific currencies (filter by company field)
            const companyCurrencies = (utilsData.company_currency || []).filter(
                currency => currency.company === companyId
            );

            setJournals(companyJournals);
            setPeriods(companyPeriods);
            setCurrencies(companyCurrencies);

            // Fetch COA config for the company
            await fetchCoaConfig(companyId);
        } catch (error) {
            console.error('Error fetching company data:', error);
        } finally {
            setCompanyDataLoading(false);
        }
    };

    const fetchCoaConfig = async (companyId) => {
        try {
            const token = secureTokenManager.getToken('access_token');
            const response = await fetch(
                `${ERP_BASE_URL}/api/accounting/configuration/fetch-accounting-configs/?company_id=${companyId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            if (response.ok) {
                const configs = await response.json();
                if (configs && configs.length > 0) {
                    const config = configs[0];
                    setCoaConfig(config);
                    setShowCoaFields(config.coa_type === 'MULTIPLE');
                }
            }
        } catch (error) {
            console.error('Error fetching COA config:', error);
        }
    };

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

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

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
            fetchCompanyData(value);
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
        };

        // Add optional fields
        if (formData.external_id) {
            submitData.external_id = formData.external_id;
        }

        // Add COA fields if applicable
        if (showCoaFields) {
            submitData.coa_entity_type = formData.coa_entity_type;
            submitData.coa_entity_id = formData.coa_entity_id;
            submitData.reference_id = formData.reference_id;
        }

        onSave(submitData);
    };

    const isReadOnly = mode === 'view';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' :
                            mode === 'edit' ? 'solar:pen-2-broken' : 'solar:eye-broken'}
                        className="me-2"
                    />
                    {mode === 'create' ? 'Create Journal Entry' :
                        mode === 'edit' ? 'Edit Journal Entry' : 'View Journal Entry'}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}

                    {loading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading companies...
                        </Alert>
                    )}

                    {companyDataLoading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading company data...
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="company"
                                    value={formData.company}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || loading}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.company_name}
                                        </option>
                                    ))}
                                </Form.Select>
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
                                    Journal <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="journal"
                                    value={formData.journal}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || !formData.company || companyDataLoading}
                                >
                                    <option value="">
                                        {!formData.company ? 'Select company first' : 'Select Journal'}
                                    </option>
                                    {journals.map(journal => (
                                        <option key={journal.id} value={journal.id}>
                                            {journal.code} - {journal.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleChange}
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
                                <Form.Select
                                    name="period"
                                    value={formData.period}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || !formData.company || companyDataLoading}
                                >
                                    <option value="">
                                        {!formData.company ? 'Select company first' : 'Select Period'}
                                    </option>
                                    {periods.map(period => (
                                        <option key={period.id} value={period.id}>
                                            {period.name} ({formatDate(period.start_date)} - {formatDate(period.end_date)})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || !formData.company || companyDataLoading}
                                >
                                    <option value="">
                                        {!formData.company ? 'Select company first' : 'Select Currency'}
                                    </option>
                                    {currencies.map(currency => (
                                        <option key={currency.id} value={currency.id}>
                                            {currency.code} - {currency.name}
                                        </option>
                                    ))}
                                </Form.Select>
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
                                    onChange={handleChange}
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
                                    onChange={handleChange}
                                    disabled={isReadOnly}
                                    placeholder="Enter description or notes for this entry..."
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>External ID</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="external_id"
                                    value={formData.external_id}
                                    onChange={handleChange}
                                    disabled={isReadOnly}
                                    placeholder="Optional external reference ID"
                                />
                                <Form.Text className="text-muted">
                                    Reference ID from external system (optional)
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* COA Context Fields - Only for MULTIPLE COA */}
                    {showCoaFields && (
                        <>
                            <hr />
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:layers-broken" className="me-2" />
                                Chart of Accounts Context
                            </h6>
                            <Alert variant="info" className="mb-3">
                                <small>
                                    This company uses multiple COA structure. Please provide COA context information.
                                </small>
                            </Alert>

                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Entity Type <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="coa_entity_type"
                                            value={formData.coa_entity_type}
                                            onChange={handleChange}
                                            required={showCoaFields}
                                            disabled={isReadOnly}
                                            placeholder="e.g., project, department"
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Entity ID <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="coa_entity_id"
                                            value={formData.coa_entity_id}
                                            onChange={handleChange}
                                            required={showCoaFields}
                                            disabled={isReadOnly}
                                            placeholder="Entity identifier"
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Reference ID <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="reference_id"
                                            value={formData.reference_id}
                                            onChange={handleChange}
                                            required={showCoaFields}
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
                                        <Alert variant="warning" className="mb-0">
                                            <small>
                                                <strong>Reversal of:</strong> {entry.reversal_of}
                                            </small>
                                        </Alert>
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
                            disabled={submitting || loading || companyDataLoading}
                        >
                            {submitting ? (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                    Save Entry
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