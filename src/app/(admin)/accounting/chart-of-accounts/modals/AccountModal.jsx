import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountApi } from '../utils/accountApi';


const AccountModal = ({
    show,
    mode,
    account,
    parentAccount,
    utilityData,
    companyId,
    onHide,
    onSave,
    submitting,
    error,
    uiPermissions,
    hasMotherCoa, // NEW: Pass whether mother_coa exists
    totalAccountCount, // NEW: Pass total account count (mother_coa.length + entity_coa count)
    prefilledEntityId = '' // NEW: Pre-filled entity ID when creating from entity COA section
}) => {
    // Form State
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        account_type: '',
        normal_balance: 'DEBIT',
        parent: '',
        description: '',
        is_active: true,
        company: '',
        coa_entity_type: '',
        coa_entity_id: '',
    });

    const [loadingCode, setLoadingCode] = useState(false);
    const [loadingEntityIds, setLoadingEntityIds] = useState(false);
    const [coaEntityIds, setCoaEntityIds] = useState([]);

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');

    // Check if COA type is multiple
    const isMultiCOA = utilityData?.coa_type === 'MULTIPLE';
    const coaEntityType = utilityData?.coa_entity_type; // e.g., "LOCATION"

    // NEW: Determine if entity fields should be shown
    const shouldShowEntityFields = () => {
        // If SINGLE COA type, never show entity fields
        if (!isMultiCOA) return false;

        // If viewing/editing an account with entity info, always show entity fields
        if ((mode === 'view' || mode === 'edit') && account?.coa_entity_id) return true;

        // If creating a child account
        if (mode === 'create' && parentAccount) {
            // If parent has entity info (entity_coa), show entity fields
            if (parentAccount.coa_entity_id) return true;
            // If parent has no entity info (mother_coa), hide entity fields
            return false;
        }

        // If editing, don't show if it has a parent and no entity info
        if (mode === 'edit' && account?.parent && !account?.coa_entity_id) return false;

        // If this is the first account (no mother_coa exists), don't show
        if (totalAccountCount === 0) return false;

        // If creating from Mother COA section button (special marker), don't show entity fields
        if (mode === 'create' && prefilledEntityId === 'MOTHER_COA') return false;

        // If pre-filled entity ID exists (creating from entity COA section), show entity fields
        if (mode === 'create' && prefilledEntityId && prefilledEntityId !== 'MOTHER_COA') return true;

        // If creating a root account and mother_coa exists (general button at top), show entity fields
        if (mode === 'create' && !parentAccount && hasMotherCoa && !prefilledEntityId) return true;

        return false;
    };

    const showEntityFields = shouldShowEntityFields();

    // Fetch COA Entity IDs when entity type changes
    useEffect(() => {
        const fetchCoaEntityIds = async () => {
            if (showEntityFields && coaEntityType && companyId) {
                try {
                    setLoadingEntityIds(true);
                    const data = await accountApi.getCoaEntityIds(companyId, coaEntityType);
                    // Ensure we always set an array
                    const entityList = Array.isArray(data?.data) ? data.data : [];
                    setCoaEntityIds(entityList);
                } catch (error) {
                    console.error('Failed to fetch COA entity IDs:', error);
                    setCoaEntityIds([]);
                } finally {
                    setLoadingEntityIds(false);
                }
            } else {
                setCoaEntityIds([]);
            }
        };

        fetchCoaEntityIds();
    }, [coaEntityType, showEntityFields, companyId]);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                // Fetch auto-generated code
                const fetchCode = async () => {
                    try {
                        setLoadingCode(true);
                        const parentId = parentAccount?.id || null;

                        // Determine entity fields based on context
                        let entityType = '';
                        let entityId = '';

                        if (parentAccount) {
                            // Child account - inherit from parent
                            entityType = parentAccount.coa_entity_type || '';
                            entityId = parentAccount.coa_entity_id || '';
                        } else if (prefilledEntityId && prefilledEntityId !== 'MOTHER_COA') {
                            // Creating from Entity COA section - use prefilled
                            entityType = coaEntityType || '';
                            entityId = prefilledEntityId;
                        } else if (prefilledEntityId === 'MOTHER_COA') {
                            // Creating from Mother COA section - no entity fields
                            entityType = '';
                            entityId = '';
                        } else if (isMultiCOA) {
                            entityType = coaEntityType || '';
                            entityId = '';
                        }
                        setFormData({
                            code: '',
                            name: '',
                            account_type: parentAccount?.account_type || '',
                            normal_balance: 'DEBIT',
                            parent: parentAccount?.id || '',
                            description: '',
                            is_active: true,
                            company: companyId || '',
                            coa_entity_type: entityType,
                            coa_entity_id: entityId,
                        });
                    } catch (error) {
                        console.error('Failed to fetch generated code:', error);

                        // Determine entity fields based on context
                        let entityType = '';
                        let entityId = '';

                        if (parentAccount) {
                            entityType = parentAccount.coa_entity_type || '';
                            entityId = parentAccount.coa_entity_id || '';
                        } else if (prefilledEntityId && prefilledEntityId !== 'MOTHER_COA') {
                            entityType = coaEntityType || '';
                            entityId = prefilledEntityId;
                        } else if (prefilledEntityId === 'MOTHER_COA') {
                            entityType = '';
                            entityId = '';
                        } else if (isMultiCOA) {
                            // For MULTIPLE COA, always set entity type even if fields are hidden
                            entityType = coaEntityType || '';
                            entityId = '';
                        }

                        setFormData({
                            code: '',
                            name: '',
                            account_type: parentAccount?.account_type || '',
                            normal_balance: 'DEBIT',
                            parent: parentAccount?.id || '',
                            description: '',
                            is_active: true,
                            company: companyId || '',
                            coa_entity_type: entityType,
                            coa_entity_id: entityId,
                        });
                    } finally {
                        setLoadingCode(false);
                    }
                };
                fetchCode();
            } else if (account) {
                setFormData({
                    code: account.code || '',
                    name: account.name || '',
                    account_type: account.account_type || '',
                    normal_balance: account.normal_balance || 'DEBIT',
                    parent: account.parent || '',
                    description: account.description || '',
                    is_active: account.is_active !== undefined ? account.is_active : true,
                    company: account.company || companyId || '',
                    coa_entity_type: account.coa_entity_type || '',
                    coa_entity_id: account.coa_entity_id || '',
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, account, parentAccount, companyId, coaEntityType, prefilledEntityId]);

    // Validation
    const validateForm = () => {
        const errors = {};

        // Only validate code if not in create mode
        if (mode !== 'create') {
            if (!formData.code.trim()) {
                errors.code = 'Account code is required';
            } else if (formData.code.length > 20) {
                errors.code = 'Code must be 20 characters or less';
            }
        }

        if (!formData.name.trim()) {
            errors.name = 'Account name is required';
        } else if (formData.name.length > 255) {
            errors.name = 'Name must be 255 characters or less';
        }

        if (!formData.account_type) {
            errors.account_type = 'Account type is required';
        }

        if (!formData.normal_balance) {
            errors.normal_balance = 'Balance type is required';
        }

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        // NEW: Only validate entity fields if they should be shown and not in view mode or inherited from parent
        if (showEntityFields && mode !== 'view' && !(mode === 'create' && parentAccount?.coa_entity_id)) {
            if (!formData.coa_entity_id) {
                errors.coa_entity_id = 'COA entity ID is required';
            }
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleChange = (field, value) => {
        setFormData(prev => {
            const newData = { ...prev, [field]: value };

            // Reset coa_entity_id when coa_entity_type changes
            if (field === 'coa_entity_type') {
                newData.coa_entity_id = '';
            }

            return newData;
        });

        // Clear validation error for this field
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        // NEW: Don't send entity fields if they're not shown
        const submitData = { ...formData };
        if (!showEntityFields) {
            delete submitData.coa_entity_type;
            delete submitData.coa_entity_id;
        }

        await onSave(submitData);
    };

    const isReadOnly = mode === 'view';

    return (
        <Modal show={show} onHide={onHide} size="lg" backdrop="static" keyboard={false}>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <div className="d-flex align-items-center">
                            <IconifyIcon
                                icon={
                                    mode === 'create' ? 'solar:add-square-broken' :
                                        mode === 'edit' ? 'solar:pen-2-broken' :
                                            'solar:eye-broken'
                                }
                                className="me-2"
                            />
                            {mode === 'create' ? 'Create New Account' :
                                mode === 'edit' ? 'Edit Account' :
                                    'View Account Details'}
                        </div>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    {/* Error Alert */}
                    {(error || modalError) && (
                        <Alert variant="danger" onClose={() => setModalError('')} dismissible>
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            {error || modalError}
                        </Alert>
                    )}

                    {/* Parent Account Info */}
                    {parentAccount && (
                        <Alert variant="info" className="mb-3">
                            <div className="d-flex align-items-start">
                                <IconifyIcon icon="solar:folder-bold-duotone" className="me-2 mt-1" />
                                <div>
                                    <strong>Parent Account:</strong> {parentAccount.code} - {parentAccount.name}
                                    <div className="small text-muted mt-1">
                                        This account will be created as a child of the parent account
                                    </div>
                                </div>
                            </div>
                        </Alert>
                    )}

                    {/* Loading Code */}
                    {loadingCode && (
                        <Alert variant="info">
                            <Spinner animation="border" size="sm" className="me-2" />
                            Loading account information...
                        </Alert>
                    )}

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Code <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., 1000, 1100, 1110"
                                    value={formData.code}
                                    onChange={(e) => handleChange('code', e.target.value)}
                                    isInvalid={!!validationErrors.code}
                                    disabled={isReadOnly || mode === 'create' || (mode === 'edit' && !uiPermissions.canEditAccountCode)}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.code}
                                </Form.Control.Feedback>
                                {mode === 'create' && (
                                    <Form.Text className="text-muted">
                                        Code will be auto-generated on save
                                    </Form.Text>
                                )}
                                {mode === 'edit' && !uiPermissions.canEditAccountCode && (
                                    <Form.Text className="text-warning">
                                        <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />
                                        You don&apos;t have permission to edit account code
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., Cash, Bank Account, Sales Revenue"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    isInvalid={!!validationErrors.name}
                                    disabled={isReadOnly}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Type <span className="text-danger">*</span>
                                </Form.Label>
                                {mode === 'edit' || isReadOnly || (parentAccount && parentAccount.account_type) ? (
                                    <Form.Control
                                        type="text"
                                        value={formData.account_type?.toUpperCase() || ''}
                                        disabled
                                        readOnly
                                    />
                                ) : (
                                    <Form.Select
                                        value={formData.account_type?.toUpperCase() || ''}
                                        onChange={(e) => handleChange('account_type', e.target.value)}
                                        isInvalid={!!validationErrors.account_type}
                                        required
                                    >
                                        <option value="">Select Type</option>
                                        {utilityData?.account_types?.map((type) => (
                                            <option key={type} value={type.toUpperCase()}>
                                                {type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                )}
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.account_type}
                                </Form.Control.Feedback>
                                {parentAccount && parentAccount.account_type && (
                                    <Form.Text className="text-muted">
                                        Inherited from parent account (cannot be changed)
                                    </Form.Text>
                                )}
                                {mode === 'edit' && (
                                    <Form.Text className="text-warning">
                                        <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1" />
                                        You don&apos;t have permission to edit account type
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Balance Type <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.normal_balance}
                                    onChange={(e) => handleChange('normal_balance', e.target.value)}
                                    isInvalid={!!validationErrors.normal_balance}
                                    disabled={isReadOnly}
                                    required
                                >
                                    <option value="DEBIT">Debit</option>
                                    <option value="CREDIT">Credit</option>
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.normal_balance}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* COA Entity Fields - Only show based on conditions */}
                    {showEntityFields && (
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        COA Entity Type
                                    </Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={coaEntityType || 'N/A'}
                                        disabled
                                        readOnly
                                    />
                                    <Form.Text className="text-muted">
                                        Entity type: {coaEntityType}
                                    </Form.Text>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {coaEntityType} {mode === 'create' && !parentAccount?.coa_entity_id && <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Select
                                        value={formData.coa_entity_id}
                                        onChange={(e) => handleChange('coa_entity_id', e.target.value)}
                                        isInvalid={!!validationErrors.coa_entity_id}
                                        disabled={
                                            isReadOnly ||
                                            loadingEntityIds ||
                                            (mode === 'view') ||
                                            (mode === 'edit' && account?.coa_entity_id) ||
                                            (mode === 'create' && parentAccount && parentAccount.coa_entity_id) || // Child of entity_coa
                                            (mode === 'create' && prefilledEntityId && prefilledEntityId !== 'MOTHER_COA')
                                        }
                                        required={mode === 'create' && !parentAccount?.coa_entity_id}
                                    >
                                        <option value="">
                                            {loadingEntityIds
                                                ? 'Loading...'
                                                : `Select ${coaEntityType}`}
                                        </option>
                                        {/* Show current entity if viewing/editing/creating child and not in the list yet */}
                                        {(mode === 'view' || mode === 'edit' || (mode === 'create' && parentAccount?.coa_entity_id)) &&
                                            formData.coa_entity_id &&
                                            !coaEntityIds.find(e => e.id === formData.coa_entity_id) && (
                                                <option value={formData.coa_entity_id}>
                                                    {account?.coa_entity_name || formData.coa_entity_id}
                                                </option>
                                            )}
                                        {Array.isArray(coaEntityIds) && coaEntityIds.map(entity => (
                                            <option key={entity.id} value={entity.id}>
                                                {entity.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {validationErrors.coa_entity_id}
                                    </Form.Control.Feedback>
                                    {mode === 'view' && (
                                        <Form.Text className="text-muted">
                                            Entity information is read-only
                                        </Form.Text>
                                    )}
                                    {mode === 'edit' && account?.coa_entity_id && (
                                        <Form.Text className="text-muted">
                                            Entity ID cannot be changed after creation
                                        </Form.Text>
                                    )}
                                    {mode === 'create' && parentAccount && parentAccount.coa_entity_id && (
                                        <Form.Text className="text-muted">
                                            Entity inherited from parent account
                                        </Form.Text>
                                    )}
                                    {mode === 'create' && prefilledEntityId && prefilledEntityId !== 'MOTHER_COA' && !parentAccount && (
                                        <Form.Text className="text-muted">
                                            Entity is pre-selected for this section
                                        </Form.Text>
                                    )}
                                    {loadingEntityIds && (
                                        <Form.Text className="text-muted">
                                            <Spinner animation="border" size="sm" className="me-1" />
                                            Loading...
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                    )}

                    {/* NEW: Info message when entity fields are hidden for multiple COA */}
                    {isMultiCOA && !showEntityFields && mode === 'create' && !parentAccount && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            {totalAccountCount === 0
                                ? "This will be the first account and will serve as the mother COA."
                                : prefilledEntityId === 'MOTHER_COA'
                                    ? "Creating a root account in the Mother COA section."
                                    : "This account will inherit entity information from its parent."}
                        </Alert>
                    )}

                    {/* Info message for entity_coa child account creation */}
                    {isMultiCOA && showEntityFields && mode === 'create' && parentAccount && parentAccount.coa_entity_id && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Creating a child account. Entity information is inherited from parent.
                        </Alert>
                    )}

                    {/* NEW: Info message when entity is pre-filled */}
                    {isMultiCOA && showEntityFields && mode === 'create' && prefilledEntityId && prefilledEntityId !== 'MOTHER_COA' && (
                        <Alert variant="success" className="mb-3">
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Creating a root account in the selected entity COA section.
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Optional description for this account"
                                    value={formData.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    disabled={isReadOnly}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    label="Active Account"
                                    checked={formData.is_active}
                                    onChange={(e) => handleChange('is_active', e.target.checked)}
                                    disabled={isReadOnly}
                                />
                                <Form.Text className="text-muted">
                                    Inactive accounts cannot be used in transactions
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Account codes should be unique within the company</li>
                                    <li>Use a hierarchical numbering system (e.g., 1000, 1100, 1110)</li>
                                    <li>Asset and Expense accounts typically have DEBIT balance</li>
                                    <li>Liability, Equity, and Revenue accounts typically have CREDIT balance</li>
                                    <li>Child accounts inherit properties from parent accounts</li>
                                    {isMultiCOA && totalAccountCount === 0 && (
                                        <li>First account will be the mother COA for this company</li>
                                    )}
                                    {isMultiCOA && totalAccountCount > 0 && hasMotherCoa && (
                                        <li>Root level accounts require COA entity selection</li>
                                    )}
                                </ul>
                            </div>
                        </div>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                        {isReadOnly ? 'Close' : 'Cancel'}
                    </AppButton>
                    {!isReadOnly && (
                        <AppButton
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {mode === 'create' ? 'Create Account' : 'Update Account'}
                                </>
                            )}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default AccountModal;