'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardBody, CardHeader, Col, Row, ProgressBar, Alert, Spinner, Table, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import dynamic from 'next/dynamic';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import { boqBudgetingApi } from '../../../utils/budgetApi';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });
import ItemAnalysisModal from './ItemAnalysisModal';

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



const BudgetAnalysisSection = ({ budgetHeaderId, estimatedCost, grandTotal }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedChartItem, setSelectedChartItem] = useState(null);

    // Filters State
    const [selectedItemType, setSelectedItemType] = useState('');
    const [selectedItemName, setSelectedItemName] = useState('');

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

    const versions = data?.versions || [];
    const itemTypes = data?.item_types || [];
    const grandTotals = data?.grand_totals || [];

    // Latest version calculations
    const latestGrandTotal = grandTotals.length > 0 ? grandTotals[grandTotals.length - 1] : null;
    const latestPlannedCost = latestGrandTotal ? Number(latestGrandTotal.total_planned_cost) : 0;
    
    // Utilization calculations
    const utilizationRate = estimatedCost > 0 ? (latestPlannedCost / estimatedCost) * 100 : 0;
    const isOverBudget = latestPlannedCost > estimatedCost;

    // Get progress bar color based on utilization rate
    const getProgressBarVariant = (rate) => {
        if (rate > 100) return 'danger';
        if (rate > 90) return 'warning';
        return 'success';
    };

    // Chart 1: Donut Chart - Budget Distribution by Categories
    const categoryLabels = itemTypes.map(t => t.item_type_label || t.item_type);
    const categorySeries = itemTypes.map(t => {
        let typeSum = 0;
        (t.items || []).forEach(item => {
            const itemLatestVer = item.versions && item.versions.length > 0 ? item.versions[item.versions.length - 1] : null;
            typeSum += itemLatestVer ? Number(itemLatestVer.total_planned_cost) : 0;
        });
        return typeSum;
    });

    const categoryChartOptions = {
        chart: {
            type: 'donut',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        labels: categoryLabels.length > 0 ? categoryLabels : ['No Data'],
        colors: ['#0d6efd', '#20c997', '#ffc107', '#fd7e14', '#17a2b8', '#6610f2'],
        dataLabels: {
            enabled: true,
            formatter: (val) => `${val.toFixed(1)}%`
        },
        plotOptions: {
            donut: {
                size: '70%',
                labels: {
                    show: true,
                    name: {
                        show: true,
                        fontSize: '14px',
                        fontWeight: 600,
                        offsetY: -8
                    },
                    value: {
                        show: true,
                        fontSize: '18px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        offsetY: 8,
                        formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    },
                    total: {
                        show: true,
                        label: 'Total Cost',
                        fontSize: '12px',
                        fontWeight: 500,
                        formatter: () => Number(latestPlannedCost).toLocaleString(undefined, { maximumFractionDigits: 0 })
                    }
                }
            }
        },
        legend: {
            position: 'bottom',
            horizontalAlign: 'center',
            fontSize: '12px',
            markers: { width: 8, height: 8, radius: 4 }
        },
        stroke: { width: 2, colors: ['#ffffff'] },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        }
    };

    // Chart 2: Bar Chart - Top Budget Drivers (Items)
    const allItems = [];
    itemTypes.forEach(t => {
        (t.items || []).forEach(item => {
            const itemLatestVer = item.versions && item.versions.length > 0 ? item.versions[item.versions.length - 1] : null;
            allItems.push({
                name: item.item_name,
                cost: itemLatestVer ? Number(itemLatestVer.total_planned_cost) : 0
            });
        });
    });
    // Sort descending by cost and take top 5
    allItems.sort((a, b) => b.cost - a.cost);
    const topDrivers = allItems.slice(0, 5);
    const driverCategories = topDrivers.map(d => d.name);
    const driverData = topDrivers.map(d => d.cost);

    const driversChartOptions = {
        chart: {
            type: 'bar',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        plotOptions: {
            bar: {
                borderRadius: 4,
                horizontal: true,
                barHeight: '60%',
                distributed: true
            }
        },
        colors: ['#0d6efd', '#4d8df1', '#75a6f5', '#9dc1f8', '#c4dbfc'],
        dataLabels: {
            enabled: true,
            textAnchor: 'start',
            style: { colors: ['#fff'], fontSize: '11px', fontFamily: 'monospace' },
            formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 }),
            offsetX: 8
        },
        xaxis: {
            categories: driverCategories.length > 0 ? driverCategories : ['No Data'],
            labels: {
                show: true,
                style: { fontFamily: 'monospace', fontSize: '10px' },
                formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
            }
        },
        yaxis: {
            labels: {
                style: { fontSize: '11px', fontWeight: 500 }
            }
        },
        legend: { show: false },
        grid: {
            borderColor: '#f1f1f1',
            xaxis: { lines: { show: true } }
        },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        }
    };

    const driversSeries = [{
        name: 'Allocated Cost',
        data: driverData.length > 0 ? driverData : [0]
    }];

    // Chart 3: Bar Chart - Version-to-Version Planned Cost and Quantity Comparison
    const versionLabels = versions.map(v => v.label || `V${v.version_no}`);
    const costTrendData = grandTotals.map(gt => Number(gt.total_planned_cost));
    const qtyTrendData = grandTotals.map(gt => Number(gt.total_planned_quantity));

    const trendChartOptions = {
        chart: {
            type: 'bar',
            fontFamily: 'inherit',
            toolbar: { show: false }
        },
        plotOptions: {
            bar: {
                horizontal: false,
                columnWidth: '55%',
                borderRadius: 4
            },
        },
        dataLabels: { enabled: false },
        stroke: { show: true, width: 2, colors: ['transparent'] },
        colors: ['#0d6efd', '#20c997'],
        xaxis: {
            categories: versionLabels.length > 0 ? versionLabels : ['No Data'],
            labels: { style: { fontSize: '10px', fontWeight: 500 } }
        },
        yaxis: {
            labels: {
                style: { fontFamily: 'monospace', fontSize: '10px' },
                formatter: (val) => Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })
            }
        },
        grid: {
            borderColor: '#f1f1f1',
            strokeDashArray: 3
        },
        tooltip: {
            y: {
                formatter: (val) => `${Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
            }
        },
        legend: {
            position: 'top',
            horizontalAlign: 'right',
            fontSize: '12px'
        }
    };

    const trendSeries = [
        {
            name: 'Planned Cost',
            data: costTrendData.length > 0 ? costTrendData : [0]
        },
        {
            name: 'Planned Quantity',
            data: qtyTrendData.length > 0 ? qtyTrendData : [0]
        }
    ];

    // VAT and KPI calculations
    const allocatedBeforeVat = grandTotal?.grand_total_before_vat_addition || latestPlannedCost;
    const allocatedAfterVat = grandTotal?.grand_total_after_vat_addition || allocatedBeforeVat;
    const vatLoad = allocatedAfterVat - allocatedBeforeVat;
    const vatPercentage = allocatedBeforeVat > 0 ? (vatLoad / allocatedBeforeVat) * 100 : 0;
    
    const averageLineItemCost = allItems.length > 0 ? (latestPlannedCost / allItems.length) : 0;
    const efficiencyIndex = Math.max(50, Math.min(100, Math.round(100 - (utilizationRate > 100 ? (utilizationRate - 100) * 1.5 : (100 - utilizationRate) * 0.5))));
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
        <div className="mb-4">
            {/* KPI Cards */}
            <Row className="g-3 mb-3">
                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Utilization Ratio
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace">{utilizationRate.toFixed(2)}%</h4>
                                <small className="text-muted d-block">
                                    of BOQ Estimated Cost
                                </small>
                            </div>
                            <div className="avatar-title bg-light-primary rounded-circle p-2 text-primary">
                                <IconifyIcon icon="solar:chart-square-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Total Tax Load (VAT)
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace text-primary">
                                    {vatLoad.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                </h4>
                                <small className="text-muted d-block">
                                    Effective VAT: <span className="fw-semibold text-dark font-monospace">{vatPercentage.toFixed(1)}%</span>
                                </small>
                            </div>
                            <div className="avatar-title bg-light-success rounded-circle p-2 text-success">
                                <IconifyIcon icon="solar:calculator-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Mean Item Cost
                                </small>
                                <h4 className="fw-bold mb-1 font-monospace text-dark">
                                    {averageLineItemCost.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                </h4>
                                <small className="text-muted d-block">
                                    Based on allocation averages
                                </small>
                            </div>
                            <div className="avatar-title bg-light-warning rounded-circle p-2 text-warning">
                                <IconifyIcon icon="solar:box-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={3} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardBody className="d-flex align-items-center justify-content-between p-3">
                            <div>
                                <small className="text-uppercase text-muted fw-semibold d-block mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                    Budget Health Score
                                </small>
                                <h4 className={`fw-bold mb-1 font-monospace ${efficiencyIndex > 80 ? 'text-success' : 'text-warning'}`}>{efficiencyIndex}/100</h4>
                                <small className="text-muted d-block">
                                    {efficiencyIndex > 90 ? 'Excellent resource fit' : 'Close to estimate limits'}
                                </small>
                            </div>
                            <div className="avatar-title bg-light-danger rounded-circle p-2 text-danger">
                                <IconifyIcon icon="solar:heart-broken" className="fs-24" />
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Main Progress Indicator */}
            <Card className="mb-3 border-0 shadow-sm">
                <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-semibold text-dark fs-14">
                            Budget Capacity Utilization Limit
                        </span>
                        <span className="font-monospace fw-bold fs-14">
                            {Number(latestPlannedCost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                            {' '} / {' '}
                            {Number(estimatedCost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                            {' '} ({utilizationRate.toFixed(1)}%)
                        </span>
                    </div>
                    <ProgressBar 
                        now={Math.min(utilizationRate, 100)} 
                        variant={getProgressBarVariant(utilizationRate)} 
                        style={{ height: '8px' }}
                        animated={utilizationRate > 90}
                    />
                    {isOverBudget && (
                        <div className="mt-2 text-danger fs-12 d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:danger-triangle-bold" className="fs-14" />
                            <span>Warning: Budget allocation is exceeding the capacity limit by {(utilizationRate - 100).toFixed(1)}%</span>
                        </div>
                    )}
                </CardBody>
            </Card>

            {/* Charts Section */}
            <Row className="g-3">
                <Col xl={4} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:pie-chart-broken" className="text-primary" />
                                Category Cost Distribution
                            </span>
                        </CardHeader>
                        <CardBody className="d-flex align-items-center justify-content-center p-3">
                            <div className="w-100">
                                {categorySeries.length > 0 && categorySeries.some(s => s > 0) ? (
                                    <ReactApexChart
                                        options={categoryChartOptions}
                                        series={categorySeries}
                                        type="donut"
                                        height={270}
                                    />
                                ) : (
                                    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
                                        <IconifyIcon icon="solar:pie-chart-broken" className="fs-40 mb-2 opacity-50" />
                                        <span className="fs-12 fw-medium">No distribution data available</span>
                                    </div>
                                )}
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={4} md={6}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:sort-by-time-broken" className="text-info" />
                                Top Budget Cost Drivers
                            </span>
                        </CardHeader>
                        <CardBody className="p-3">
                            {driverData.length > 0 && driverData.some(d => d > 0) ? (
                                <ReactApexChart
                                    options={driversChartOptions}
                                    series={driversSeries}
                                    type="bar"
                                    height={260}
                                />
                            ) : (
                                <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted" style={{ height: 260 }}>
                                    <IconifyIcon icon="solar:sort-by-time-broken" className="fs-40 mb-2 opacity-50" />
                                    <span className="fs-12 fw-medium">No cost driver data available</span>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={4} md={12}>
                    <Card className="border-0 shadow-sm h-100 bg-white">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:graph-up-broken" className="text-success" />
                                Version Trend Analysis
                            </span>
                        </CardHeader>
                        <CardBody className="p-3">
                            {costTrendData.length > 0 && (costTrendData.some(c => c > 0) || qtyTrendData.some(q => q > 0)) ? (
                                <ReactApexChart
                                    options={trendChartOptions}
                                    series={trendSeries}
                                    type="bar"
                                    height={260}
                                />
                            ) : (
                                <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted" style={{ height: 260 }}>
                                    <IconifyIcon icon="solar:graph-up-broken" className="fs-40 mb-2 opacity-50" />
                                    <span className="fs-12 fw-medium">No trend data available</span>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Versioned Comparison Table */}
            <Card className="analytics-table-card mt-4 border-0">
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
                `}</style>
                <CardHeader className="py-3 border-bottom bg-transparent d-flex align-items-center justify-content-between">
                    <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 text-dark fs-15">
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-18" />
                        Item-wise Version Comparison
                    </h5>
                </CardHeader>
                <div className="px-3 py-2 border-bottom bg-light-subtle">
                    <Row className="g-2 align-items-center">
                        <Col xs={12} sm={4} md={3}>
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
                        <Col xs={12} sm={4} md={4}>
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
                        <Col xs={12} sm={4} md={3}>
                            <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 w-100 justify-content-center"
                                onClick={() => {
                                    setSelectedItemType('');
                                    setSelectedItemName('');
                                }}
                                style={{ height: 38 }}
                                disabled={!selectedItemType && !selectedItemName}
                            >
                                <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                                Reset Filters
                            </button>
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
                                                            <span className="position-absolute end-0 top-50 translate-middle-y pe-2 d-inline-flex align-items-center justify-content-center" style={{ width: '16px', height: '16px' }}>
                                                                {isQtyUp && <span className="fw-bold text-dark fs-16">+</span>}
                                                                {isQtyDown && <span className="fw-bold text-dark fs-16">-</span>}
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
                                                            <span className="position-absolute end-0 top-50 translate-middle-y pe-2 d-inline-flex align-items-center justify-content-center" style={{ width: '16px', height: '16px' }}>
                                                                {isCostUp && <span className="fw-bold text-dark fs-16">+</span>}
                                                                {isCostDown && <span className="fw-bold text-dark fs-16">-</span>}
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
                                        <tr className="table-light fw-bold" style={{ borderTop: '2px solid #cbd5e1' }}>
                                            <td colSpan={2} rowSpan={2} className="text-center fw-bold text-dark py-2 align-middle bg-light" style={{ borderRight: '1px solid #e2e8f0' }}>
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
                                                            <span className="position-absolute end-0 top-50 translate-middle-y pe-2 d-inline-flex align-items-center justify-content-center" style={{ width: '16px', height: '16px' }}>
                                                                {isQtyUp && <span className="fw-bold text-dark fs-16">+</span>}
                                                                {isQtyDown && <span className="fw-bold text-dark fs-16">-</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td rowSpan={2} className="bg-light" style={{ borderLeft: '1px solid #cbd5e1' }} />
                                        </tr>
                                        {/* Grand Total Cost Row */}
                                        <tr className="table-light fw-bold" style={{ borderBottom: '2px solid #cbd5e1' }}>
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
                                                            <span className="position-absolute end-0 top-50 translate-middle-y pe-2 d-inline-flex align-items-center justify-content-center" style={{ width: '16px', height: '16px' }}>
                                                                {isCostUp && <span className="fw-bold text-dark fs-16">+</span>}
                                                                {isCostDown && <span className="fw-bold text-dark fs-16">-</span>}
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
