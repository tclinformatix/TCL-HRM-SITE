import { Table, Spinner, InputGroup, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import EmptyState from './EmptyState';
import PaginationBar from '@/components/table/PaginationBar';

/**
 * Standard list layout shared by data-driven steps (tax codes, sub-ledger
 * policies, subsidiary entities, …): search bar + create action, a hover table,
 * and consistent loading / empty states.
 *
 * Props:
 *  - loading, items, columns: [{ key, header, render(row, idx), style }]
 *  - search, onSearch, searchPlaceholder
 *  - canCreate, onCreate, createLabel
 *  - emptyIcon, emptyTitle, emptySubtitle
 *  - rightActions: extra header buttons (e.g. History)
 *  - footerNote
 *  - pagination: { currentPage, totalPage, totalRecords }
 *  - pageSize
 *  - onPageChange
 *  - onPageSizeChange
 */
const DataTablePanel = ({
    loading,
    items = [],
    columns = [],
    search = '',
    onSearch,
    searchPlaceholder = 'Search…',
    canCreate = false,
    onCreate,
    createLabel = 'Add',
    emptyIcon = 'solar:inbox-broken',
    emptyTitle = 'No records found',
    emptySubtitle = '',
    rightActions = null,
    footerNote,
    pagination = null,
    pageSize = 20,
    onPageChange,
    onPageSizeChange,
}) => {
    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2 text-muted">Loading…</p>
            </div>
        );
    }

    return (
        <>
            <div className="py-3 border-bottom">
                <Row className="g-2 align-items-center justify-content-end">
                    <Col md={4} className="d-flex justify-content-end gap-2">
                        {rightActions}
                        {canCreate && onCreate && (
                            <AppButton variant="primary" onClick={onCreate}>
                                <IconifyIcon icon="solar:plus-broken" className="" />
                                {createLabel}
                            </AppButton>
                        )}
                    </Col>

                    <Col md={8} lg={6} xl={4}>
                        {onSearch && (
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder={searchPlaceholder}
                                    value={search}
                                    onChange={(e) => onSearch(e.target.value)}
                                />
                            </InputGroup>
                        )}
                    </Col>
                </Row>
            </div>

            {items.length === 0 ? (
                <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle}
                    subtitle={emptySubtitle}
                    actionLabel={canCreate ? createLabel : undefined}
                    onAction={canCreate ? onCreate : undefined}
                />
            ) : (
                <>
                    <div className="table-responsive">
                        <Table className="align-middle text-nowrap table-hover mb-0">
                            <thead className="bg-light-subtle">
                                <tr>
                                    <th style={{ width: 50 }}>#</th>
                                    {columns.map((c) => (
                                        <th key={c.key} style={c.style}>{c.header}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((row, idx) => {
                                    const serial = pagination ? (pagination.currentPage - 1) * pageSize + idx + 1 : idx + 1;
                                    return (
                                        <tr key={row.id ?? row.pk ?? idx}>
                                            <td>{serial}</td>
                                            {columns.map((c) => (
                                                <td key={c.key}>{c.render ? c.render(row, idx) : row[c.key]}</td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </div>
                    {pagination && pagination.totalRecords > 0 && (
                        <div className="p-3 border-top">
                            <PaginationBar
                                info={pagination}
                                onPage={onPageChange}
                                pageSize={pageSize}
                                onPageSizeChange={onPageSizeChange}
                            />
                        </div>
                    )}
                </>
            )}

            {footerNote && <div className="p-3 border-top"><span className="text-muted">{footerNote}</span></div>}
        </>
    );
};

export default DataTablePanel;