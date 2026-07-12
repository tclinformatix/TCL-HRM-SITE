'use client';

import React, { useState, useEffect } from 'react';
import { Modal, Spinner, Row, Col, Alert } from 'react-bootstrap';
import { boqBudgetingApi } from '../../../utils/budgetApi';
import AppButton from '@/components/ui/AppButton';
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
        if (!data || !data.versions || !data.item_types) return {
 qtyData: [],
costData: [] 
};

        // Find the specific item we queried for
        let foundItem = null;
        for (const type of data.item_types) {
            const item = (type.items || []).find(it => it.item_name === itemName);
            if (item) {
                foundItem = item;
                break;
            }
        }

        if (!foundItem) return {
 qtyData: [],
costData: [] 
};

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

        return {
 qtyData,
costData 
};
    }, [data, itemName]);

    const handleDownloadAll = async () => {
        try {
            const ApexCharts = (await import('apexcharts')).default;
            
            // Get both chart data URIs
            const qtyRes = await ApexCharts.exec('qty-comparison-chart', 'dataURI');
            const costRes = await ApexCharts.exec('cost-comparison-chart', 'dataURI');
            
            if (qtyRes && qtyRes.imgURI && costRes && costRes.imgURI) {
                const imgQty = new Image();
                const imgCost = new Image();
                
                const loadPromise = new Promise((resolve, reject) => {
                    let loaded = 0;
                    const check = () => {
                        loaded++;
                        if (loaded === 2) resolve();
                    };
                    imgQty.onload = check;
                    imgCost.onload = check;
                    imgQty.onerror = reject;
                    imgCost.onerror = reject;
                });
                
                imgQty.src = qtyRes.imgURI;
                imgCost.src = costRes.imgURI;
                
                await loadPromise;
                
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                const gap = 16;
                const padding = 20;
                const w = imgQty.naturalWidth || imgQty.width || 600;
                const h = imgQty.naturalHeight || imgQty.height || 350;
                
                canvas.width = w * 2 + gap + padding * 2;
                canvas.height = h + padding * 2;
                
                // Fill background matching the modal Body layout background
                ctx.fillStyle = '#f3f4f6';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                // Draw Qty Chart (left)
                ctx.drawImage(imgQty, padding, padding, w, h);
                
                // Draw Cost Chart (right)
                ctx.drawImage(imgCost, padding + w + gap, padding, w, h);
                
                // Trigger combined download
                const link = document.createElement('a');
                link.href = canvas.toDataURL('image/png');
                link.download = `${itemName.replace(/\s+/g, '_')}_Budget_Analysis.png`;
                link.click();
            }
        } catch (err) {
            console.error('Error exporting combined charts image:', err);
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
                <style>{`
                    .apexcharts-tooltip.apexcharts-theme-dark {
                        background: #1e293b !important;
                        border: 1px solid #334155 !important;
                    }
                    .apexcharts-tooltip.apexcharts-theme-dark .apexcharts-tooltip-title {
                        background: #0f172a !important;
                        border-bottom: 1px solid #334155 !important;
                        color: #f1f5f9 !important;
                    }
                    .apexcharts-tooltip.apexcharts-theme-dark * {
                        color: #f1f5f9 !important;
                    }
                `}</style>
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
