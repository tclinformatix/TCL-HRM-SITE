import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { journalApi } from '../utils/journalApi';

const JournalEntryModal = ({
    show, mode, entry, onHide, onSave, submitting, error,
    preselectedJournal, preselectedCompany, journals: availableJournals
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
    const [allJournals, setAllJournals] = useState([]);
    const [periods, setPeriods] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [coaConfig, setCoaConfig] = useState(null);
    const [showCoaFields, setShowCoaFields] = useState(false);

    // Fetch initial data when modal opens
    useEffect(() => {
        if (show) {
            fetchDropdownData();
        }
    }, [show]);

    useEffect(() => {
        if (show && availableJournals) {
            setJournals(availableJournals);
        }
    }, [show, availableJournals]);

    // Populate form when editing or viewing
    useEffect(() => {
        if (entry && mode !== 'create') {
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
        } else if (mode === 'create') {
            setFormData({
                company: preselectedCompany || '',
                journal: preselectedJournal || '',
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
        }
    }, [entry, mode, show, preselectedJournal, preselectedCompany]);

    // Filter journals when company changes
    useEffect(() => {
        if (formData.company && allJournals.length > 0) {
            const filtered = allJournals.filter(j => j.company === formData.company);
            setJournals(filtered);

            // Reset journal if it doesn't belong to selected company
            if (formData.journal) {
                const journalBelongsToCompany = filtered.some(j => j.id === formData.journal);
                if (!journalBelongsToCompany) {
                    setFormData(prev => ({ ...prev, journal: '', currency: '' }));
                }
            }
        } else {
            setJournals([]);
        }
    }, [formData.company, allJournals]);

    // Set currency when journal changes
    useEffect(() => {
        if (formData.journal && allJournals.length > 0) {
            const selectedJournal = allJournals.find(j => j.id === formData.journal);
            if (selectedJournal && selectedJournal.default_currency) {
                setFormData(prev => ({ ...prev, currency: selectedJournal.default_currency }));
            }
        }
    }, [formData.journal, allJournals]);

    // Auto-select period when date changes
    useEffect(() => {
        if (formData.date && formData.company) {
            findPeriodForDate(formData.date, formData.company);
        }
    }, [formData.date, formData.company]);

    const fetchDropdownData = async () => {
        setLoading(true);
        try {
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            };

            // Fetch utilities (companies, currencies, periods)
            const utilsResponse = await fetch(`${ERP_BASE_URL}/api/accounting/accounting-utils/journal/utils/`, {
                headers
            });

            if (utilsResponse.ok) {
                const utilsData = await utilsResponse.json();
                setCompanies(utilsData.companies || []);
                setCurrencies(utilsData.currencies || []);
                setPeriods(utilsData.fiscal_periods || []);
            }

            // Fetch all journals
            const journalsData = await journalApi.getAll();
            setAllJournals(journalsData);

        } catch (error) {
            console.error('Error fetching dropdown data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchJournalsForCompany = async (companyId) => {
        try {
            const filtered = allJournals.filter(j => j.company === companyId);
            setJournals(filtered);
        } catch (error) {
            console.error('Error filtering journals:', error);
        }
    };

    const fetchCoaConfig = async (companyId) => {
        try {
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            };

            const response = await fetch(
                `${ERP_BASE_URL}/api/accounting/configuration/fetch-accounting-configs/?company_id=${companyId}`,
                { headers }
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

    const findPeriodForDate = async (date, companyId) => {
        try {
            // Find period where date falls between start_date and end_date and status is OPEN
            const matchingPeriod = periods.find(p =>
                p.start_date <= date &&
                p.end_date >= date &&
                p.status === 'OPEN' &&
                p.company === companyId
            );

            if (matchingPeriod) {
                setFormData(prev => ({ ...prev, period: matchingPeriod.id }));
            } else {
                setFormData(prev => ({ ...prev, period: '' }));
            }
        } catch (error) {
            console.error('Error finding period:', error);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Prepare data based on COA config
        const submitData = { ...formData };

        // Backend will clear COA fields for SINGLE type, but we can do it here too
        if (coaConfig && coaConfig.coa_type === 'SINGLE') {
            submitData.coa_entity_type = '';
            submitData.coa_entity_id = '';
            submitData.reference_id = '';
        }

        // Remove empty external_id if not provided
        if (!submitData.external_id) {
            delete submitData.external_id;
        }

        onSave(submitData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Special handling for company change
        if (name === 'company' && value) {
            fetchJournalsForCompany(value);
            fetchCoaConfig(value);
            setFormData(prev => ({ ...prev, journal: '', currency: '', period: '' }));
        }
    };

    const isReadOnly = mode === 'view';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' : mode === 'edit' ? 'solar:pen-2-broken' : 'solar:eye-broken'}
                        className="me-2"
                    />
                    {mode === 'create' && 'Create Journal Entry'}
                    {mode === 'edit' && 'Edit Journal Entry'}
                    {mode === 'view' && 'View Journal Entry Details'}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}

                    {loading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading data...
                        </Alert>
                    )}

                    {/* Basic Information */}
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
                                    disabled={isReadOnly || mode === 'edit' || !!preselectedCompany}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                {(mode === 'edit' || preselectedCompany) && (
                                    <Form.Text className="text-muted">
                                        Company cannot be changed
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Journal <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="journal"
                                    value={formData.journal}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || !formData.company}
                                >
                                    <option value="">Select Journal</option>
                                    {journals.map(journal => (
                                        <option key={journal.id} value={journal.id}>
                                            {journal.code} - {journal.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                {!formData.company && (
                                    <Form.Text className="text-muted">
                                        Select a company first
                                    </Form.Text>
                                )}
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
                                    Fiscal Period <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="period"
                                    value={formData.period}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                >
                                    <option value="">Select Period</option>
                                    {periods
                                        .filter(p => p.company === formData.company)
                                        .map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.name || `${period.start_date} to ${period.end_date}`}
                                                {period.status === 'OPEN' ? ' (Open)' : ` (${period.status})`}
                                            </option>
                                        ))
                                    }
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Auto-selected based on date
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Currency <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                >
                                    <option value="">Select Currency</option>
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
                        <Button variant="primary" type="submit" disabled={submitting || loading}>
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