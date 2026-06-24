'use client';

import React, { useState, useEffect } from 'react';
import { Modal, Spinner, Row, Col, Alert } from 'react-bootstrap';
import { boqBudgetingApi } from '../../../utils/budgetApi';
import AppButton from '@/components/AppButton';
import ComposedAnalysisChart from './ComposedAnalysisChart';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ItemAnalysisModal = ({ show, onHide, itemName, budgetHeaderId }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!show || !itemName || !budgetHeaderId) return;

        const fetchItemAnalysis = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await boqBudgetingApi.getAnalysis(budgetHeaderId, {
                    item_name: itemName
                });
                setData(response);
            } catch (err) {
                console.error('Error fetching item analysis:', err);
                setError(err.message || 'Failed to load chart data.');
            } finally {
                setLoading(false);
            }
        };

        fetchItemAnalysis();
    }, [show, itemName, budgetHeaderId]);

    const chartData = React.useMemo(() => {
        if (!data || !data.versions || !data.item_types) return { qtyData: [], costData: [] };

        // Find the specific item we queried for
        let foundItem = null;
        for (const type of data.item_types) {
            const item = (type.items || []).find(it => it.item_name === itemName);
            if (item) {
                foundItem = item;
                break;
            }
        }

        if (!foundItem) return { qtyData: [], costData: [] };

        const qtyData = [];
        const costData = [];

        data.versions.forEach(v => {
            const verVal = (foundItem.versions || []).find(iv => String(iv.version_id) === String(v.id));
            const label = v.label || `V${v.version_no}`;
            
            qtyData.push({
                label,
                value: verVal ? parseFloat(verVal.total_planned_quantity) : 0
            });
            costData.push({
                label,
                value: verVal ? parseFloat(verVal.total_planned_cost) : 0
            });
        });

        return { qtyData, costData };
    }, [data, itemName]);

    const handleDownloadAll = async () => {
        try {
            const ApexCharts = (await import('apexcharts')).default;
            
            // Download Qty Chart
            const qtyRes = await ApexCharts.exec('qty-comparison-chart', 'dataURI');
            if (qtyRes && qtyRes.imgURI) {
                const link = document.createElement('a');
                link.href = qtyRes.imgURI;
                link.download = `${itemName.replace(/\s+/g, '_')}_Quantity_Comparison.png`;
                link.click();
            }

            // Safe timeout to avoid browser blocking multiple downloads
            setTimeout(async () => {
                const costRes = await ApexCharts.exec('cost-comparison-chart', 'dataURI');
                if (costRes && costRes.imgURI) {
                    const link = document.createElement('a');
                    link.href = costRes.imgURI;
                    link.download = `${itemName.replace(/\s+/g, '_')}_Cost_Comparison.png`;
                    link.click();
                }
            }, 300);
        } catch (err) {
            console.error('Error exporting charts:', err);
        }
    };

    return (
        <Modal
            show={show}
            onHide={onHide}
            size="xl"
            centered
            backdrop="static"
            contentClassName="border-0 shadow"
        >
            <Modal.Header closeButton className="bg-light py-3">
                <Modal.Title className="fs-15 fw-bold text-dark">
                    Budget Analysis: <span className="text-primary">{itemName}</span>
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="bg-light p-4">
                {loading ? (
                    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-2">
                        <Spinner animation="border" variant="primary" />
                        <span className="text-muted fs-13">Loading analysis charts...</span>
                    </div>
                ) : error ? (
                    <Alert variant="danger" className="mb-0">
                        {error}
                    </Alert>
                ) : (
                    <Row className="g-3">
                        <Col lg={6}>
                            <ComposedAnalysisChart
                                chartId="qty-comparison-chart"
                                title="Quantity Comparison"
                                data={chartData.qtyData}
                                barColor="#4f46e5"
                                lineColor="#fbbf24"
                                yAxisTitle="Quantity"
                            />
                        </Col>
                        <Col lg={6}>
                            <ComposedAnalysisChart
                                chartId="cost-comparison-chart"
                                title="Cost Comparison"
                                data={chartData.costData}
                                barColor="#2563eb"
                                lineColor="#fb923c"
                                yAxisTitle="Cost"
                            />
                        </Col>
                    </Row>
                )}
            </Modal.Body>
            <Modal.Footer className="bg-light py-2 d-flex justify-content-end gap-2">
                <AppButton
                    variant="primary"
                    onClick={handleDownloadAll}
                    disabled={loading || error || !data}
                >
                    <IconifyIcon icon="solar:download-broken" className="fs-14" />
                    Download Charts (PNG)
                </AppButton>
                <AppButton variant="outline-secondary" onClick={onHide}>
                    Close
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default ItemAnalysisModal;
