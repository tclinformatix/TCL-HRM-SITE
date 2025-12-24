import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const JournalLineModal = ({ show, mode, line, entry, onHide, onSave, submitting, error }) => {
    const [formData, setFormData] = useState({
        account: '',
        cost_center: '',
        description: '',
        debit: '0.00',
        credit: '0.00'
    });

    const [accounts, setAccounts] = useState([]);
    const [costCenters, setCostCenters] = useState([]);
    const [loading, setLoading] = useState(false);
    const [validationError, setValidationError] = useState('');

    // Fetch dropdown data when modal opens
    useEffect(() => {
        if (show && entry) {
            fetchDropdownData();
        }
    }, [show, entry]);

    // Populate form when editing
    useEffect(() => {
        if (line && mode === 'edit') {
            setFormData({
                account: line.account || '',
                cost_center: line.cost_center || '',
                description: line.description || '',
                debit: line.debit ? parseFloat(line.debit).toFixed(2) : '0.00',
                credit: line.credit ? parseFloat(line.credit).toFixed(2) : '0.00'
            });
        } else if (mode === 'create') {
            setFormData({
                account: '',
                cost_center: '',
                description: '',
                debit: '0.00',
                credit: '0.00'
            });
        }
        setValidationError('');
    }, [line, mode, show]);

    const fetchDropdownData = async () => {
        setLoading(true);
        try {
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            };

            // Fetch accounts
            const accountsResponse = await fetch(
                `${ERP_BASE_URL}/api/accounting/account/fetch-accounts/`,
                { headers }
            );

            if (accountsResponse.ok) {
                const accountsData = await accountsResponse.json();
                setAccounts(accountsData);
            }

            // Fetch cost centers from utils endpoint
            try {
                const utilsResponse = await fetch(
                    `${ERP_BASE_URL}/api/accounting/accounting-utils/journal/utils/`,
                    { headers }
                );

                if (utilsResponse.ok) {
                    const utilsData = await utilsResponse.json();
                    setCostCenters(utilsData.cost_centers || []);
                }
            } catch (err) {
                // Cost centers might not be available in utils
                console.log('Cost centers not available');
                setCostCenters([]);
            }

        } catch (error) {
            console.error('Error fetching dropdown data:', error);
        } finally {
            setLoading(false);
        }
    };

    const validateAmounts = (debit, credit) => {
        const debitValue = parseFloat(debit) || 0;
        const creditValue = parseFloat(credit) || 0;

        if (debitValue < 0 || creditValue < 0) {
            return 'Debit and credit amounts cannot be negative.';
        }

        if (debitValue > 0 && creditValue > 0) {
            return 'A line cannot have both debit and credit amounts. Please enter only one.';
        }

        if (debitValue === 0 && creditValue === 0) {
            return 'Either debit or credit amount must be provided.';
        }

        return '';
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validate amounts
        const error = validateAmounts(formData.debit, formData.credit);
        if (error) {
            setValidationError(error);
            return;
        }

        // Prepare data for API
        const submitData = {
            account: formData.account,
            description: formData.description,
            debit: parseFloat(formData.debit) || 0,
            credit: parseFloat(formData.credit) || 0
        };

        // Add cost_center if provided
        if (formData.cost_center) {
            submitData.cost_center = formData.cost_center;
        }

        // Add journal_entry_id for create mode
        if (mode === 'create' && entry) {
            submitData.journal_entry = entry.id;
        }

        onSave(submitData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setValidationError('');
    };

    const handleAmountChange = (e) => {
        const { name, value } = e.target;

        // Allow only numbers and decimal point
        if (value && !/^\d*\.?\d{0,2}$/.test(value)) {
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));

        // If entering debit, clear credit and vice versa
        if (name === 'debit' && parseFloat(value) > 0) {
            setFormData(prev => ({ ...prev, credit: '0.00' }));
        } else if (name === 'credit' && parseFloat(value) > 0) {
            setFormData(prev => ({ ...prev, debit: '0.00' }));
        }

        setValidationError('');
    };

    const handleAmountBlur = (e) => {
        const { name, value } = e.target;
        const numValue = parseFloat(value) || 0;
        setFormData(prev => ({ ...prev, [name]: numValue.toFixed(2) }));
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-2-broken'}
                        className="me-2"
                    />
                    {mode === 'create' ? 'Add Journal Line' : 'Edit Journal Line'}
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

                    {validationError && (
                        <Alert variant="warning" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {validationError}
                        </Alert>
                    )}

                    {loading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading accounts...
                        </Alert>
                    )}

                    {entry && (
                        <Alert variant="info" className="mb-3">
                            <small>
                                <strong>Entry:</strong> {entry.doc_no || 'DRAFT'} |
                                <strong className="ms-2">Journal:</strong> {entry.journal_name || entry.journal_code}
                            </small>
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="account"
                                    value={formData.account}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Account</option>
                                    {accounts.map(account => (
                                        <option key={account.id} value={account.id}>
                                            {account.code} - {account.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {costCenters.length > 0 && (
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Cost Center</Form.Label>
                                    <Form.Select
                                        name="cost_center"
                                        value={formData.cost_center}
                                        onChange={handleChange}
                                    >
                                        <option value="">None (Optional)</option>
                                        {costCenters.map(cc => (
                                            <option key={cc.id} value={cc.id}>
                                                {cc.code} - {cc.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        Optional field for cost tracking
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Description <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter line description"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Debit Amount
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    name="debit"
                                    value={formData.debit}
                                    onChange={handleAmountChange}
                                    onBlur={handleAmountBlur}
                                    placeholder="0.00"
                                    className="text-end"
                                />
                                <Form.Text className="text-muted">
                                    Enter debit OR credit, not both
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Credit Amount
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    name="credit"
                                    value={formData.credit}
                                    onChange={handleAmountChange}
                                    onBlur={handleAmountBlur}
                                    placeholder="0.00"
                                    className="text-end"
                                />
                                <Form.Text className="text-muted">
                                    Enter debit OR credit, not both
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Alert variant="warning" className="mb-0">
                        <small>
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <strong>Important:</strong> A journal line must have EITHER a debit OR a credit amount, but not both.
                            The amounts cannot be negative.
                        </small>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button variant="primary" type="submit" disabled={submitting || loading}>
                        {submitting ? (
                            <>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                {mode === 'create' ? 'Add Line' : 'Update Line'}
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default JournalLineModal;