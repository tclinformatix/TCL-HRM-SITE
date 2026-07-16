'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Alert, Spinner, Table, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import dynamic from 'next/dynamic';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { boqBudgetingApi } from '../../../utils/budgetApi';
import ComposedAnalysisChart from './ComposedAnalysisChart';
import ItemAnalysisModal from './ItemAnalysisModal';
import AppButton from '@/components/ui/AppButton';

const getItemVersionData = (item, versionId) => {
    return (item.versions || []).find(v => String(v.version_id) === String(versionId));
};

const getVersionStatusTag = (status) => {
    if (!status) return null;
    let className = 'version-tag-superseded';
    const s = status.toLowerCase();
    if (s.includes('submit')) className = 'version-tag-submitted';
    if (s.includes('approve')) className = 'version-tag-approved';
    if (s.includes('draft')) className = 'version-tag-draft';
    
    return (
        <span className={`version-tag ${className} ms-2`}>
            {status}
        </span>
    );
};



const BudgetAnalysisSection = ({ budgetHeaderId, estimatedCost, grandTotal, canExport }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedChartItem, setSelectedChartItem] = useState(null);
    const [comparisonOpen, setComparisonOpen] = useState(false);

    // Filters State
    const [selectedItemType, setSelectedItemType] = useState('');
    const [selectedItemName, setSelectedItemName] = useState('');

    const [exporting, setExporting] = useState(false);

    const handleExportPDF = async () => {
        try {
            setExporting(true);
            const blob = await boqBudgetingApi.exportPDF(budgetHeaderId);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Budget_Version_Breakdown_${budgetHeaderId}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.error('Error exporting PDF:', err);
        } finally {
            setExporting(false);
        }
    };

    useEffect(() => {
        const fetchAnalysis = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await boqBudgetingApi.getAnalysis(budgetHeaderId, {
                    item_type: selectedItemType,
                    item_name: selectedItemName
                });
                setData(response);
            } catch (err) {
                console.error('Error fetching budget analysis:', err);
                setError(err.message || 'Failed to load analysis data.');
            } finally {
                setLoading(false);
            }
        };

        if (budgetHeaderId) {
            fetchAnalysis();
        }
    }, [budgetHeaderId, selectedItemType, selectedItemName]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (selectedItemType) count++;
        if (selectedItemName) count++;
        return count;
    }, [selectedItemType, selectedItemName]);

    const itemOptions = useMemo(() => {
        const items = data?.filters?.available_items || [];
        const filtered = selectedItemType
            ? items.filter(item => item.item_type === selectedItemType)
            : items;
        
        const unique = [];
        const seen = new Set();
        filtered.forEach(item => {
            if (!seen.has(item.item_name)) {
                seen.add(item.item_name);
                unique.push({
                    value: item.item_name,
                    label: item.item_name
                });
            }
        });
        return unique;
    }, [data?.filters?.available_items, selectedItemType]);

    const versions = data?.versions || [];
    const grandTotals = data?.grand_totals || [];

    const grandTotalQtyData = useMemo(() => {
        return versions.map(v => {
            const gtData = grandTotals.find(gt => String(gt.version_id) === String(v.id));
            return {
                label: v.label || `V${v.version_no}`,
                value: gtData ? parseFloat(gtData.total_planned_quantity) : 0
            };
        });
    }, [versions, grandTotals]);

    const grandTotalCostData = useMemo(() => {
        return versions.map(v => {
            const gtData = grandTotals.find(gt => String(gt.version_id) === String(v.id));
            return {
                label: v.label || `V${v.version_no}`,
                value: gtData ? parseFloat(gtData.total_planned_cost) : 0
            };
        });
    }, [versions, grandTotals]);

    const handleItemTypeChange = (e) => {
        const val = e.target.value;
        setSelectedItemType(val);
        setSelectedItemName(''); // Reset item name since type changed
    };

    if (loading) {
        return (
            <Card className="mb-4 border-0 shadow-sm">
                <CardBody className="d-flex flex-column align-items-center justify-content-center py-5">
                    <Spinner animation="border" variant="primary" className="mb-3" />
                    <span className="text-muted fw-medium">Loading analysis data...</span>
                </CardBody>
            </Card>
        );
    }

    if (error) {
        return (
            <Alert variant="danger" className="mb-4 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 text-danger" />
                <div>{error}</div>
            </Alert>
        );
    }

    const itemTypes = data?.item_types || [];

    const handleDownloadAllGrandTotals = async () => {
        try {
            const ApexCharts = (await import('apexcharts')).default;
            
            // Get both chart data URIs
            const qtyRes = await ApexCharts.exec('grand-total-qty-chart', 'dataURI');
            const costRes = await ApexCharts.exec('grand-total-cost-chart', 'dataURI');
            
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
                
                // Fill background matching the layout background
                ctx.fillStyle = '#f3f4f6';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                // Draw Qty Chart (left)
                ctx.drawImage(imgQty, padding, padding, w, h);
                
                // Draw Cost Chart (right)
                ctx.drawImage(imgCost, padding + w + gap, padding, w, h);
                
                // Trigger combined download
                const link = document.createElement('a');
                link.href = canvas.toDataURL('image/png');
                link.download = `Budget_Grand_Total_Analysis.png`;
                link.click();
            }
        } catch (err) {
            console.error('Error exporting combined grand total charts:', err);
        }
    };

    const flatRows = [];
    itemTypes.forEach((typeGroup) => {
        const items = typeGroup.items || [];
        items.forEach((item, index) => {
            flatRows.push({
                typeLabel: typeGroup.item_type_label || typeGroup.item_type,
                isFirstOfType: index === 0,
                typeRowCount: items.length,
                item: item
            });
        });
    });

    return (
        <div>
            {/* Header section with Title and Download Button */}
            <div className="d-flex align-items-center justify-content-between mb-3 mt-3">
                <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 text-dark fs-16">
                    <IconifyIcon icon="solar:chart-square-broken" className="text-primary fs-20" />
                    Budget Version Trend Analysis (Grand Total)
                </h5>
                <AppButton
                    variant="primary"
                    onClick={handleDownloadAllGrandTotals}
                >
                    <IconifyIcon icon="solar:download-broken" className="fs-14 me-1" />
                    Download Charts (PNG)
                </AppButton>
            </div>

            <Row className="g-3 mb-3">
                <Col lg={6}>
                    <ComposedAnalysisChart
                        chartId="grand-total-qty-chart"
                        title="Grand Total Quantity Trend"
                        data={grandTotalQtyData}
                        barColor="#4f46e5"
                        lineColor="#fbbf24"
                        yAxisTitle="Total Quantity"
                    />
                </Col>
                <Col lg={6}>
                    <ComposedAnalysisChart
                        chartId="grand-total-cost-chart"
                        title="Grand Total Cost Trend"
                        data={grandTotalCostData}
                        barColor="#2563eb"
                        lineColor="#fb923c"
                        yAxisTitle="Total Cost"
                    />
                </Col>
            </Row>

            {/* Versioned Comparison Table */}
            <Card className="analytics-table-card mt-4 mb-0 border-0">
                <style>{`
                    .analytics-table-card {
                        border-radius: 12px;
                        overflow: hidden;
                        border: 1px solid rgba(226, 232, 240, 0.8) !important;
                        box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05);
                        background: #ffffff;
                    }
                    .analytics-table {
                        border-collapse: separate !important;
                        border-spacing: 0 !important;
                        width: 100%;
                        margin-bottom: 0;
                    }
                    .analytics-table th {
                        background: #f8fafc !important;
                        color: #475569 !important;
                        font-weight: 600 !important;
                        font-size: 11px !important;
                        text-transform: uppercase !important;
                        letter-spacing: 0.05em !important;
                        border-bottom: 2px solid #e2e8f0 !important;
                        border-right: 1px solid #e2e8f0 !important;
                        padding: 12px 16px !important;
                    }
                    .analytics-table th:last-child {
                        border-right: none !important;
                    }
                    .analytics-table td {
                        padding: 14px 16px !important;
                        border-bottom: 1px solid #f1f5f9 !important;
                        border-right: 1px solid #f1f5f9 !important;
                        color: #334155 !important;
                        font-size: 13px !important;
                        transition: all 0.2s ease !important;
                    }
                    .analytics-table td:last-child {
                        border-right: none !important;
                    }
                    .analytics-table tr:hover td {
                        background-color: #f8fafc !important;
                    }
                    .analytics-type-cell {
                        background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%) !important;
                        font-weight: 700 !important;
                        color: #475569 !important;
                        letter-spacing: 0.02em !important;
                        text-align: center !important;
                        border-right: 2px solid #cbd5e1 !important;
                    }
                    .analytics-version-header {
                        background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%) !important;
                        border-bottom: 1px solid #e2e8f0 !important;
                    }
                    .analytics-qty-cost-header {
                        background: #f8fafc !important;
                        font-size: 10px !important;
                        color: #64748b !important;
                        font-weight: 600 !important;
                    }
                    .analytics-trend-badge {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        padding: 2px 6px;
                        border-radius: 4px;
                        font-size: 10px;
                        font-weight: 600;
                        gap: 2px;
                    }
                    .analytics-trend-up {
                        background-color: #d1fae5;
                        color: #065f46;
                    }
                    .analytics-trend-down {
                        background-color: #fee2e2;
                        color: #991b1b;
                    }
                    .version-tag {
                        display: inline-block;
                        padding: 2px 8px;
                        border-radius: 20px;
                        font-size: 9px;
                        font-weight: 700;
                        text-transform: uppercase;
                        letter-spacing: 0.03em;
                    }
                    .version-tag-superseded {
                        background-color: #e2e8f0;
                        color: #475569;
                    }
                    .version-tag-submitted {
                        background-color: #dbeafe;
                        color: #1e40af;
                    }
                    .version-tag-approved {
                        background-color: #d1fae5;
                        color: #065f46;
                    }
                    .version-tag-draft {
                        background-color: #fef3c7;
                        color: #92400e;
                    }
                    .cost-row td {
                        border-bottom: 2px solid #e2e8f0 !important;
                    }

                    /* Dark Mode Theme Overrides */
                    [data-bs-theme="dark"] .analytics-table-card {
                        background-color: #1a1d21 !important;
                        border-color: #2b3035 !important;
                    }
                    [data-bs-theme="dark"] .analytics-table-card .text-dark {
                        color: #e3e6eb !important;
                    }
                    [data-bs-theme="dark"] .analytics-table th {
                        background-color: #0f1114 !important;
                        color: #cbd5e1 !important;
                        border-color: #2b3035 !important;
                    }
                    [data-bs-theme="dark"] .analytics-table td {
                        color: #cbd5e1 !important;
                        border-color: #2b3035 !important;
                    }
                    [data-bs-theme="dark"] .analytics-type-cell {
                        background: #0f1114 !important;
                        color: #cbd5e1 !important;
                        border-right-color: #3b424a !important;
                    }
                    [data-bs-theme="dark"] .analytics-version-header {
                        background: #0f1114 !important;
                        border-bottom-color: #2b3035 !important;
                    }
                    [data-bs-theme="dark"] .analytics-qty-cost-header {
                        background-color: #0f1114 !important;
                        color: #94a3b8 !important;
                    }
                    [data-bs-theme="dark"] .analytics-table tr:hover td {
                        background-color: #212529 !important;
                    }
                    [data-bs-theme="dark"] .analytics-table .table-light td {
                        background-color: #0f1114 !important;
                        color: #cbd5e1 !important;
                    }
                    [data-bs-theme="dark"] .analytics-table .text-slate-700 {
                        color: #cbd5e1 !important;
                    }
                    [data-bs-theme="dark"] .cost-row td {
                        border-bottom-color: #3b424a !important;
                    }
                `}</style>
                <CardHeader className={`py-3 bg-transparent d-flex align-items-center justify-content-between ${comparisonOpen ? 'border-bottom' : 'border-bottom-0'}`}>
                    <button
                        type="button"
                        className="btn btn-link p-0 border-0 shadow-none text-decoration-none d-flex align-items-center gap-2 text-dark"
                        onClick={() => setComparisonOpen((isOpen) => !isOpen)}
                        aria-expanded={comparisonOpen}
                    >
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-18" />
                        <span className="fw-bold fs-15">Item-wise Version Comparison</span>
                        <IconifyIcon
                            icon={comparisonOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                            className="fs-16 text-muted"
                        />
                    </button>
                </CardHeader>
                <Collapse in={comparisonOpen}>
                    <div>
                        <div className="px-3 py-2 border-bottom bg-light-subtle">
                    <Row className="g-2 align-items-center">
                        <Col xs={12} md={3}>
                            <UniversalSearchableDropdown
                                className="w-100"
                                options={data?.filters?.available_item_types || []}
                                value={selectedItemType}
                                onChange={handleItemTypeChange}
                                placeholder="Filter by Type"
                                showIcon={false}
                                compact
                            />
                        </Col>
                        <Col xs={12} md={4}>
                            <UniversalSearchableDropdown
                                className="w-100"
                                options={itemOptions}
                                value={selectedItemName}
                                onChange={(e) => setSelectedItemName(e.target.value)}
                                placeholder="Filter by Item"
                                showIcon={false}
                                compact
                            />
                        </Col>
                        <Col xs={12} md={5} className="d-flex align-items-center justify-content-end gap-2">
                            <AppButton
                                variant="outline-secondary"
                                onClick={() => {
                                    setSelectedItemType('');
                                    setSelectedItemName('');
                                }}
                                style={{ height: 38 }}
                                disabled={!selectedItemType && !selectedItemName}
                                className="d-inline-flex align-items-center gap-1 btn-sm fw-semibold"
                            >
                                <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                                Reset Filters
                            </AppButton>
                            {canExport && (
                                <AppButton
                                    variant="primary"
                                    onClick={handleExportPDF}
                                    disabled={exporting}
                                    className="d-inline-flex align-items-center gap-1 btn-sm fw-semibold"
                                    style={{ height: 38 }}
                                >
                                    {exporting ? (
                                        <>
                                            <Spinner animation="border" size="sm" className="me-1" style={{ width: '12px', height: '12px' }} />
                                            Exporting...
                                        </>
                                    ) : (
                                        <>
                                            <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                            Export Report (PDF)
                                        </>
                                    )}
                                </AppButton>
                            )}
                        </Col>
                    </Row>
                        </div>
                        <CardBody className="p-0">
                    <div className="table-responsive">
                        <Table hover className="analytics-table align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="align-middle text-center" style={{ width: '150px' }}>Item Type</th>
                                    <th className="align-middle">Item Name</th>
                                    <th className="align-middle text-center" style={{ width: '80px' }}>Metric</th>
                                    {versions.map(v => (
                                        <th key={v.id} className="text-center analytics-version-header py-2" style={{ minWidth: '130px' }}>
                                            <div className="d-flex align-items-center justify-content-center">
                                                <span className="fw-bold text-dark fs-12">{v.label || `V${v.version_no}`}</span>
                                            </div>
                                        </th>
                                    ))}
                                    <th className="align-middle text-center" style={{ width: '100px' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {flatRows.map((row, idx) => (
                                    <React.Fragment key={`${row.typeLabel}-${row.item.item_id}-${idx}`}>
                                        {/* Qty Row */}
                                        <tr>
                                            {row.isFirstOfType && (
                                                <td rowSpan={row.typeRowCount * 2} className="analytics-type-cell align-middle text-capitalize text-center">
                                                    <span className="fs-13 fw-bold text-dark">{row.typeLabel}</span>
                                                </td>
                                            )}
                                            <td rowSpan={2} className="fw-semibold text-slate-700 align-middle">{row.item.item_name}</td>
                                            <td className="text-muted fw-bold text-center py-2">Qty</td>
                                            {versions.map(v => {
                                                const verData = getItemVersionData(row.item, v.id);
                                                if (!verData) {
                                                    return (
                                                        <td key={v.id} className="text-center text-muted font-monospace py-2">
                                                            —
                                                        </td>
                                                    );
                                                }

                                                const formattedQty = Number(verData.total_planned_quantity).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
                                                const isQtyUp = verData.quantity_trend === 'up';
                                                const isQtyDown = verData.quantity_trend === 'down';

                                                return (
                                                    <td key={v.id} className="text-center py-2 font-monospace fs-12 align-middle position-relative">
                                                        <span className="text-dark fw-semibold">{formattedQty}</span>
                                                        {(isQtyUp || isQtyDown) && (
                                                            <span className="position-absolute end-0 top-50 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center" style={{ width: '20px', height: '20px' }}>
                                                                {isQtyUp && <span className="fw-bold text-success fs-20">+</span>}
                                                                {isQtyDown && <span className="fw-bold text-danger fs-20">–</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td rowSpan={2} className="text-center align-middle">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 fs-11 py-1 px-2 fw-semibold"
                                                    onClick={() => setSelectedChartItem(row.item.item_name)}
                                                >
                                                    <IconifyIcon icon="solar:chart-square-broken" className="fs-14" />
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                        {/* Cost Row */}
                                        <tr className="cost-row">
                                            <td className="text-muted fw-bold text-center py-2">Cost</td>
                                            {versions.map(v => {
                                                const verData = getItemVersionData(row.item, v.id);
                                                if (!verData) {
                                                    return (
                                                        <td key={v.id} className="text-center text-muted font-monospace py-2">
                                                            —
                                                        </td>
                                                    );
                                                }

                                                const formattedCost = Number(verData.total_planned_cost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
                                                const isCostUp = verData.cost_trend === 'up';
                                                const isCostDown = verData.cost_trend === 'down';

                                                return (
                                                    <td key={v.id} className="text-center py-2 font-monospace fs-12 align-middle position-relative">
                                                        <span className="text-dark fw-semibold">{formattedCost}</span>
                                                        {(isCostUp || isCostDown) && (
                                                            <span className="position-absolute end-0 top-50 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center" style={{ width: '20px', height: '20px' }}>
                                                                {isCostUp && <span className="fw-bold text-success fs-20">+</span>}
                                                                {isCostDown && <span className="fw-bold text-danger fs-20">–</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    </React.Fragment>
                                ))}
                                {flatRows.length > 0 && (
                                    <>
                                        {/* Grand Total Qty Row */}
                                        <tr className="table-light fw-bold" style={{ borderTop: '2px solid var(--bs-border-color, #cbd5e1)' }}>
                                            <td colSpan={2} rowSpan={2} className="text-center fw-bold text-dark py-2 align-middle bg-light" style={{ borderRight: '1px solid var(--bs-border-color, #e2e8f0)' }}>
                                                Grand Total
                                            </td>
                                            <td className="text-muted fw-bold text-center py-2 fs-11">Qty</td>
                                            {versions.map(v => {
                                                const gtData = grandTotals.find(gt => String(gt.version_id) === String(v.id));
                                                if (!gtData) {
                                                    return <td key={v.id} className="text-center text-muted font-monospace py-2 fs-12">—</td>;
                                                }
                                                const formattedQty = Number(gtData.total_planned_quantity).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
                                                const isQtyUp = gtData.quantity_trend === 'up';
                                                const isQtyDown = gtData.quantity_trend === 'down';

                                                return (
                                                    <td key={v.id} className="text-center py-2 font-monospace fs-12 align-middle position-relative">
                                                        <span className="text-dark fw-bold">{formattedQty}</span>
                                                        {(isQtyUp || isQtyDown) && (
                                                            <span className="position-absolute end-0 top-50 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center" style={{ width: '20px', height: '20px' }}>
                                                                {isQtyUp && <span className="fw-bold text-success fs-20">+</span>}
                                                                {isQtyDown && <span className="fw-bold text-danger fs-20">–</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td rowSpan={2} className="bg-light" style={{ borderLeft: '1px solid var(--bs-border-color, #cbd5e1)' }} />
                                        </tr>
                                        {/* Grand Total Cost Row */}
                                        <tr className="table-light fw-bold" style={{ borderBottom: '2px solid var(--bs-border-color, #cbd5e1)' }}>
                                            <td className="text-muted fw-bold text-center py-2 fs-11">Cost</td>
                                            {versions.map(v => {
                                                const gtData = grandTotals.find(gt => String(gt.version_id) === String(v.id));
                                                if (!gtData) {
                                                    return <td key={v.id} className="text-center text-muted font-monospace py-2 fs-12">—</td>;
                                                }
                                                const formattedCost = Number(gtData.total_planned_cost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
                                                const isCostUp = gtData.cost_trend === 'up';
                                                const isCostDown = gtData.cost_trend === 'down';

                                                return (
                                                    <td key={v.id} className="text-center py-2 font-monospace fs-12 align-middle position-relative">
                                                        <span className="text-dark fw-bold">{formattedCost}</span>
                                                        {(isCostUp || isCostDown) && (
                                                            <span className="position-absolute end-0 top-50 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center" style={{ width: '20px', height: '20px' }}>
                                                                {isCostUp && <span className="fw-bold text-success fs-20">+</span>}
                                                                {isCostDown && <span className="fw-bold text-danger fs-20">–</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    </>
                                )}
                                {flatRows.length === 0 && (
                                    <tr>
                                        <td colSpan={4 + versions.length} className="text-center text-muted py-4 fs-13">
                                            No item comparison data available.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </div>
                        </CardBody>
                    </div>
                </Collapse>
            </Card>

            <ItemAnalysisModal
                show={!!selectedChartItem}
                onHide={() => setSelectedChartItem(null)}
                itemName={selectedChartItem}
                budgetHeaderId={budgetHeaderId}
            />
        </div>
    );
};

export default BudgetAnalysisSection;
