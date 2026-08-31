import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Card, CardBody, CardHeader, Badge, ProgressBar, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';
import myLeaveRequestApi from '../utils/myLeaveRequestApi';
import { showToast } from '@/utils/toast';

const getPolicyTheme = (policyName = '') => {
    const name = String(policyName).toLowerCase();
    if (name.includes('casual')) {
        return {
            icon: 'solar:sun-2-bold-duotone',
            iconBg: 'bg-warning-subtle text-warning',
            badgeBg: 'warning-subtle',
            badgeText: 'warning',
            progressVariant: 'warning',
            borderAccent: 'border-warning-subtle',
        };
    }
    if (name.includes('medical') || name.includes('sick')) {
        return {
            icon: 'solar:stethoscope-bold-duotone',
            iconBg: 'bg-danger-subtle text-danger',
            badgeBg: 'danger-subtle',
            badgeText: 'danger',
            progressVariant: 'danger',
            borderAccent: 'border-danger-subtle',
        };
    }
    if (name.includes('earned') || name.includes('annual')) {
        return {
            icon: 'solar:medal-ribbons-star-bold-duotone',
            iconBg: 'bg-success-subtle text-success',
            badgeBg: 'success-subtle',
            badgeText: 'success',
            progressVariant: 'success',
            borderAccent: 'border-success-subtle',
        };
    }
    if (name.includes('maternity') || name.includes('paternity') || name.includes('parental')) {
        return {
            icon: 'solar:heart-bold-duotone',
            iconBg: 'bg-info-subtle text-info',
            badgeBg: 'info-subtle',
            badgeText: 'info',
            progressVariant: 'info',
            borderAccent: 'border-info-subtle',
        };
    }
    return {
        icon: 'solar:calendar-date-bold-duotone',
        iconBg: 'bg-primary-subtle text-primary',
        badgeBg: 'primary-subtle',
        badgeText: 'primary',
        progressVariant: 'primary',
        borderAccent: 'border-primary-subtle',
    };
};

const LeaveBalanceTab = ({ company = '', year: propYear, onYearChange: propOnYearChange }) => {
    const currentYear = new Date().getFullYear();
    const [internalYear, setInternalYear] = useState(String(currentYear));
    const selectedYear = propYear || internalYear;

    const handleYearChange = (val) => {
        setInternalYear(val);
        propOnYearChange?.(val);
    };

    const [balances, setBalances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [animateProgress, setAnimateProgress] = useState(false);

    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 3; y--) {
            years.push({ value: String(y), label: `Year ${y}` });
        }
        return years;
    }, [currentYear]);

    const fetchBalances = useCallback(async () => {
        setLoading(true);
        setAnimateProgress(false);
        try {
            const data = await myLeaveRequestApi.getLeaveBalance({
                year: selectedYear,
                company_id: company || undefined,
            });
            setBalances(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast(err.message || 'Failed to load leave balances.', 'danger');
            setBalances([]);
        } finally {
            setLoading(false);
        }
    }, [selectedYear, company]);

    useEffect(() => {
        fetchBalances();
    }, [fetchBalances]);

    // Trigger smooth progress bar growth after data loads
    useEffect(() => {
        if (!loading && balances.length > 0) {
            setAnimateProgress(false);
            const timer = setTimeout(() => {
                setAnimateProgress(true);
            }, 80);
            return () => clearTimeout(timer);
        }
    }, [loading, balances]);

    // Aggregate statistics
    const stats = useMemo(() => {
        let totalAvailable = 0;
        let totalUsed = 0;
        let totalCarry = 0;

        balances.forEach((item) => {
            totalAvailable += Number(item.leave_balance) || 0;
            totalUsed += Number(item.total_used_days) || 0;
            totalCarry += Number(item.carry_forward_balance) || 0;
        });

        const totalEntitlement = totalAvailable + totalUsed;
        const utilizationRate = totalEntitlement > 0 ? ((totalUsed / totalEntitlement) * 100).toFixed(1) : 0;

        return {
            totalAvailable,
            totalUsed,
            totalCarry,
            totalEntitlement,
            utilizationRate,
        };
    }, [balances]);

    return (
        <div className="d-flex flex-column gap-3 mt-3 leave-animate-container">
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes leaveSlideUp {
                    from {
                        opacity: 0;
                        transform: translateY(14px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .leave-anim-1 {
                    animation: leaveSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
                }
                .leave-anim-2 {
                    animation: leaveSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both;
                }
                .leave-anim-3 {
                    animation: leaveSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.16s both;
                }
                .leave-anim-4 {
                    animation: leaveSlideUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.24s both;
                }

                .leave-kpi-card {
                    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease !important;
                }
                .leave-kpi-card:hover {
                    transform: translateY(-4px) !important;
                    box-shadow: 0 10px 24px -4px rgba(0, 0, 0, 0.15) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.4) !important;
                }

                .leave-policy-card {
                    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease, border-color 0.3s ease !important;
                }
                .leave-policy-card:hover {
                    transform: translateY(-5px) !important;
                    box-shadow: 0 14px 30px -6px rgba(0, 0, 0, 0.2) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.45) !important;
                }
                .leave-policy-card .policy-icon-wrapper {
                    transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
                }
                .leave-policy-card:hover .policy-icon-wrapper {
                    transform: scale(1.18) rotate(6deg) !important;
                }

                .leave-progress-animated .progress-bar {
                    transition: width 1.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
                }

                .leave-matrix-row {
                    transition: background-color 0.2s ease, transform 0.2s ease !important;
                }
                .leave-matrix-row:hover {
                    background-color: rgba(var(--bs-primary-rgb), 0.06) !important;
                }
                `
            }} />

            {/* Top Control Bar: Year Filter & Refresh */}
            <Card className="border shadow-none mb-0 leave-anim-1">
                <CardBody className="p-3">
                    <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                        <div className="d-flex align-items-center gap-2">
                            <div
                                className="avatar-sm rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle text-primary flex-shrink-0"
                                style={{ width: '38px', height: '38px' }}
                            >
                                <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-20" />
                            </div>
                            <div>
                                <h6 className="fw-bold text-dark mb-0 fs-15">Leave Balance & Quota Breakdown</h6>
                                <small className="text-muted">
                                    Calendar Year {selectedYear} {company ? '· Filtered by Company' : ''}
                                </small>
                            </div>
                        </div>

                        <div className="d-flex align-items-center gap-2">
                            <div style={{ minWidth: '150px' }}>
                                <UniversalSearchableDropdown
                                    options={yearOptions}
                                    value={selectedYear}
                                    onChange={(e) => handleYearChange(e.target.value)}
                                    showIcon={false}
                                    isClearable={false}
                                />
                            </div>

                            <AppButton
                                variant="outline-primary"
                                size="sm"
                                icon="solar:restart-broken"
                                loading={loading}
                                disabled={loading}
                                onClick={fetchBalances}
                                title="Refresh leave balance"
                            >
                                Refresh
                            </AppButton>
                        </div>
                    </div>
                </CardBody>
            </Card>

            {/* Aggregated KPI Strip */}
            <Row className="g-2 leave-anim-2">
                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-3 rounded-3 border bg-white shadow-none h-100 d-flex flex-column justify-content-between">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fs-12 fw-medium text-uppercase">Available Leaves</span>
                            <div className="avatar-xs rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-16" />
                            </div>
                        </div>
                        <div>
                            <h4 className="fw-bold text-success mb-1">
                                {loading ? '—' : `${stats.totalAvailable} Days`}
                            </h4>
                            <small className="text-muted fs-11">Total usable across all types</small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-3 rounded-3 border bg-white shadow-none h-100 d-flex flex-column justify-content-between">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fs-12 fw-medium text-uppercase">Total Utilized</span>
                            <div className="avatar-xs rounded-circle bg-warning-subtle text-warning d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                <IconifyIcon icon="solar:calendar-date-broken" className="fs-16" />
                            </div>
                        </div>
                        <div>
                            <h4 className="fw-bold text-warning mb-1">
                                {loading ? '—' : `${stats.totalUsed} Days`}
                            </h4>
                            <small className="text-muted fs-11">{stats.utilizationRate}% utilized of quota</small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-3 rounded-3 border bg-white shadow-none h-100 d-flex flex-column justify-content-between">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fs-12 fw-medium text-uppercase">Carried Forward</span>
                            <div className="avatar-xs rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                <IconifyIcon icon="solar:history-broken" className="fs-16" />
                            </div>
                        </div>
                        <div>
                            <h4 className="fw-bold text-info mb-1">
                                {loading ? '—' : `${stats.totalCarry} Days`}
                            </h4>
                            <small className="text-muted fs-11">From previous period</small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-3 rounded-3 border bg-white shadow-none h-100 d-flex flex-column justify-content-between">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fs-12 fw-medium text-uppercase">Leave Policies</span>
                            <div className="avatar-xs rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                <IconifyIcon icon="solar:shield-check-broken" className="fs-16" />
                            </div>
                        </div>
                        <div>
                            <h4 className="fw-bold text-primary mb-1">
                                {loading ? '—' : `${balances.length} Policies`}
                            </h4>
                            <small className="text-muted fs-11">Active for Year {selectedYear}</small>
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Policy Balance Cards Grid */}
            {loading ? (
                <Card className="border shadow-none">
                    <CardBody className="p-5 text-center">
                        <Spinner animation="border" variant="primary" role="status" className="mb-2" />
                        <div className="text-muted fs-13">Loading your leave balance records for {selectedYear}...</div>
                    </CardBody>
                </Card>
            ) : balances.length === 0 ? (
                <Card className="border shadow-none">
                    <CardBody className="p-5 text-center">
                        <div
                            className="avatar-lg rounded-circle bg-light text-muted mx-auto d-flex align-items-center justify-content-center mb-3"
                            style={{ width: '60px', height: '60px' }}
                        >
                            <IconifyIcon icon="solar:calendar-broken" className="fs-28" />
                        </div>
                        <h6 className="fw-semibold text-dark mb-1">No Leave Balance Records</h6>
                        <p className="text-muted fs-13 mb-0" style={{ maxWidth: '380px', margin: '0 auto' }}>
                            No leave allocation records found for calendar year {selectedYear}. Try selecting a different year above.
                        </p>
                    </CardBody>
                </Card>
            ) : (
                <>
                    {/* Visual Policy Balance Cards */}
                    <Row className="g-3 leave-anim-3">
                        {balances.map((item, idx) => {
                            const theme = getPolicyTheme(item.policy_name);
                            const balance = Number(item.leave_balance) || 0;
                            const used = Number(item.total_used_days) || 0;
                            const carry = Number(item.carry_forward_balance) || 0;
                            const total = balance + used;
                            const usedPercent = total > 0 ? Math.min(100, (used / total) * 100) : 0;
                            const remainingPercent = 100 - usedPercent;

                            return (
                                <Col xs={12} md={6} xl={6} key={item.id}>
                                    <div
                                        className="leave-policy-card p-3 rounded-3 border bg-white h-100 d-flex flex-column justify-content-between shadow-none"
                                        style={{
                                            animation: 'tableRowFadeIn 0.38s cubic-bezier(0.16, 1, 0.3, 1) both',
                                            animationDelay: `${idx * 0.08}s`,
                                        }}
                                    >
                                        {/* Card Top: Policy Header */}
                                        <div>
                                            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                                                <div className="d-flex align-items-center gap-2">
                                                    <div
                                                        className={`policy-icon-wrapper rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 ${theme.iconBg}`}
                                                        style={{ width: '38px', height: '38px' }}
                                                    >
                                                        <IconifyIcon icon={theme.icon} className="fs-22" />
                                                    </div>
                                                    <div>
                                                        <h6 className="fw-bold text-dark mb-0 fs-14">{item.policy_name}</h6>
                                                        <small className="text-muted fs-11">Calendar Year {item.year}</small>
                                                    </div>
                                                </div>

                                                <div className="d-flex align-items-center gap-1">
                                                    {carry > 0 && (
                                                        <Badge bg="info-subtle" text="info" className="px-2 py-1 fs-11 fw-medium border border-info-subtle">
                                                            +{carry} Carried
                                                        </Badge>
                                                    )}
                                                    <Badge bg="light" text="dark" className="px-2 py-1 fs-11 border">
                                                        Quota: {total} {total === 1 ? 'Day' : 'Days'}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Big Available Days Number */}
                                            <div className="d-flex align-items-baseline justify-content-between my-2">
                                                <div>
                                                    <div className="text-muted fs-11 text-uppercase fw-semibold">Remaining Balance</div>
                                                    <div className="d-flex align-items-baseline gap-1 mt-0.5">
                                                        <span className="fs-28 fw-bold text-dark lh-1">{balance}</span>
                                                        <span className="text-muted fs-13">/ {total} Days</span>
                                                    </div>
                                                </div>
                                                <div className="text-end">
                                                    <Badge
                                                        bg={balance > 0 ? 'success-subtle' : 'danger-subtle'}
                                                        text={balance > 0 ? 'success' : 'danger'}
                                                        className="px-2.5 py-1 fs-12 fw-semibold"
                                                    >
                                                        {remainingPercent.toFixed(0)}% Available
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Progress Bar with Dual Text */}
                                            <div className="my-3">
                                                <ProgressBar
                                                    now={animateProgress ? usedPercent : 0}
                                                    variant={theme.progressVariant}
                                                    style={{ height: '7px', borderRadius: '4px' }}
                                                    className="bg-light leave-progress-animated"
                                                />
                                                <div className="d-flex justify-content-between text-muted fs-11 mt-1.5">
                                                    <span>
                                                        <strong className="text-dark">{used}</strong> {used === 1 ? 'day' : 'days'} utilized ({usedPercent.toFixed(0)}%)
                                                    </span>
                                                    <span>
                                                        <strong className="text-dark">{balance}</strong> {balance === 1 ? 'day' : 'days'} left
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Micro Metrics Strip */}
                                        <div className="pt-2 border-top">
                                            <Row className="g-2 text-center fs-11">
                                                <Col xs={4}>
                                                    <div className="p-1.5 rounded bg-light border">
                                                        <div className="text-muted">Total Quota</div>
                                                        <div className="fw-bold text-dark mt-0.5">{total} Days</div>
                                                    </div>
                                                </Col>
                                                <Col xs={4}>
                                                    <div className="p-1.5 rounded bg-light border">
                                                        <div className="text-muted">Taken</div>
                                                        <div className="fw-bold text-warning mt-0.5">{used} Days</div>
                                                    </div>
                                                </Col>
                                                <Col xs={4}>
                                                    <div className="p-1.5 rounded bg-light border">
                                                        <div className="text-muted">Carry Forward</div>
                                                        <div className="fw-bold text-info mt-0.5">{carry} Days</div>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </div>
                                    </div>
                                </Col>
                            );
                        })}
                    </Row>

                    {/* Detailed Breakdown Data Table */}
                    <Card className="border shadow-none mt-2 leave-anim-4">
                        <CardHeader className="py-2.5 px-3 bg-light border-bottom d-flex align-items-center justify-content-between">
                            <span className="fw-semibold text-dark fs-13 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:list-check-bold-duotone" className="fs-18 text-primary" />
                                Comprehensive Leave Balance Matrix
                            </span>
                            <small className="text-muted fs-12">Year {selectedYear}</small>
                        </CardHeader>
                        <CardBody className="p-0">
                            <div className="table-responsive">
                                <table className="table table-sm table-hover align-middle mb-0 fs-13">
                                    <thead className="table-light">
                                        <tr>
                                            <th className="ps-3" style={{ width: '40px' }}>#</th>
                                            <th>Leave Policy</th>
                                            <th className="text-center">Year</th>
                                            <th className="text-center">Total Entitlement</th>
                                            <th className="text-center">Carried Over</th>
                                            <th className="text-center">Days Taken</th>
                                            <th className="text-center">Available Balance</th>
                                            <th className="pe-3" style={{ minWidth: '160px' }}>Utilization Meter</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {balances.map((row, idx) => {
                                            const theme = getPolicyTheme(row.policy_name);
                                            const bal = Number(row.leave_balance) || 0;
                                            const used = Number(row.total_used_days) || 0;
                                            const carry = Number(row.carry_forward_balance) || 0;
                                            const total = bal + used;
                                            const usedPct = total > 0 ? (used / total) * 100 : 0;

                                            return (
                                                <tr
                                                    key={row.id || idx}
                                                    className="leave-matrix-row table-row-fade-in"
                                                    style={{ animationDelay: `${idx * 0.06}s` }}
                                                >
                                                    <td className="ps-3 text-muted">{idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div
                                                                className={`rounded d-flex align-items-center justify-content-center flex-shrink-0 ${theme.iconBg}`}
                                                                style={{ width: '28px', height: '28px' }}
                                                            >
                                                                <IconifyIcon icon={theme.icon} className="fs-16" />
                                                            </div>
                                                            <span className="fw-semibold text-dark">{row.policy_name}</span>
                                                        </div>
                                                    </td>
                                                    <td className="text-center text-muted font-monospace">{row.year}</td>
                                                    <td className="text-center fw-medium text-dark">{total} Days</td>
                                                    <td className="text-center text-info">{carry > 0 ? `+${carry}` : '0'}</td>
                                                    <td className="text-center fw-semibold text-warning">{used} Days</td>
                                                    <td className="text-center">
                                                        <Badge
                                                            bg={bal > 0 ? 'success-subtle' : 'danger-subtle'}
                                                            text={bal > 0 ? 'success' : 'danger'}
                                                            className="px-2 py-1 fs-12 fw-bold border"
                                                        >
                                                            {bal} {bal === 1 ? 'Day' : 'Days'}
                                                        </Badge>
                                                    </td>
                                                    <td className="pe-3">
                                                        <div className="d-flex align-items-center gap-2">
                                                            <ProgressBar
                                                                now={animateProgress ? usedPct : 0}
                                                                variant={theme.progressVariant}
                                                                style={{ height: '6px', flex: 1 }}
                                                                className="bg-light leave-progress-animated"
                                                            />
                                                            <span className="text-muted fs-11 font-monospace text-nowrap" style={{ minWidth: '40px' }}>
                                                                {usedPct.toFixed(0)}%
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </CardBody>
                    </Card>
                </>
            )}
        </div>
    );
};

export default LeaveBalanceTab;
