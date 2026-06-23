'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader, Col, Row, ProgressBar, Alert, Spinner, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import dynamic from 'next/dynamic';
import { boqBudgetingApi } from '../../../utils/budgetApi';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const getItemVersionData = (item, versionId) => {
    return (item.versions || []).find(v => String(v.version_id) === String(versionId));
};

const renderTrendIcon = (trend) => {
    if (!trend) return null;
    if (trend === 'up') {
        return <IconifyIcon icon="solar:arrow-right-up-bold" className="text-success fs-14" title="Increased" />;
    }
    if (trend === 'down') {
        return <IconifyIcon icon="solar:arrow-right-down-bold" className="text-danger fs-14" title="Decreased" />;
    }
    if (trend === 'same') {
        return <IconifyIcon icon="solar:minus-bold" className="text-muted fs-12" title="No change" />;
    }
    return null;
};

const BudgetAnalysisSection = ({ budgetHeaderId, estimatedCost, grandTotal }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchAnalysis = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await boqBudgetingApi.getAnalysis(budgetHeaderId);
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
    }, [budgetHeaderId]);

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
                                <ReactApexChart
                                    options={categoryChartOptions}
                                    series={categorySeries}
                                    type="donut"
                                    height={270}
                                />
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
                            <ReactApexChart
                                options={driversChartOptions}
                                series={driversSeries}
                                type="bar"
                                height={260}
                            />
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
                            <ReactApexChart
                                options={trendChartOptions}
                                series={trendSeries}
                                type="bar"
                                height={260}
                            />
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Versioned Comparison Table */}
            <Card className="border-0 shadow-sm mt-4 bg-white">
                <CardHeader className="py-3 border-bottom bg-transparent">
                    <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 text-dark fs-15">
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-18" />
                        Item-wise Version Comparison
                    </h5>
                </CardHeader>
                <CardBody className="p-3">
                    <div className="table-responsive">
                        <Table hover bordered striped className="align-middle mb-0 fs-12">
                            <thead className="table-light">
                                <tr>
                                    <th rowSpan="2" className="align-middle fw-bold text-dark">Item Type</th>
                                    <th rowSpan="2" className="align-middle fw-bold text-dark">Item Name</th>
                                    {versions.map(v => (
                                        <th key={v.id} colSpan="2" className="text-center fw-bold text-dark fs-12">
                                            {v.label || `V${v.version_no}`}
                                            <span className="badge bg-soft-secondary text-secondary ms-1 fw-normal text-capitalize fs-9">
                                                {v.version_status}
                                            </span>
                                        </th>
                                    ))}
                                </tr>
                                <tr>
                                    {versions.map(v => (
                                        <React.Fragment key={v.id}>
                                            <th className="text-end fw-semibold text-muted py-1 fs-11">Qty</th>
                                            <th className="text-end fw-semibold text-muted py-1 fs-11">Cost</th>
                                        </React.Fragment>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {flatRows.map((row, idx) => (
                                    <tr key={`${row.typeLabel}-${row.item.item_id}-${idx}`}>
                                        {row.isFirstOfType && (
                                            <td rowSpan={row.typeRowCount} className="fw-semibold align-middle bg-light text-dark text-capitalize" style={{ width: '150px' }}>
                                                {row.typeLabel}
                                            </td>
                                        )}
                                        <td className="fw-medium text-dark">{row.item.item_name}</td>
                                        {versions.map(v => {
                                            const verData = getItemVersionData(row.item, v.id);
                                            return (
                                                <React.Fragment key={v.id}>
                                                    <td className="text-end font-monospace">
                                                        {verData ? (
                                                            <div className="d-flex align-items-center justify-content-end gap-1">
                                                                <span>
                                                                    {Number(verData.total_planned_quantity).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                                                </span>
                                                                {renderTrendIcon(verData.quantity_trend)}
                                                            </div>
                                                        ) : '—'}
                                                    </td>
                                                    <td className="text-end font-monospace">
                                                        {verData ? (
                                                            <div className="d-flex align-items-center justify-content-end gap-1">
                                                                <span>
                                                                    {Number(verData.total_planned_cost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                                                </span>
                                                                {renderTrendIcon(verData.cost_trend)}
                                                            </div>
                                                        ) : '—'}
                                                    </td>
                                                </React.Fragment>
                                            );
                                        })}
                                    </tr>
                                ))}
                                {flatRows.length === 0 && (
                                    <tr>
                                        <td colSpan={2 + versions.length * 2} className="text-center text-muted py-3">
                                            No item comparison data available.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

export default BudgetAnalysisSection;
