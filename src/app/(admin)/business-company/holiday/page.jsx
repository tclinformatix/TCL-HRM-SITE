'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const HolidayManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const [holidays, setHolidays] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedHoliday, setSelectedHoliday] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        location: '',
        name: '',
        date: '',
        end_date: '',
        description: '',
        is_recurring_weekly: false,
        is_recurring_monthly: false,
        is_recurring_yearly: false,
        recurring_weekly: 1,
        recurring_monthly: 1,
        recurring_yearly: 1,
        non_working_days: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // PERMISSIONS: Hook for holiday permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('holiday', ['view', 'create', 'update', 'delete']);

    // PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Holiday types for filtering
    const HOLIDAY_TYPES = [
        { value: 'weekly', label: 'Weekly Recurring' },
        { value: 'monthly', label: 'Monthly Recurring' },
        { value: 'yearly', label: 'Yearly Recurring' },
        { value: 'non_recurring', label: 'Non-Recurring' }
    ];

    // Days of week for weekly holidays
    const DAYS_OF_WEEK = [
        { value: 'monday', label: 'Monday' },
        { value: 'tuesday', label: 'Tuesday' },
        { value: 'wednesday', label: 'Wednesday' },
        { value: 'thursday', label: 'Thursday' },
        { value: 'friday', label: 'Friday' },
        { value: 'saturday', label: 'Saturday' },
        { value: 'sunday', label: 'Sunday' }
    ];

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading holidays...');
            fetchHolidays();
            fetchCompanies();
            fetchLocations();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // API Functions
    const fetchHolidays = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/get-holidays/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setHolidays(data);
            } else {
                throw new Error('Failed to fetch holidays');
            }
        } catch (error) {
            console.error('Error fetching holidays:', error);
            showAlert('Failed to fetch holidays', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchLocations = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    };

    const createHoliday = async (holidayData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/create-holidays/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(holidayData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create holiday');
        }

        return response.json();
    };

    const updateHoliday = async (companyId, holidayId, holidayData) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/company/${companyId}/update-holiday/${holidayId}/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(holidayData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update holiday');
        }

        return response.json();
    };

    const deleteHoliday = async (companyId, holidayId) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/company/${companyId}/delete-holiday/${holidayId}/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete holiday');
        }

        return response.json();
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            location: '',
            name: '',
            date: '',
            end_date: '',
            description: '',
            is_recurring_weekly: false,
            is_recurring_monthly: false,
            is_recurring_yearly: false,
            recurring_weekly: 1,
            recurring_monthly: 1,
            recurring_yearly: 1,
            non_working_days: ''
        });
        setFormErrors({});
        setSelectedHoliday(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.name.trim()) {
            errors.name = 'Holiday name is required';
        }

        // Check if only one recurring type is selected
        const recurringTypes = [
            formData.is_recurring_weekly,
            formData.is_recurring_monthly,
            formData.is_recurring_yearly
        ];
        const selectedRecurringTypes = recurringTypes.filter(Boolean).length;

        if (selectedRecurringTypes > 1) {
            errors.recurring = 'Only one recurring type can be selected';
        }

        // Date validation based on holiday type
        if (formData.is_recurring_weekly) {
            if (!formData.non_working_days) {
                errors.non_working_days = 'Non-working days are required for weekly recurring holidays';
            }
        } else if (formData.is_recurring_monthly || formData.is_recurring_yearly || selectedRecurringTypes === 0) {
            if (!formData.date) {
                errors.date = 'Date is required';
            }
            if (!formData.end_date) {
                errors.end_date = 'End Date is required';
            }
        }

        // End date validation
        if (formData.date && formData.end_date && new Date(formData.end_date) < new Date(formData.date)) {
            errors.end_date = 'End date must be after start date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create holidays', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (holiday) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update holidays', 'warning');
            return;
        }
        setSelectedHoliday(holiday);
        setFormData({
            company: holiday.company || '',
            location: holiday.location || '',
            name: holiday.name || '',
            date: holiday.date || '',
            end_date: holiday.end_date || '',
            description: holiday.description || '',
            is_recurring_weekly: holiday.is_recurring_weekly || false,
            is_recurring_monthly: holiday.is_recurring_monthly || false,
            is_recurring_yearly: holiday.is_recurring_yearly || false,
            recurring_weekly: holiday.recurring_weekly || 1,
            recurring_monthly: holiday.recurring_monthly || 1,
            recurring_yearly: holiday.recurring_yearly || 1,
            non_working_days: holiday.non_working_days || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (holiday) => {
        setSelectedHoliday(holiday);
        setShowViewModal(true);
    };

    const handleDeleteClick = (holiday) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete holidays', 'warning');
            return;
        }
        setSelectedHoliday(holiday);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (type === 'checkbox') {
            setFormData(prev => {
                const newData = { ...prev, [name]: checked };

                // If checking a recurring type, uncheck others
                if (checked && name.startsWith('is_recurring_')) {
                    if (name === 'is_recurring_weekly') {
                        newData.is_recurring_monthly = false;
                        newData.is_recurring_yearly = false;
                    } else if (name === 'is_recurring_monthly') {
                        newData.is_recurring_weekly = false;
                        newData.is_recurring_yearly = false;
                    } else if (name === 'is_recurring_yearly') {
                        newData.is_recurring_weekly = false;
                        newData.is_recurring_monthly = false;
                    }
                }

                return newData;
            });
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleNonWorkingDaysChange = (day) => {
        const currentDays = formData.non_working_days ? formData.non_working_days.split(',') : [];
        const dayIndex = currentDays.indexOf(day);

        let newDays;
        if (dayIndex > -1) {
            // Remove day
            newDays = currentDays.filter(d => d !== day);
        } else {
            // Add day
            newDays = [...currentDays, day];
        }

        setFormData(prev => ({
            ...prev,
            non_working_days: newDays.join(',')
        }));

        // Clear error
        if (formErrors.non_working_days) {
            setFormErrors(prev => ({
                ...prev,
                non_working_days: ''
            }));
        }
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createHoliday(formData);
            setShowAddModal(false);
            resetForm();
            await fetchHolidays();
            showAlert('Holiday created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateHoliday(selectedHoliday.company, selectedHoliday.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchHolidays();
            showAlert('Holiday updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteHoliday(selectedHoliday.company, selectedHoliday.id);
            setShowDeleteModal(false);
            await fetchHolidays();
            showAlert('Holiday deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedHoliday(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const companyIds = [...new Set(holidays.map(holiday => holiday.company).filter(Boolean))];
        const locationIds = [...new Set(holidays.map(holiday => holiday.location).filter(Boolean))];
        return { companyIds, locationIds };
    }, [holidays]);

    // Filter and search
    const filteredHolidays = useMemo(() => {
        return holidays.filter(holiday => {
            const matchesSearch = searchTerm === '' ||
                holiday.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                holiday.description?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || holiday.company == companyFilter;
            const matchesLocation = locationFilter === '' || holiday.location == locationFilter;

            let matchesType = true;
            if (typeFilter) {
                switch (typeFilter) {
                    case 'weekly':
                        matchesType = holiday.is_recurring_weekly;
                        break;
                    case 'monthly':
                        matchesType = holiday.is_recurring_monthly;
                        break;
                    case 'yearly':
                        matchesType = holiday.is_recurring_yearly;
                        break;
                    case 'non_recurring':
                        matchesType = !holiday.is_recurring_weekly && !holiday.is_recurring_monthly && !holiday.is_recurring_yearly;
                        break;
                }
            }

            return matchesSearch && matchesCompany && matchesLocation && matchesType;
        });
    }, [holidays, searchTerm, companyFilter, locationFilter, typeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredHolidays.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentHolidays = filteredHolidays.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, locationFilter, typeFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLocationFilter('');
        setTypeFilter('');
        setCurrentPage(1);
    };

    // Get holiday type badge
    const getHolidayTypeBadge = (holiday) => {
        if (holiday.is_recurring_weekly) {
            return <Badge bg="primary" className="fs-12">Weekly</Badge>;
        } else if (holiday.is_recurring_monthly) {
            return <Badge bg="info" className="fs-12">Monthly</Badge>;
        } else if (holiday.is_recurring_yearly) {
            return <Badge bg="success" className="fs-12">Yearly</Badge>;
        } else {
            return <Badge bg="secondary" className="fs-12">One-time</Badge>;
        }
    };

    // Get company name by ID
    const getCompanyName = (companyId) => {
        const company = companies.find(c => c.id == companyId);
        return company ? company.name : 'Unknown Company';
    };

    // Get location name by ID
    const getLocationName = (locationId) => {
        const location = locations.find(l => l.id == locationId);
        return location ? location.name : 'Unknown Location';
    };

    // PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Holiday Management" title="Holiday Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Holiday Management" title="Holiday Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading holidays...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="holiday" requiredAction="view">
            <>
                <PageTitle subName="Holiday Management" title="Holiday Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Holiday List</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Holiday
                                        </Button>
                                    )}
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search holidays..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                        >
                                            <option value="">All Locations</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {HOLIDAY_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !locationFilter && !typeFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || locationFilter || typeFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredHolidays.length} of {holidays.length} holidays
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {getCompanyName(companyFilter)}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {getLocationName(locationFilter)}</span>}
                                            {typeFilter && <span className="ms-1">• Type: {HOLIDAY_TYPES.find(t => t.value === typeFilter)?.label}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentHolidays.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Holidays Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredHolidays.length === 0 && holidays.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by adding your first holiday"
                                            }
                                        </p>
                                        {filteredHolidays.length === 0 && holidays.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Holiday
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Holiday Name</th>
                                                    <th>Company</th>
                                                    <th>Location</th>
                                                    <th>Type</th>
                                                    <th>Date</th>
                                                    <th>Description</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentHolidays.map((holiday, idx) => (
                                                    <tr key={holiday.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-24" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {holiday.name}
                                                                    </span>
                                                                    {holiday.non_working_days && (
                                                                        <p className="text-muted mb-0 fs-12">
                                                                            {holiday.non_working_days.split(',').map(day => day.trim().charAt(0).toUpperCase() + day.trim().slice(1)).join(', ')}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fs-13 text-dark">
                                                                {getCompanyName(holiday.company)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className="fs-13 text-muted">
                                                                {holiday.location ? getLocationName(holiday.location) : 'All Locations'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {getHolidayTypeBadge(holiday)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {holiday.date
                                                                        ? new Date(holiday.date).toLocaleDateString('en-US', {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            year: 'numeric'
                                                                        })
                                                                        : 'N/A'
                                                                    }
                                                                </span>
                                                                {holiday.end_date && (
                                                                    <span className="fs-12 text-muted">
                                                                        to {new Date(holiday.end_date).toLocaleDateString('en-US', {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            year: 'numeric'
                                                                        })}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="fs-13 text-muted">
                                                                {holiday.description
                                                                    ? holiday.description.length > 50
                                                                        ? `${holiday.description.substring(0, 50)}...`
                                                                        : holiday.description
                                                                    : 'No description'
                                                                }
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-2">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Holiday"
                                                                    onClick={() => handleViewClick(holiday)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Holiday"
                                                                        onClick={() => handleEditClick(holiday)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Holiday"
                                                                        onClick={() => handleDeleteClick(holiday)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredHolidays.length)} of {filteredHolidays.length} holidays
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </Button>
                                                </li>

                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        pageNum = totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </Button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Add Holiday Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add New Holiday
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                        >
                                            <option value="">All Locations</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Holiday Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="Enter holiday name"
                                    isInvalid={!!formErrors.name}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Holiday Type</Form.Label>
                                {formErrors.recurring && (
                                    <div className="text-danger mb-2 fs-12">{formErrors.recurring}</div>
                                )}
                                <div className="row">
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_weekly"
                                            checked={formData.is_recurring_weekly}
                                            onChange={handleInputChange}
                                            label="Weekly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_monthly"
                                            checked={formData.is_recurring_monthly}
                                            onChange={handleInputChange}
                                            label="Monthly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_yearly"
                                            checked={formData.is_recurring_yearly}
                                            onChange={handleInputChange}
                                            label="Yearly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <span className="form-check-label">One-time</span>
                                    </div>
                                </div>
                            </Form.Group>

                            {/* Weekly recurring specific fields */}
                            {formData.is_recurring_weekly && (
                                <Form.Group className="mb-3">
                                    <Form.Label>Non-Working Days <span className="text-danger">*</span></Form.Label>
                                    {formErrors.non_working_days && (
                                        <div className="text-danger mb-2 fs-12">{formErrors.non_working_days}</div>
                                    )}
                                    <div className="row">
                                        {DAYS_OF_WEEK.map(day => (
                                            <div key={day.value} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`day-${day.value}`}
                                                    checked={formData.non_working_days.split(',').includes(day.value)}
                                                    onChange={() => handleNonWorkingDaysChange(day.value)}
                                                    label={day.label}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </Form.Group>
                            )}

                            {/* Date fields for non-weekly holidays */}
                            {!formData.is_recurring_weekly && (
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="date"
                                                value={formData.date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="end_date"
                                                value={formData.end_date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.end_date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.end_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter holiday description"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Holiday
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Holiday Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Holiday
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Same form structure as Add modal */}
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select
                                            name="location"
                                            value={formData.location}
                                            onChange={handleInputChange}
                                        >
                                            <option value="">All Locations</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Holiday Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="Enter holiday name"
                                    isInvalid={!!formErrors.name}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {formErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Holiday Type</Form.Label>
                                {formErrors.recurring && (
                                    <div className="text-danger mb-2 fs-12">{formErrors.recurring}</div>
                                )}
                                <div className="row">
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_weekly"
                                            checked={formData.is_recurring_weekly}
                                            onChange={handleInputChange}
                                            label="Weekly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_monthly"
                                            checked={formData.is_recurring_monthly}
                                            onChange={handleInputChange}
                                            label="Monthly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_recurring_yearly"
                                            checked={formData.is_recurring_yearly}
                                            onChange={handleInputChange}
                                            label="Yearly"
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <span className="form-check-label">One-time</span>
                                    </div>
                                </div>
                            </Form.Group>

                            {/* Weekly recurring specific fields */}
                            {formData.is_recurring_weekly && (
                                <Form.Group className="mb-3">
                                    <Form.Label>Non-Working Days <span className="text-danger">*</span></Form.Label>
                                    {formErrors.non_working_days && (
                                        <div className="text-danger mb-2 fs-12">{formErrors.non_working_days}</div>
                                    )}
                                    <div className="row">
                                        {DAYS_OF_WEEK.map(day => (
                                            <div key={day.value} className="col-md-6 col-lg-4 mb-2">
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`edit-day-${day.value}`}
                                                    checked={formData.non_working_days.split(',').includes(day.value)}
                                                    onChange={() => handleNonWorkingDaysChange(day.value)}
                                                    label={day.label}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </Form.Group>
                            )}

                            {/* Date fields for non-weekly holidays */}
                            {!formData.is_recurring_weekly && (
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="date"
                                                value={formData.date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="end_date"
                                                value={formData.end_date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.end_date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.end_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter holiday description"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Holiday
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Holiday Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Holiday Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedHoliday && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-36" />
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Holiday Name</label>
                                            <p className="text-muted mb-0">{selectedHoliday.name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{getCompanyName(selectedHoliday.company)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Location</label>
                                            <p className="text-muted mb-0">
                                                {selectedHoliday.location ? getLocationName(selectedHoliday.location) : 'All Locations'}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Holiday Type</label>
                                            <p className="mb-0">
                                                {getHolidayTypeBadge(selectedHoliday)}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedHoliday.date && (
                                    <Row>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Date</label>
                                                <p className="text-muted mb-0">
                                                    {new Date(selectedHoliday.date).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    })}
                                                </p>
                                            </div>
                                        </Col>
                                        {selectedHoliday.end_date && (
                                            <Col md={6}>
                                                <div className="mb-3">
                                                    <label className="form-label fw-semibold">End Date</label>
                                                    <p className="text-muted mb-0">
                                                        {new Date(selectedHoliday.end_date).toLocaleDateString('en-US', {
                                                            day: '2-digit',
                                                            month: 'long',
                                                            year: 'numeric'
                                                        })}
                                                    </p>
                                                </div>
                                            </Col>
                                        )}
                                    </Row>
                                )}

                                {selectedHoliday.non_working_days && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Non-Working Days</label>
                                        <p className="text-muted mb-0">
                                            {selectedHoliday.non_working_days.split(',').map(day =>
                                                day.trim().charAt(0).toUpperCase() + day.trim().slice(1)
                                            ).join(', ')}
                                        </p>
                                    </div>
                                )}

                                {selectedHoliday.description && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Description</label>
                                        <p className="text-muted mb-0" style={{ whiteSpace: 'pre-wrap' }}>{selectedHoliday.description}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedHoliday);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Holiday
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedHoliday && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this holiday? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:calendar-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedHoliday.name}</h6>
                                            <p className="text-muted mb-0">
                                                {getCompanyName(selectedHoliday.company)} • {getHolidayTypeBadge(selectedHoliday)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Holiday
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default HolidayManagementPage;