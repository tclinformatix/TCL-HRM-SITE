import React from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const SalaryAdvanceStatistics = ({ statistics, loading, onStatusClick, activeStatus }) => {
    if (loading) {
        return (
            <Card className="border shadow-none mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border text-primary spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className="ms-2 text-muted fw-medium fs-13">Loading statistics...</span>
                </CardBody>
            </Card>
        );
    }

    if (!statistics) return null;

    const totals = statistics.totals || {
        total_advance_taken: 0,
        total_recovered: 0,
        total_outstanding: 0,
    };

    const statusBreakdown = statistics.status_breakdown || [];

    const totalTaken = totals.total_advance_taken || 0;
    const totalRecovered = totals.total_recovered || 0;
    const totalOutstanding = totals.total_outstanding || 0;

    const totalRequests = statusBreakdown.reduce((sum, item) => sum + (item.count || 0), 0);

    const recoveredPercent = totalTaken > 0 ? (totalRecovered / totalTaken) * 100 : 0;

    const getStatusConfig = (status) => {
        switch (status) {
            case 'PENDING':
                return { color: 'warning', icon: 'solar:clock-circle-broken', hex: '#f59e0b' };
            case 'APPROVED':
                return { color: 'info', icon: 'solar:check-circle-broken', hex: '#0dcaf0' };
            case 'PAID':
                return { color: 'success', icon: 'solar:dollar-minimalistic-broken', hex: '#10b981' };
            case 'RECOVERED':
                return { color: 'primary', icon: 'solar:refresh-circle-broken', hex: '#4f46e5' };
            case 'REJECTED':
                return { color: 'danger', icon: 'solar:close-circle-broken', hex: '#ef4444' };
            case 'CANCELLED':
            default:
                return { color: 'secondary', icon: 'solar:ban-broken', hex: '#6c757d' };
        }
    };

    const totalStatusAmount = statusBreakdown.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const isEmpty = totalStatusAmount === 0;

    const chartSeries = isEmpty 
        ? [1] 
        : statusBreakdown.map(item => parseFloat(item.amount) || 0);

    const chartColors = isEmpty 
        ? ['#f3f4f6'] 
        : statusBreakdown.map(item => getStatusConfig(item.status).hex);

    const chartLabels = isEmpty 
        ? ['No Data'] 
        : statusBreakdown.map(item => item.label);

    const chartOptions = {
        chart: {
            type: 'donut',
            fontFamily: 'Outfit, Inter, sans-serif',
            events: {
                dataPointSelection: (event, chartContext, config) => {
                    if (isEmpty || !onStatusClick) return;
                    const statusName = statusBreakdown[config.dataPointIndex]?.status;
                    if (statusName) {
                        onStatusClick(activeStatus === statusName ? null : statusName);
                    }
                }
            }
        },
        labels: chartLabels,
        colors: chartColors,
        stroke: {
            show: !isEmpty,
            width: 2,
            colors: ['#ffffff']
        },
        legend: {
            show: false
        },
        dataLabels: {
            enabled: false
        },
        plotOptions: {
            pie: {
                donut: {
                    size: '75%',
                    labels: {
                        show: true,
                        name: {
                            show: true,
                            fontSize: '12px',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#64748b',
                            offsetY: -4
                        },
                        value: {
                            show: true,
                            fontSize: '16px',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#1e293b',
                            fontWeight: 700,
                            offsetY: 6,
                            formatter: (val) => isEmpty ? formatCurrency(0) : formatCurrency(parseFloat(val) || 0)
                        },
                        total: {
                            show: true,
                            label: isEmpty ? 'Empty Pipeline' : 'Total Pipeline',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#64748b',
                            formatter: () => formatCurrency(totalStatusAmount)
                        }
                    }
                }
            }
        },
        tooltip: {
            enabled: !isEmpty,
            y: {
                formatter: (val) => formatCurrency(val)
            }
        }
    };

    return (
        <div className="mb-4">
            <style dangerouslySetInnerHTML={{ __html: `
                .stat-card-custom {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
                }
                .stat-card-custom:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 10px 20px -8px rgba(0, 0, 0, 0.08) !important;
                    border-color: rgba(79, 70, 229, 0.25) !important;
                }
                .stat-card-custom:hover .icon-container-animate {
                    transform: scale(1.12) rotate(4deg);
                }
                .icon-container-animate {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
                }
                .pipeline-row-animate {
                    transition: all 0.2s ease-in-out !important;
                }
                .pipeline-row-animate:hover {
                    background-color: rgba(0, 0, 0, 0.015) !important;
                }
            `}} />

            {/* Top Row: Primary Financial Cards */}
            <Row className="g-3 mb-3">
                {/* 1. Total Taken */}
                <Col md={3} sm={6}>
                    <Card className="border shadow-none h-100 bg-white stat-card-custom" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-2 d-flex align-items-center justify-content-center mb-2 icon-container-animate" style={{ width: '40px', height: '40px' }}>
                                <IconifyIcon icon="solar:bill-list-broken" className="fs-20" />
                            </div>
                            <h4 className="mb-1 text-dark fw-bold font-monospace fs-16">
                                {formatCurrency(totalTaken)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Taken ({totalRequests} reqs)</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 2. Total Recovered */}
                <Col md={3} sm={6}>
                    <Card className="border shadow-none h-100 bg-white stat-card-custom" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <div className="bg-success bg-opacity-10 text-success rounded-circle p-2 d-flex align-items-center justify-content-center mb-2 icon-container-animate" style={{ width: '40px', height: '40px' }}>
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-20" />
                            </div>
                            <h4 className="mb-1 text-dark fw-bold font-monospace fs-16">
                                {formatCurrency(totalRecovered)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Recovered</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 3. Total Outstanding */}
                <Col md={3} sm={6}>
                    <Card className="border shadow-none h-100 bg-white stat-card-custom" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <div className="bg-danger bg-opacity-10 text-danger rounded-circle p-2 d-flex align-items-center justify-content-center mb-2 icon-container-animate" style={{ width: '40px', height: '40px' }}>
                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-20" />
                            </div>
                            <h4 className="mb-1 text-dark fw-bold font-monospace fs-16">
                                {formatCurrency(totalOutstanding)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Outstanding</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 4. Recovery Rate */}
                <Col md={3} sm={6}>
                    <Card className="border shadow-none h-100 bg-white stat-card-custom" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <div className="bg-info bg-opacity-10 text-info rounded-circle p-2 d-flex align-items-center justify-content-center mb-2 icon-container-animate" style={{ width: '40px', height: '40px' }}>
                                <IconifyIcon icon="solar:chart-broken" className="fs-20" />
                            </div>
                            <h4 className="mb-1 text-dark fw-bold font-monospace fs-16">
                                {recoveredPercent.toFixed(1)}%
                            </h4>
                            <p className="text-muted mb-0 fs-12">Recovery Rate</p>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Bottom Row: Status Pipeline Breakdown Chart & Table */}
            {statusBreakdown.length > 0 && (
                <Card className="border shadow-none bg-white mb-0" style={{ borderRadius: '8px' }}>
                    <CardBody className="p-3">
                        <div className="d-flex align-items-center mb-3">
                            <div className="bg-secondary bg-opacity-10 text-secondary rounded-2 d-flex align-items-center justify-content-center me-2" style={{ width: '28px', height: '28px' }}>
                                <IconifyIcon icon="solar:chart-square-broken" className="fs-16" />
                            </div>
                            <span className="fw-bold text-dark fs-13" style={{ letterSpacing: '0.03em' }}>STATUS PIPELINE BREAKDOWN</span>
                        </div>

                        <Row className="align-items-center">
                            {/* Donut Chart */}
                            <Col md={5} className="d-flex justify-content-center mb-3 mb-md-0">
                                <div style={{ width: '100%', maxWidth: '240px', height: '240px' }}>
                                    <ReactApexChart 
                                        options={chartOptions} 
                                        series={chartSeries} 
                                        type="donut" 
                                        height={240} 
                                    />
                                </div>
                            </Col>

                            {/* Status Legend Grid */}
                            <Col md={7}>
                                <div className="table-responsive border-0">
                                    <table className="table table-sm table-centered align-middle mb-0 fs-12">
                                        <tbody>
                                            {statusBreakdown.map((item) => {
                                                const { color } = getStatusConfig(item.status);
                                                const amountVal = parseFloat(item.amount) || 0;
                                                const percent = totalStatusAmount > 0 ? (amountVal / totalStatusAmount) * 100 : 0;
                                                const isActive = activeStatus === item.status;
                                                
                                                return (
                                                    <tr 
                                                        key={item.status} 
                                                        className="border-bottom border-light-subtle transition-all pipeline-row-animate"
                                                        style={{ 
                                                            cursor: 'pointer',
                                                            backgroundColor: isActive ? 'rgba(79, 70, 229, 0.08)' : 'transparent'
                                                        }}
                                                        onClick={() => {
                                                            if (onStatusClick) {
                                                                onStatusClick(isActive ? null : item.status);
                                                            }
                                                        }}
                                                    >
                                                        <td className="py-2.5 ps-2" style={{ width: '45%' }}>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <span className={`rounded-circle bg-${color}`} style={{ width: '8px', height: '8px', display: 'inline-block' }}></span>
                                                                <span className={`fs-12.5 ${isActive ? 'fw-bold text-primary' : 'fw-semibold text-dark'}`}>{item.label}</span>
                                                                <span className="badge bg-light text-muted fw-normal rounded-pill px-2 py-0.5 border">
                                                                    {item.count}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="py-2" style={{ width: '30%' }}>
                                                            <div className="progress rounded-pill bg-light" style={{ height: '6px' }}>
                                                                <div 
                                                                    className={`progress-bar bg-${color} rounded-pill`} 
                                                                    role="progressbar" 
                                                                    style={{ width: `${percent}%` }}
                                                                    aria-valuenow={percent} 
                                                                    aria-valuemin="0" 
                                                                    aria-valuemax="100"
                                                                ></div>
                                                            </div>
                                                        </td>
                                                        <td className={`py-2 pe-2 text-end font-monospace ${isActive ? 'fw-bold text-primary' : 'fw-bold text-dark'}`} style={{ width: '25%' }}>
                                                            {formatCurrency(amountVal)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </Col>
                        </Row>
                    </CardBody>
                </Card>
            )}
        </div>
    );
};

export default SalaryAdvanceStatistics;
