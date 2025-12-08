import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const JournalModal = ({ show, mode, journal, onHide, onSave, submitting, error, preselectedCompany }) => {
    const [formData, setFormData] = useState({
        company: '',
        name: '',
        code: '',
        type: 'General',
        default_currency_code: '',
        sequence_prefix: ''
    });
    const [journalCategories, setJournalCategories] = useState([]);

    const [companies, setCompanies] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [loading, setLoading] = useState(false);

    // Fetch companies and currencies when modal opens
    useEffect(() => {
        if (show) {
            fetchDropdownData();
        }
    }, [show]);

    // Populate form when editing or viewing
    useEffect(() => {
        if (journal && mode !== 'create') {
            setFormData({
                company: journal.company || '',
                name: journal.name || '',
                code: journal.code || '',
                type: journal.type || 'General',
                default_currency_code: journal.default_currency_code || '',
                sequence_prefix: journal.sequence_prefix || ''
            });
        } else if (mode === 'create') {
            setFormData({
                company: preselectedCompany || '',
                name: '',
                code: '',
                type: 'General',
                default_currency_code: '',
                sequence_prefix: ''
            });
        }
    }, [journal, mode, show, preselectedCompany]);

    const fetchDropdownData = async () => {
        setLoading(true);
        try {
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            };

            const response = await fetch(`${ERP_BASE_URL}/api/accounting/accounting-utils/journal/utils/`, {
                headers
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                setCurrencies(data.currencies || []);
                setJournalCategories(data.journal_categories || ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll']);
            }
        } catch (error) {
            console.error('Error fetching dropdown data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Prepare data - exclude read-only fields on edit
        const submitData = { ...formData };
        if (mode === 'edit') {
            delete submitData.code;
            delete submitData.sequence_prefix;
        }

        onSave(submitData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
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
                    {mode === 'create' && 'Create Journal'}
                    {mode === 'edit' && 'Edit Journal'}
                    {mode === 'view' && 'View Journal Details'}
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
                            Loading data...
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
                                    disabled={isReadOnly || mode === 'edit'}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Company cannot be changed after creation
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={mode === 'view' ? 6 : 12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Journal Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                    placeholder="e.g., General Journal, Sales Journal"
                                />
                            </Form.Group>
                        </Col>

                        {mode === 'view' && (
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Journal Code</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.code || 'Auto-generated'}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Auto-generated by system
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Journal Type <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                >
                                    {journalCategories.map(category => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Default Currency <span className="text-danger">*</span>
                                </Form.Label>
                                {currencies.length > 0 ? (
                                    <Form.Select
                                        name="default_currency_code"
                                        value={formData.default_currency_code}
                                        onChange={handleChange}
                                        required
                                        disabled={isReadOnly}
                                    >
                                        <option value="">Select Currency</option>
                                        {currencies.map(currency => (
                                            <option key={currency.id || currency.code} value={currency.code}>
                                                {currency.code} - {currency.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                ) : (
                                    <Form.Control
                                        type="text"
                                        name="default_currency_code"
                                        value={formData.default_currency_code}
                                        onChange={handleChange}
                                        required
                                        disabled={isReadOnly}
                                        placeholder="Enter currency code (e.g., USD, BDT)"
                                    />
                                )}
                            </Form.Group>
                        </Col>

                        {mode === 'view' && formData.sequence_prefix && (
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Sequence Prefix</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.sequence_prefix}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Used for document number generation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        )}
                    </Row>

                    {mode !== 'view' && (
                        <Alert variant="info" className="mb-0 mt-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <small>
                                <strong>Note:</strong> Journal code and sequence prefix are auto-generated by the system.
                            </small>
                        </Alert>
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
                                    Save Journal
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default JournalModal;