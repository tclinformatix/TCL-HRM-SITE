'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardBody, CardFooter, Spinner, Badge, Button, Dropdown, InputGroup, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';

const AttendanceRecordTableSection = ({
    // Data & Config
    records = [],
    columns = [],
    actions = [],
    loadingStates = {},
    summaryData = {},
    
    // Selection state
    selectedCompany = '',
    selectedDate = '',
    isAttendanceLocked = false,
    employeeData = [],
    
    // Pagination state
    currentPage = 1,
    pageSize = 10,
    totalRecords = 0,
    totalPages = 1,
    setCurrentPage,
    setPageSize,
    
    // Search state
    searchInput = '',
    setSearchInput,
    
    // Permissions
    uiPermissions = {},
    
    // Action buttons click handlers
    onLockClick,
    onSyncClick,
    onCompanyReportClick,
    onDailyPdfExport,
    onDailyExcelExport,
    onMonthlySummarizedExport,
    onMonthlyCalendarExport,
    onCustomRangeExport,
}) => {
    return (
        <Card>
            <CardHeader className="border-bottom">
                {/* Title and Action Buttons Row */}
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                    <CardTitle as={'h4'} className="mb-0">
                        Attendance Records
                        {loadingStates.attendance && (
                            <Spinner animation="border" size="sm" className="ms-2" />
                        )}
                        {summaryData.is_holiday && (
                            <Badge bg="warning" className="ms-2">
                                {summaryData.holiday_info?.name || 'Holiday'}
                            </Badge>
                        )}
                        {summaryData.weekday && (
                            <Badge bg="secondary" className="ms-2">
                                {summaryData.weekday}
                            </Badge>
                        )}
                    </CardTitle>
                    <div className="d-flex gap-2 align-items-center flex-wrap">
                        {/* ✅ PERMISSIONS: Protected Lock/Unlock Button */}
                        {uiPermissions.canLockUnlockAttendance && (
                            <Button
                                variant={isAttendanceLocked ? "outline-warning" : "outline-danger"}
                                size="sm"
                                onClick={onLockClick}
                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.sync}
                            >
                                <IconifyIcon
                                    icon={isAttendanceLocked ? "solar:lock-unlocked-broken" : "solar:lock-broken"}
                                    className="me-1"
                                />
                                {isAttendanceLocked ? 'Unlock' : 'Lock'} Attendance
                            </Button>
                        )}

                        {/* ✅ PERMISSIONS: Protected Sync Button */}
                        {uiPermissions.canSync && (
                            <Button
                                variant="outline-info"
                                size="sm"
                                onClick={onSyncClick}
                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.sync}
                            >
                                {loadingStates.sync ? (
                                    <Spinner animation="border" size="sm" className="me-1" />
                                ) : (
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                )}
                                Sync BioTime
                            </Button>
                        )}

                        {/* ✅ PERMISSIONS: Protected Company Report Button */}
                        {uiPermissions.canReport && (
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={onCompanyReportClick}
                                disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.report}
                            >
                                {loadingStates.report ? (
                                    <Spinner animation="border" size="sm" className="me-1" />
                                ) : (
                                    <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                )}
                                Company Statistics
                            </Button>
                        )}

                        {/* ✅ PERMISSIONS: Protected Export Button Dropdown */}
                        {uiPermissions.canExport && (
                            <Dropdown>
                                <Dropdown.Toggle
                                    variant="outline-primary"
                                    size="sm"
                                    disabled={!selectedCompany || !selectedDate || !employeeData.length || loadingStates.export}
                                >
                                    {loadingStates.export ? (
                                        <Spinner animation="border" size="sm" className="me-1" />
                                    ) : (
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    )}
                                    Export Reports
                                </Dropdown.Toggle>
                                <Dropdown.Menu>
                                    <Dropdown.Header>Daily Reports</Dropdown.Header>
                                    <Dropdown.Item
                                        onClick={onDailyPdfExport}
                                        disabled={loadingStates.export}
                                    >
                                        <IconifyIcon icon="solar:file-text-broken" className="me-2" />
                                        Daily PDF Report
                                    </Dropdown.Item>
                                    {uiPermissions.canExportExcel && (
                                        <Dropdown.Item
                                            onClick={onDailyExcelExport}
                                            disabled={loadingStates.export}
                                        >
                                            <IconifyIcon icon="solar:file-excel-broken" className="me-2" />
                                            Daily Excel Report
                                        </Dropdown.Item>
                                    )}

                                    <Dropdown.Divider />
                                    <Dropdown.Header>Monthly Reports</Dropdown.Header>
                                    <Dropdown.Item
                                        onClick={onMonthlySummarizedExport}
                                        disabled={loadingStates.export}
                                    >
                                        <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                        Monthly Report - Summarized
                                    </Dropdown.Item>
                                    <Dropdown.Item
                                        onClick={onMonthlyCalendarExport}
                                        disabled={loadingStates.export}
                                    >
                                        <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                        Monthly Report - Calendar
                                    </Dropdown.Item>

                                    <Dropdown.Divider />
                                    <Dropdown.Item
                                        onClick={onCustomRangeExport}
                                        disabled={loadingStates.export}
                                    >
                                        <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                                        Custom Range Export
                                    </Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>
                        )}
                    </div>
                </div>

                {/* Divider to separate filters/header from the search section */}
                <hr className="my-3 text-muted opacity-25" />

                {/* Search Input Row (on right side, directly above table and after filters) */}
                <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                    <div className="text-muted small">
                        {selectedCompany && records.length > 0 && (
                            <>
                                Showing <span className="fw-semibold text-dark">{((currentPage - 1) * pageSize) + 1}</span> to <span className="fw-semibold text-dark">{Math.min(currentPage * pageSize, totalRecords)}</span> of <span className="fw-semibold text-dark">{totalRecords}</span> records
                            </>
                        )}
                    </div>
                    <div style={{ width: 300 }}>
                        <InputGroup size="sm">
                            <InputGroup.Text className="bg-light border-end-0" style={{ height: '31px' }}>
                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted fs-14" />
                            </InputGroup.Text>
                            <Form.Control
                                className="border-start-0 bg-light fs-12 py-1"
                                type="text"
                                placeholder="Search by employee name, id..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                disabled={!selectedCompany}
                                style={{ height: '31px' }}
                            />
                            {searchInput && (
                                <Button 
                                    variant="outline-secondary" 
                                    onClick={() => setSearchInput('')}
                                    style={{ padding: '2px 6px', height: '31px', borderLeft: 0 }}
                                >
                                    <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                                </Button>
                            )}
                        </InputGroup>
                    </div>
                </div>
            </CardHeader>

            <CardBody className="p-0">
                {!selectedCompany ? (
                    <div className="text-center py-5">
                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                        <h5 className="text-primary">Select Company to Begin</h5>
                        <p className="text-muted mb-3">
                            Please select a company from the filter above to view attendance records.
                        </p>
                    </div>
                ) : loadingStates.attendance ? (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-2">Loading attendance records...</p>
                        <small className="text-muted">This may take a moment for large datasets</small>
                    </div>
                ) : !records.length ? (
                    <div className="text-center py-5">
                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                        <h5 className="text-muted">No Attendance Records Found</h5>
                        <p className="text-muted mb-3">
                            {records.length === 0 && employeeData.length > 0
                                ? "Try adjusting your search criteria"
                                : "No records found for the selected date and filters"
                            }
                        </p>
                        {!records.length && employeeData.length === 0 && uiPermissions.canSync && (
                            <Button 
                                variant="primary" 
                                size="sm" 
                                onClick={onSyncClick}
                                disabled={loadingStates.sync}
                            >
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Sync from BioTime
                            </Button>
                        )}
                    </div>
                ) : (
                    <TableView
                        data={records}
                        columns={columns}
                        actions={actions}
                        loading={loadingStates.attendance}
                        emptyText="No attendance records found."
                        striped={false}
                        bordered={true}
                        showSerial={true}
                        srStartsFrom={((currentPage - 1) * pageSize)}
                    />
                )}
            </CardBody>

            {records.length > 0 && (
                <CardFooter>
                    <div className="d-flex justify-content-end align-items-center">
                        <PaginationBar
                            info={{
                                currentPage: currentPage,
                                totalPage: totalPages,
                                previousPage: currentPage > 1 ? currentPage - 1 : null,
                                nextPage: currentPage < totalPages ? currentPage + 1 : null
                            }}
                            onPage={setCurrentPage}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => {
                                setPageSize(size);
                                setCurrentPage(1);
                            }}
                        />
                    </div>
                </CardFooter>
            )}
        </Card>
    );
};

export default AttendanceRecordTableSection;
