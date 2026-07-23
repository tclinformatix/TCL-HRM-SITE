import React from 'react';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import RichActionDropdown from '@/components/ui/RichActionDropdown';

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
            <RichActionDropdown
                label="Advance Table"
                icon="solar:document-text-broken"
                variant="outline-primary"
                align="end"
                menuWidth="220px"
                toggleAs={AppButton}
                size="md"
                items={[
                    {
                        label: 'All Employees Table',
                        icon: 'solar:users-group-two-rounded-broken',
                        onClick: () => onFetchTableData(),
                    },
                    {
                        label: 'Selected Employee Table',
                        icon: 'solar:user-broken',
                        onClick: () => onFetchTableData(selectedEmployeeId),
                        visible: !!selectedEmployeeId,
                    }
                ]}
            />
        </div>
    );
};

export default SalaryAdvanceHeaderActions;
