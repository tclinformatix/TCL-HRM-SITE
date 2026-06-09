import React from 'react';
import { Button, InputGroup, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const VoucherTypeFilters = ({
    companyOptions,
    selectedCompany,
    onCompanyChange,
    uiPermissions,
    openJournalModal,
    onHistoryShow,
    searchInput,
    onSearchChange,
}) => {
    return (
        <div className="d-flex justify-content-between align-items-center mb-3">
            <div style={{ minWidth: 250 }}>
                <h5 className="mb-2">Voucher Types</h5>
                <UniversalSearchableDropdown
                    required
                    options={companyOptions}
                    value={selectedCompany}
                    onChange={onCompanyChange}
                    placeholder="Select Company…"
                    showIcon={false}
                />
            </div>
            <div className="d-flex flex-column gap-2 align-items-end">
                <div className="d-flex gap-2">
                    {uiPermissions.canCreate && (
                        <Button variant="primary" size="sm" onClick={() => openJournalModal('create')} disabled={!selectedCompany}>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                            Create Voucher Type
                        </Button>
                    )}
                    {uiPermissions.canAuditViewModel && (
                        <Button variant="secondary" size="sm" onClick={onHistoryShow}>
                            <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                            History
                        </Button>
                    )}
                </div>
                <InputGroup style={{ width: 320 }}>
                    <InputGroup.Text className="bg-light border-end-0">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                        className="border-start-0 bg-light"
                        placeholder="Search by name or type…"
                        value={searchInput}
                        onChange={onSearchChange}
                        disabled={!selectedCompany}
                    />
                    {searchInput && (
                        <Button variant="outline-secondary" onClick={() => onSearchChange({ target: { value: '' } })}>
                            <IconifyIcon icon="solar:close-circle-broken" />
                        </Button>
                    )}
                </InputGroup>
            </div>
        </div>
    );
};

export default VoucherTypeFilters;
