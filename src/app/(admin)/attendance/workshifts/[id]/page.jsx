'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import moment from 'moment';
import { workShiftApi } from '../utils/workShiftApi';
import EditWorkShiftModal from '../modals/EditWorkShiftModal';

const WorkShiftDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();
    const workShiftId = params?.id;

    // Permissions
    const { loading: permissionsLoading, can: canWorkShift } = useModulePermissions('workshifts', [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // URL Search & Pagination
    const page = searchParams.get('page') || '1';
    const pageSize = searchParams.get('page_size') || '10';
    const urlSearch = searchParams.get('search') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    // States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [companies, setCompanies] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!workShiftId) return;
        setPageLoading(true);
        try {
            const data = await workShiftApi.getById(workShiftId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load Work Shift details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [workShiftId]);

    useEffect(() => {
        loadDetails();
        workShiftApi.getUtils({ static: 'true' })
            .then(r => setCompanies(r.companies || []))
            .catch(() => {});
    }, [loadDetails]);

    // Fetch Assigned Employees List
    const {
        dataList: employeesList,
        pagination: employeePagination,
        loading: employeeLoading,
    } = useFetchList(workShiftApi.fetchEmployees, {
        companyId: workShiftId, // First arg maps to workShiftId
        page: Number(page),
        pageSize: Number(pageSize),
        filters: {
            search: urlSearch,
        },
        passAsObject: true,
        autoFetch: !pageLoading && !!workShiftId,
        errorMessage: 'Failed to fetch assigned employees.',
    });

    const recordActions = useRecordActions({
        modelName: 'Work Shift',
        basePath: '/attendance/workshifts',
        selectedCompany: details?.company?.[0] || '',
        deleteApiFn: workShiftApi.delete,
        historyApiFn: workShiftApi.getHistory,
        modelHistoryApiFn: workShiftApi.getHistory,
        recordLabel: (row) => row?.name || 'Work Shift',
        onDeleteSuccess: () => {
            router.push(`/attendance/workshifts?company=${details?.company?.[0] || ''}`);
        },
    });

    // Employee Columns Config
    const employeeColumns = useMemo(() => [
        {
            key: 'employee_id',
            label: 'Employee ID',
            render: (val) => <span className="font-monospace fw-medium">{val || '—'}</span>,
        },
        {
            key: 'name',
            label: 'Full Name',
            render: (val, row) => {
                const fullName = [row?.employee_first_name, row?.employee_middle_name, row?.employee_last_name]
                    .filter(Boolean)
                    .join(' ') || row?.employee_full_name || '—';
                return <span className="fw-semibold text-dark">{fullName}</span>;
            },
        },
        {
            key: 'department',
            label: 'Department',
            render: (val, row) => <span>{row?.department?.name || row?.department_name || '—'}</span>,
        },
        {
            key: 'designation',
            label: 'Designation',
            render: (val, row) => <span>{row?.designation?.name || row?.designation_name || '—'}</span>,
        },
    ], []);

    const handleBack = () => {
        const defaultCompany = details?.company?.[0] || searchParams.get('company') || '';
        router.push(`/attendance/workshifts?company=${defaultCompany}`);
    };

    const handleUpdate = async (payload) => {
        setSubmitting(true);
        try {
            await workShiftApi.update(workShiftId, payload);
            showToast('Work Shift updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Work Shift.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Attendance"
                title="Work Shift Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    const start = details?.start_time ? moment(details.start_time, ['HH:mm:ss', 'HH:mm']).format('hh:mm A') : '—';
    const end = details?.end_time ? moment(details.end_time, ['HH:mm:ss', 'HH:mm']).format('hh:mm A') : '—';

    return (
        <PageAccessGuard featureName="workshifts" requiredAction="view">
            <PageTitle title="Work Shift Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.name,
                }}
                can={canWorkShift}
                api={workShiftApi}
                modelName="Work Shift"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={canWorkShift?.delete}
                historyFetchData={() => workShiftApi.getHistory(workShiftId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Work Shift Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Row className="gy-3 gx-3">
                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Shift Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Time Window</span>
                                    <span className="text-dark fw-semibold fs-13">{`${start} - ${end}`}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                                    <span className="text-dark fw-semibold fs-13">
                                        {details?.company_details?.[0]?.name || '—'}
                                    </span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Location</span>
                                    <span className="text-dark fw-semibold fs-13">
                                        {details?.location_details?.[0]?.name || '—'}
                                    </span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Department</span>
                                    <span className="text-dark fw-semibold fs-13">
                                        {details?.department_details?.[0]?.name || '—'}
                                    </span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Break Duration</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">
                                        {details?.break_duration_minutes ? `${details.break_duration_minutes} minutes` : '0 minutes'}
                                    </span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Grace Period</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">
                                        {details?.grace_period_minutes ? `${details.grace_period_minutes} minutes` : '0 minutes'}
                                    </span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Flexible Hours</span>
                                    <Badge bg={details?.flexible_hours ? 'light-success' : 'light-secondary'} className={details?.flexible_hours ? 'text-success' : 'text-secondary'}>
                                        {details?.flexible_hours ? 'Yes' : 'No'}
                                    </Badge>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Night Shift</span>
                                    <Badge bg={details?.is_night_shift ? 'light-danger' : 'light-secondary'} className={details?.is_night_shift ? 'text-danger' : 'text-secondary'}>
                                        {details?.is_night_shift ? 'Yes' : 'No'}
                                    </Badge>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Repeat Late Schedule</span>
                                    <Badge bg={details?.repeat_late_schedule ? 'light-primary' : 'light-secondary'} className={details?.repeat_late_schedule ? 'text-primary' : 'text-secondary'}>
                                        {details?.repeat_late_schedule ? 'Yes' : 'No'}
                                    </Badge>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">24 Hour Shift</span>
                                    <Badge bg={details?.is_24_hour_shift ? 'light-info' : 'light-secondary'} className={details?.is_24_hour_shift ? 'text-info' : 'text-secondary'}>
                                        {details?.is_24_hour_shift ? 'Yes' : 'No'}
                                    </Badge>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                </Col>

                {/* Assigned Employees */}
                <Col xl={12}>
                    <SmartTableSection
                        data={employeesList}
                        columns={employeeColumns}
                        actions={[]}
                        title="Assigned Employees"
                        company={workShiftId}
                        searchPlaceholder="Search employees..."
                        pagination={employeePagination}
                        tableLoading={employeeLoading}
                        searchText={searchText}
                        onSearchChange={setSearchText}
                        pageSize={Number(pageSize)}
                        onPageSizeChange={(size) => patchUrl({
                            page_size: String(size),
                            page: '1',
                        })}
                        onPageChange={(p) => patchUrl({ page: String(p) })}
                        emptyText="No employees currently assigned to this work shift."
                    />
                </Col>
            </Row>

            <EditWorkShiftModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                companies={companies}
                submitting={submitting}
            />

            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
};

export default WorkShiftDetailsPage;
