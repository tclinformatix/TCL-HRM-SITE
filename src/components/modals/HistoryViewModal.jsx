import { useState, useEffect } from "react";
import { Modal, Button, Alert, Spinner, Card, Badge, Collapse } from "react-bootstrap";
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatTime from "@/utils/formatTime";
import ChangesTable from "../../app/(admin)/accounting/accounting-configuration/components/ChangesTable";

const HistoryViewModal = ({
    show,
    onHide,
    fetchData,
}) => {
    const [historyData, setHistoryData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [expandedKeys, setExpandedKeys] = useState(new Set());

    useEffect(() => {        
        // Reset state when modal closes
        if (!show) {
            setHistoryData(null);
            setError('');
            setExpandedKeys(new Set());
        }
        else loadHistoryData();
    }, [show]);

    const loadHistoryData = async () => {
        setLoading(true);
        setError('');
        
        try {
            const data = await fetchData();
            
            setHistoryData(data);
            
            // Auto-expand the first year and month for better UX
            // if (data?.history && Object.keys(data.history).length > 0) {
            //     const sortedData = Object.keys(historyData.history).sort((a, b) => b - a);
            //     const firstYear = Object.keys(sortedData.history)[0];
            //     const firstMonth = Object.keys(data.history[firstYear])[0];
            //     setExpandedKeys(new Set([firstYear, `${firstYear}-${firstMonth}`]));
            // }
        } catch (err) {
            setError(err.message || 'Failed to load history data');
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (key) => {
        setExpandedKeys(prev => {
            const newSet = new Set(prev);
            if (newSet.has(key)) {
                newSet.delete(key);
            } else {
                newSet.add(key);
            }
            return newSet;
        });
    };

    const getActionBadgeVariant = (action) => {
        switch (action?.toUpperCase()) {
            case 'CREATE':
                return 'success';
            case 'UPDATE':
                return 'primary';
            case 'DELETE':
                return 'danger';
            default:
                return 'secondary';
        }
    };

    const getActionIcon = (action) => {
        switch (action?.toUpperCase()) {
            case 'CREATE':
                return 'solar:add-circle-bold';
            case 'UPDATE':
                return 'solar:pen-2-bold';
            case 'DELETE':
                return 'solar:trash-bin-minimalistic-bold';
            default:
                return 'solar:history-bold';
        }
    };

    const renderHistoryTree = () => {
        if (!historyData?.history) {
            return (
                <Alert variant="info" className="mb-0">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    No history records found
                </Alert>
            );
        }

        const years = Object.keys(historyData.history).sort((a, b) => b - a);

        return (
            <div className="history-tree">
                {years.map((year) => {
                    const isYearExpanded = expandedKeys.has(year);
                    const months = Object.keys(historyData.history[year]).sort((a, b) => {
                        const monthOrder = ['January', 'February', 'March', 'April', 'May', 'June', 
                                          'July', 'August', 'September', 'October', 'November', 'December'];
                        return monthOrder.indexOf(b) - monthOrder.indexOf(a);
                    });
                    
                    // Count total records in year
                    const yearRecordCount = months.reduce((sum, month) => {
                        return sum + Object.keys(historyData.history[year][month]).reduce((daySum, day) => {
                            return daySum + historyData.history[year][month][day].length;
                        }, 0);
                    }, 0);

                    return (
                        <Card key={year} className="mb-2 border">
                            <Card.Header 
                                className="bg-light d-flex justify-content-between align-items-center py-2"
                                onClick={() => toggleExpand(year)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="d-flex align-items-center">
                                    <IconifyIcon 
                                        icon={isYearExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'} 
                                        className={"me-2 text-primary"}
                                    />
                                    <IconifyIcon icon="solar:calendar-bold" className="me-2 text-secondary" />
                                    <strong>{year}</strong>
                                </div>
                                <Badge bg="secondary" pill>{yearRecordCount} records</Badge>
                            </Card.Header>

                            <Collapse in={isYearExpanded}>
                                <Card.Body className="p-2">
                                    {months.map((month) => {
                                        const monthKey = `${year}-${month}`;
                                        const isMonthExpanded = expandedKeys.has(monthKey);
                                        const days = Object.keys(historyData.history[year][month]).sort((a, b) => b - a);
                                        
                                        // Count total records in month
                                        const monthRecordCount = days.reduce((sum, day) => {
                                            return sum + historyData.history[year][month][day].length;
                                        }, 0);

                                        return (
                                            <Card key={monthKey} className="mb-2 border-0 shadow-sm">
                                                <Card.Header 
                                                    className="bg-white cursor-pointer d-flex justify-content-between align-items-center py-2"
                                                    onClick={() => toggleExpand(monthKey)}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon 
                                                            icon={isMonthExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'} 
                                                            className="me-2 text-info"
                                                            style={{ fontSize: '0.9rem' }}
                                                        />
                                                        <IconifyIcon icon="solar:calendar-mark-bold" className="me-2 text-info" style={{ fontSize: '0.9rem' }} />
                                                        <span className="fw-semibold">{month}</span>
                                                    </div>
                                                    <Badge bg="info" pill>{monthRecordCount} records</Badge>
                                                </Card.Header>

                                                <Collapse in={isMonthExpanded}>
                                                    <Card.Body className="p-2">
                                                        {days.map((day) => {
                                                            const dayKey = `${monthKey}-${day}`;
                                                            const isDayExpanded = expandedKeys.has(dayKey);
                                                            const records = historyData.history[year][month][day];

                                                            return (
                                                                <Card key={dayKey} className="mb-2 border">
                                                                    <Card.Header 
                                                                        className="bg-light cursor-pointer d-flex justify-content-between align-items-center py-2"
                                                                        onClick={() => toggleExpand(dayKey)}
                                                                        style={{ cursor: 'pointer' }}
                                                                    >
                                                                        <div className="d-flex align-items-center">
                                                                            <IconifyIcon 
                                                                                icon={isDayExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'} 
                                                                                className="me-2"
                                                                                style={{ fontSize: '0.85rem' }}
                                                                            />
                                                                            <IconifyIcon icon="solar:calendar-date-bold" className="me-2" style={{ fontSize: '0.85rem' }} />
                                                                            <span>{month} {day}, {year}</span>
                                                                        </div>
                                                                        <Badge bg="dark" pill>{records.length} records</Badge>
                                                                    </Card.Header>

                                                                    <Collapse in={isDayExpanded}>
                                                                        <Card.Body className="p-0">
                                                                            <div className="list-group list-group-flush">
                                                                                {records.map((record, index) => (
                                                                                    <div 
                                                                                        key={record.id || index}
                                                                                        className="list-group-item"
                                                                                    >
                                                                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                                                                            <div className="d-flex align-items-center">
                                                                                                <IconifyIcon 
                                                                                                    icon={getActionIcon(record.action)} 
                                                                                                    className="me-2"
                                                                                                    style={{ fontSize: '1.2rem' }}
                                                                                                />
                                                                                                <div>
                                                                                                    <Badge 
                                                                                                        bg={getActionBadgeVariant(record.action)}
                                                                                                        className="me-2"
                                                                                                    >
                                                                                                        {record.action_display || record.action}
                                                                                                    </Badge>
                                                                                                    <small className="text-muted">
                                                                                                        {formatTime(record.time)}
                                                                                                    </small>
                                                                                                </div>
                                                                                            </div>
                                                                                        </div>

                                                                                        <div className="mb-2">
                                                                                            <small className="text-muted d-block">
                                                                                                <IconifyIcon icon="solar:user-bold" className="me-1" />
                                                                                                Performed by: <strong>{record.performed_by}</strong>
                                                                                            </small>
                                                                                        </div>

                                                                                        {record.summary && (
                                                                                            <div className="mb-2">
                                                                                                <small className="text-dark">
                                                                                                    {record.summary}
                                                                                                </small>
                                                                                            </div>
                                                                                        )}

                                                                                        {record.changes_made && record.changes_made.length > 0 && (
                                                                                            <>
                                                                                            <ChangesTable changes={record.changes_made}/> 
                                                                                            {/* <div className="mt-2 ps-3">
                                                                                                <small className="text-muted d-block mb-1">
                                                                                                    <strong>Changes ({record.changes_count}):</strong>
                                                                                                </small>
                                                                                                <ul className="mb-0" style={{ fontSize: '0.85rem' }}>
                                                                                                    {record.changes_made.map((change, idx) => (
                                                                                                        <li key={idx} className="mb-1">
                                                                                                            <span className="text-muted">{change.display}</span>
                                                                                                        </li>
                                                                                                    ))}
                                                                                                </ul>
                                                                                            </div> */}
                                                                                            </>
                                                                                        )}
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </Card.Body>
                                                                    </Collapse>
                                                                </Card>
                                                            );
                                                        })}
                                                    </Card.Body>
                                                </Collapse>
                                            </Card>
                                        );
                                    })}
                                </Card.Body>
                            </Collapse>
                        </Card>
                    );
                })}
            </div>
        );
    };

    return (
        <Modal show={show} onHide={onHide} size="xl" centered scrollable>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:history-bold" className="me-2" />
                    History - {historyData?.model_name || 'Records'}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {/* Summary Section */}
                {historyData && !loading && (
                    <Alert variant="light" className="mb-3 border">
                        <div className="d-flex justify-content-between align-items-center flex-wrap">
                            <div>
                                <IconifyIcon icon="solar:document-text-bold" className="me-2" />
                                <strong>Model:</strong> {historyData.model_name}
                            </div>
                            <div className="mt-2 mt-md-0">
                                <Badge bg="primary" className="me-2">
                                    <IconifyIcon icon="solar:database-bold" className="me-1" />
                                    {historyData.total_changes || 0} Total Changes
                                </Badge>
                                <Badge bg="info">
                                    <IconifyIcon icon="solar:layers-minimalistic-bold" className="me-1" />
                                    {historyData.total_instances_affected || 0} Instances Affected
                                </Badge>
                            </div>
                        </div>
                    </Alert>
                )}

                {/* Loading State */}
                {loading && (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-3 text-muted">Loading history data...</p>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <Alert variant="danger" dismissible onClose={() => setError('')}>
                        <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
                        {error}
                    </Alert>
                )}

                {/* History Tree */}
                {!loading && !error && renderHistoryTree()}

                {/* Helper Info */}
                {!loading && !error && historyData && (
                    <Alert variant="info" className="mb-0 mt-3">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-bold" className="me-2 mt-1" />
                            <div>
                                <strong>Tips:</strong>
                                <ul className="mb-0 mt-1" style={{ fontSize: '0.9rem' }}>
                                    <li>Click on any year, month, or date to expand/collapse records</li>
                                    <li>Records are organized chronologically with the most recent first</li>
                                    <li>Each record shows the action type, performer, and detailed changes</li>
                                </ul>
                            </div>
                        </div>
                    </Alert>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    <IconifyIcon icon="solar:close-circle-bold" className="me-1" />
                    Close
                </Button>
                {!loading && historyData && (
                    <Button variant="primary" onClick={loadHistoryData}>
                        <IconifyIcon icon="solar:refresh-bold" className="me-1" />
                        Refresh
                    </Button>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default HistoryViewModal;