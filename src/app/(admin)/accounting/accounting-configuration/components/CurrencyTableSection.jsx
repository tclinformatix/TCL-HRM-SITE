'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap';
import Button from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/TableView';

const CurrencyTableSection = ({
    data = [],
    columns = [],
    actions = [],
    loading = false,
    searchTerm = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    uiPermissions = {},
    submitting = false,
    onAddClick = () => {},
    onHistoryClick = () => {},
    totalRecords = 0
}) => {
    return (
        <Card className="border">
            <CardHeader className="py-3 border-bottom bg-transparent">
                <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                    <div style={{ maxWidth: 350, width: '100%' }}>
                        <InputGroup style={{ height: 38 }}>
                            <InputGroup.Text className="bg-light border-end-0">
                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                            </InputGroup.Text>
                            <Form.Control
                                className="border-start-0 bg-light"
                                placeholder="Search by code, name, symbol, or company..."
                                value={searchTerm}
                                onChange={(e) => onSearchChange(e.target.value)}
                                style={{ height: 38 }}
                            />
                            {searchTerm && (
                                <Button variant="outline-secondary" onClick={onClearSearch} style={{ height: 38 }}>
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </Button>
                            )}
                        </InputGroup>
                    </div>
                    <div className="d-flex justify-content-end gap-2">
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                onClick={onAddClick}
                                disabled={submitting}
                                className="d-inline-flex align-items-center gap-1"
                                style={{ height: 38 }}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                                Add Currency
                            </Button>
                        )}
                        {uiPermissions.canAuditViewModel && (
                            <Button
                                variant="secondary"
                                onClick={onHistoryClick}
                                disabled={submitting}
                                className="d-inline-flex align-items-center gap-1"
                                style={{ height: 38 }}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" />
                                History
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardBody className="p-0">
                <TableView
                    data={data}
                    columns={columns}
                    actions={actions}
                    loading={loading}
                    bordered
                    emptyText={
                        searchTerm
                            ? `No currencies match "${searchTerm}".`
                            : 'No currencies have been configured yet.'
                    }
                    emptyAction={
                        uiPermissions.canCreate && !searchTerm && !loading
                            ? {
                                  label: 'Add First Currency',
                                  icon: 'solar:plus-broken',
                                  variant: 'primary',
                                  onClick: onAddClick
                              }
                            : null
                    }
                />

                {!loading && data.length > 0 && (
                    <div className="p-3 border-top">
                        <span className="text-muted">
                            Showing {data.length} of {totalRecords} currencies
                        </span>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default CurrencyTableSection;
