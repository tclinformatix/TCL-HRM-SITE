import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { utilsApi } from '../utils/journalApi';

const JournalModal = ({
    show,
    mode,
    journal,
    onHide,
    onSave,
    submitting,
    error,
    preselectedCompany,
    companies = [],
    journalCategories = [],
    utilsLoading = false
}) => {
    const [formData, setFormData] = useState({
        company: '',
        name: '',
        code: '',
        type: 'General',
        default_currency: '',
        default_currency_name: '',
        sequence_prefix: ''
    });

    const [currencies, setCurrencies] = useState([]);
    const [loadingCurrencies, setLoadingCurrencies] = useState(false);

    // Populate form when editing or viewing
    useEffect(() => {
        if (!show) return;

        if (journal && mode !== 'create') {
            const categoryTitleCase = journal.category
                ? journal.category.charAt(0) + journal.category.slice(1).toLowerCase()
                : 'General';

            setFormData({
                company: journal.company || '',
                name: journal.name || '',
                code: journal.code || '',
                type: categoryTitleCase,
                default_currency: journal.default_currency || '',
                default_currency_name: journal.default_currency_name || '',
                sequence_prefix: journal.sequence_prefix || ''
            });

            // Only fetch currencies in edit mode, not view mode
            if (mode === 'edit' && journal.company) {
                fetchCompanyCurrencies(journal.company, journal.default_currency);
            }
        } else if (mode === 'create') {
            setFormData({
                company: preselectedCompany || '',
                name: '',
                code: '',
                type: 'General',
                default_currency: '',
                default_currency_name: '',
                sequence_prefix: ''
            });

            if (preselectedCompany) {
                fetchCompanyCurrencies(preselectedCompany);
            }
        }
    }, [journal, mode, show, preselectedCompany]);

    const fetchCompanyCurrencies = async (companyId, defaultCurrencyId = null) => {
        if (!companyId) {
            setCurrencies([]);
            return;
        }

        setLoadingCurrencies(true);
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            // Backend returns 'company_currency' array
            const currencyList = data.company_currency || data.currencies || data || [];
            setCurrencies(currencyList);

            // Set default currency if provided (for edit mode)
            if (defaultCurrencyId && currencyList.length > 0) {
                const matchingCurrency = currencyList.find(curr => curr.id === defaultCurrencyId);
                if (matchingCurrency) {
                    setFormData(prev => ({
                        ...prev,
                        default_currency: matchingCurrency.id,
                        default_currency_name: matchingCurrency.name
                    }));
                }
            }
        } catch (error) {
            console.error('Error fetching company currencies:', error);
            setCurrencies([]);
        } finally {
            setLoadingCurrencies(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const submitData = {
            company: formData.company,
            name: formData.name,
            category: formData.type.toUpperCase(),
            default_currency: formData.default_currency,
        };

        if (mode === 'edit') {
            delete submitData.code;
            delete submitData.sequence_prefix;
        }

        onSave(submitData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === 'default_currency') {
            // Find currency name when currency is selected
            const selected = currencies.find(c => c.id === parseInt(value));
            setFormData(prev => ({
                ...prev,
                default_currency: value,
                default_currency_name: selected ? selected.name : ''
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }

        // When company changes, fetch its currencies
        if (name === 'company' && mode === 'create') {
            setFormData(prev => ({
                ...prev,
                default_currency: '',
                default_currency_name: ''
            }));
            fetchCompanyCurrencies(value);
        }
    };

    const isReadOnly = mode === 'view';
    const isCurrencyDisabled = isReadOnly || !formData.company || loadingCurrencies;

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

                    {utilsLoading && (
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
                                            {company.company_name}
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
                                {mode === 'view' ? (
                                    <Form.Control
                                        type="text"
                                        value={formData.default_currency_name || 'N/A'}
                                        disabled
                                    />
                                ) : (
                                    <Form.Select
                                        name="default_currency"
                                        value={formData.default_currency}
                                        onChange={handleChange}
                                        required
                                        disabled={isCurrencyDisabled}
                                    >
                                        <option value="">
                                            {!formData.company
                                                ? 'Select company first'
                                                : loadingCurrencies
                                                    ? 'Loading currencies...'
                                                    : 'Select Currency'}
                                        </option>
                                        {currencies.map(currency => (
                                            <option key={currency.id} value={currency.id}>
                                                {currency.code} - {currency.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                )}
                                <Form.Text className="text-muted">
                                    {!formData.company && mode !== 'view' && 'Select a company to load currencies'}
                                    {formData.company && currencies.length === 0 && !loadingCurrencies && mode !== 'view' && 'No currencies found for this company'}
                                </Form.Text>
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
                                {!formData.company && ' Please select a company to enable currency selection.'}
                            </small>
                        </Alert>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        {mode === 'view' ? 'Close' : 'Cancel'}
                    </Button>
                    {mode !== 'view' && (
                        <Button variant="primary" type="submit" disabled={submitting || utilsLoading || loadingCurrencies}>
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