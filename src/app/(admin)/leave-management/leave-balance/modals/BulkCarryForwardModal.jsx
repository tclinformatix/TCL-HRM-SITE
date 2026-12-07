'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import { guideAnchor } from '@/guidance/anchor';

const BulkCarryForwardModal = ({
    show,
    onHide,
    onSubmit,
    companies: initialCompanies = [],
    preselectedCompany = '',
    preselectedYear = '',
    submitting = false,
}) => {
    const currentYear = new Date().getFullYear();
    const [companies, setCompanies] = useState(initialCompanies || []);
    const [loadingCompanies, setLoadingCompanies] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [selectedYear, setSelectedYear] = useState(preselectedYear || String(currentYear));
    const [errors, setErrors] = useState({});

    // Fetch companies from utils static=true
    useEffect(() => {
        if (show) {
            const loadCompanies = async () => {
                if (initialCompanies && initialCompanies.length > 0) {
                    setCompanies(initialCompanies);
                    const comp = preselectedCompany || (initialCompanies[0]?.id ? String(initialCompanies[0].id) : '');
                    setSelectedCompany(comp);
                } else {
                    setLoadingCompanies(true);
                    try {
                        const res = await leaveBalanceApi.getUtils({ static: 'true' });
                        const list = res?.companies || [];
                        setCompanies(list);
                        const comp = preselectedCompany || (list[0]?.id ? String(list[0].id) : '');
                        setSelectedCompany(comp);
                    } catch (err) {
                        console.error('Failed to load static companies for bulk carry forward:', err);
                    } finally {
                        setLoadingCompanies(false);
                    }
                }
            };

            loadCompanies();
            setSelectedYear(preselectedYear || String(currentYear));
            setErrors({});
        }
    }, [show, initialCompanies, preselectedCompany, preselectedYear, currentYear]);

    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 4; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, [currentYear]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required';
        if (!selectedYear) newErrors.year = 'Year is required';

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            company_id: Number(selectedCompany),
            year: Number(selectedYear),
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Bulk Carry Forward Leave Balances"
            guideId="leave-balance.carry"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Execute Carry Forward"
            submitVariant="warning"
            submitting={submitting}
            submitDisabled={!selectedCompany || !selectedYear || submitting || loadingCompanies}
        >
            <Row className="g-3">
                <Col md={12}>
                    <Alert variant="warning" className="d-flex align-items-start gap-2 mb-0 py-2 fs-12">
                        <IconifyIcon icon="solar:info-circle-bold" className="fs-18 flex-shrink-0 mt-0.5" />
                        <div>
                            This will calculate and apply unused leave balances from the selected year to the subsequent year for all eligible employees in the company. Each leave type carries its Carry Forward (%) of the unused days (available less pending), rounded to the nearest whole day.
                        </div>
                    </Alert>
                </Col>

                {/* Company */}
                <Col {...guideAnchor('leave-balance.carry.field.company')} md={12}>
                    {loadingCompanies ? (
                        <div className="text-center py-2">
                            <Spinner animation="border" size="sm" variant="primary" />
                            <span className="ms-2 fs-12 text-muted">Loading companies...</span>
                        </div>
                    ) : (
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => {
                                setSelectedCompany(e.target.value);
                                if (errors.company) {
                                    setErrors((prev) => ({ ...prev, company: null }));
                                }
                            }}
                            valueKey="id"
                            labelKey="name"
                            required
                            disabled={submitting}
                        />
                    )}
                    {errors.company && (
                        <div className="text-danger fs-12 mt-1">{errors.company}</div>
                    )}
                </Col>

                {/* Year */}
                <Col {...guideAnchor('leave-balance.carry.field.year')} md={12}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Carry Forward From Year"
                            options={yearOptions}
                            value={selectedYear}
                            onChange={(e) => {
                                setSelectedYear(e.target.value);
                                if (errors.year) {
                                    setErrors((prev) => ({ ...prev, year: null }));
                                }
                            }}
                            placeholder="Select Year"
                            required
                            disabled={submitting}
                        />
                        {errors.year && (
                            <div className="text-danger fs-12 mt-1">{errors.year}</div>
                        )}
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default BulkCarryForwardModal;
