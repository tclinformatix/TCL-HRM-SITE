import React from 'react';
import { Dropdown } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SalaryAdvanceHeaderActions = ({
    canExport = false,
    onShowPeriodicExport,
    onShowExport,
    onFetchTableData,
    selectedEmployeeId = null,
}) => {
    return (
        <div className="d-flex gap-2">
            {canExport && (
                <>
                    <AppButton
                        variant="info"
                        onClick={onShowPeriodicExport}
                    >
                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                        Export Periodic Breakdown
                    </AppButton>
                    <AppButton
                        variant="outline-primary"
                        onClick={onShowExport}
                    >
                        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                        Export Report
                    </AppButton>
                </>
            )}
            <Dropdown>
                <Dropdown.Toggle as={AppButton} variant="outline-primary" id="table-dropdown">
                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                    Advance Table
                </Dropdown.Toggle>
                <Dropdown.Menu>
                    <Dropdown.Item onClick={() => onFetchTableData()}>
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                        All Employees Table
                    </Dropdown.Item>
                    {selectedEmployeeId && (
                        <Dropdown.Item onClick={() => onFetchTableData(selectedEmployeeId)}>
                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                            Selected Employee Table
                        </Dropdown.Item>
                    )}
                </Dropdown.Menu>
            </Dropdown>
        </div>
    );
};

export default SalaryAdvanceHeaderActions;
