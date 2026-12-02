import React, { useState, useMemo } from 'react';
import { Row, Col, Card, CardBody, CardHeader, Badge, ProgressBar, Spinner, Form } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { IconifyIcon, AppButton } from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { guideAnchor } from '@/guidance/anchor';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';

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
    const currentYear = Number(todayDhaka().slice(0, 4)) || new Date().getFullYear();
    const [internalYear, setInternalYear] = useState(String(currentYear));
    const selectedYear = propYear || internalYear;

    const {
        data: balancesData,
        isLoading: loading,
        isError,
        error: fetchError,
        refetch: fetchBalances,
    } = useQuery({
        queryKey: [MY_LEAVE_REQUESTS_CONFIG.queryKey, 'my-balance', selectedYear, company],
        queryFn: async () => {
            const data = await myLeaveRequestApi.getLeaveBalance({
                year: selectedYear,
                company_id: company || undefined,
            });
            return Array.isArray(data) ? data : [];
        },
        staleTime: 30 * 1000,
    });

    const balances = balancesData || [];

    // Normalize each row to the figures the API now reports, so entitlement,
    // pending and usable days come from the server instead of being inferred.
    const rows = useMemo(() => balances.map((item) => {
        const entitlement = Number(item.annual_leave_entitlement) || 0;
        const carry = Number(item.carry_forward_balance) || 0;
        const used = Number(item.total_used_days) || 0;
        const balance = Number(item.leave_balance) || 0;
        const pending = Number(item.pending_leave_days) || 0;
        const usable = Number(item.usable_leave_days) || 0;
        // True quota can be 0 (never fabricate 1 Day); use meterDenom only for percentage math.
        const quota = Math.max(entitlement + carry, used + balance, 0);
        const meterDenom = Math.max(quota, 1);

        return {
            ...item,
            entitlement,
            carry,
            used,
            balance,
            pending,
            usable,
            quota,
            usedPct: quota > 0 ? (used / meterDenom) * 100 : 0,
            pendingPct: quota > 0 ? (Math.min(pending, balance) / meterDenom) * 100 : 0,
            usablePct: quota > 0 ? (Math.max(0, usable) / meterDenom) * 100 : 0,
        };
    }), [balances]);

    // Aggregate statistics
    const stats = useMemo(() => {
        const totals = rows.reduce((acc, row) => {
            acc.totalAvailable += row.balance;
            acc.totalUsed += row.used;
            acc.totalCarry += row.carry;
            acc.totalPending += row.pending;
            acc.totalUsable += row.usable;
            acc.totalQuota += row.quota;
            return acc;
        }, {
            totalAvailable: 0,
            totalUsed: 0,
            totalCarry: 0,
            totalPending: 0,
            totalUsable: 0,
            totalQuota: 0,
        });

        return {
            ...totals,
            utilizationRate: totals.totalQuota > 0
                ? ((totals.totalUsed / totals.totalQuota) * 100).toFixed(1)
                : 0,
        };
    }, [rows]);

    const yearOptions = Array.from({ length: 6 }, (_, i) => String(currentYear + 1 - i));

    const handleYearChange = (newYear) => {
        setInternalYear(newYear);
        propOnYearChange?.(newYear);
    };

    return (
        <div className="d-flex flex-column gap-3 mt-3 leave-animate-container" {...guideAnchor('my-leave-requests.balance')}>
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
                                <h6 className="fw-bold text-body mb-0 fs-15">Leave Balance & Quota Breakdown</h6>
                                <small className="text-muted">
                                    Calendar Year {selectedYear} {company ? '· Filtered by Company' : ''}
                                </small>
                            </div>
                        </div>

                        <div className="d-flex align-items-center gap-2">
                            <div {...guideAnchor('my-leave-requests.filters.year')}>
                                <Form.Select
                                    size="sm"
                                    value={selectedYear}
                                    onChange={(e) => handleYearChange(e.target.value)}
                                    disabled={loading}
                                    aria-label="Filter leave balance by year"
                                    style={{ minWidth: '100px' }}
                                >
                                    {yearOptions.map((yr) => (
                                        <option key={yr} value={yr}>{yr}</option>
                                    ))}
                                </Form.Select>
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
                    <div className="leave-kpi-card p-2 p-sm-3 rounded-3 border bg-body shadow-none h-100 d-flex flex-column justify-content-between min-w-0">
                        <div className="d-flex align-items-start justify-content-between gap-1 mb-2">
                            <span className="text-muted fs-11 fw-semibold text-uppercase">Usable Now</span>
                            <div className="avatar-xs rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-15" />
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h4 className="kpi-tile-value fw-bold text-success mb-1">
                                {loading ? '—' : `${stats.totalUsable} Days`}
                            </h4>
                            <small className="text-muted fs-11 d-block">
                                {stats.totalAvailable} days balance, {stats.totalPending} held by pending requests
                            </small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-2 p-sm-3 rounded-3 border bg-body shadow-none h-100 d-flex flex-column justify-content-between min-w-0">
                        <div className="d-flex align-items-start justify-content-between gap-1 mb-2">
                            <span className="text-muted fs-11 fw-semibold text-uppercase">Total Utilized</span>
                            <div className="avatar-xs rounded-circle bg-warning-subtle text-warning d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                                <IconifyIcon icon="solar:calendar-date-broken" className="fs-15" />
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h4 className="kpi-tile-value fw-bold text-warning mb-1">
                                {loading ? '—' : `${stats.totalUsed} Days`}
                            </h4>
                            <small className="text-muted fs-11 d-block">{stats.utilizationRate}% utilized of quota</small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-2 p-sm-3 rounded-3 border bg-body shadow-none h-100 d-flex flex-column justify-content-between min-w-0">
                        <div className="d-flex align-items-start justify-content-between gap-1 mb-2">
                            <span className="text-muted fs-11 fw-semibold text-uppercase">Pending Approval</span>
                            <div className="avatar-xs rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                                <IconifyIcon icon="solar:hourglass-line-broken" className="fs-15" />
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h4 className="kpi-tile-value fw-bold text-info mb-1">
                                {loading ? '—' : `${stats.totalPending} Days`}
                            </h4>
                            <small className="text-muted fs-11 d-block">
                                Reserved until approved{stats.totalCarry > 0 ? ` · ${stats.totalCarry} carried forward` : ''}
                            </small>
                        </div>
                    </div>
                </Col>

                <Col xs={6} lg={3}>
                    <div className="leave-kpi-card p-2 p-sm-3 rounded-3 border bg-body shadow-none h-100 d-flex flex-column justify-content-between min-w-0">
                        <div className="d-flex align-items-start justify-content-between gap-1 mb-2">
                            <span className="text-muted fs-11 fw-semibold text-uppercase">Leave Policies</span>
                            <div className="avatar-xs rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                                <IconifyIcon icon="solar:shield-check-broken" className="fs-15" />
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h4 className="kpi-tile-value fw-bold text-primary mb-1">
                                {loading ? '—' : `${balances.length} Policies`}
                            </h4>
                            <small className="text-muted fs-11 d-block">Active for Year {selectedYear}</small>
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
            ) : isError ? (
                <Card className="border border-danger-subtle shadow-none">
                    <CardBody className="p-5 text-center">
                        <div
                            className="avatar-lg rounded-circle bg-danger-subtle text-danger mx-auto d-flex align-items-center justify-content-center mb-3"
                            style={{ width: '60px', height: '60px' }}
                        >
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-28" />
                        </div>
                        <h6 className="fw-semibold text-body mb-1">Could Not Load Leave Balances</h6>
                        <p className="text-muted fs-13 mb-3" style={{ maxWidth: '380px', margin: '0 auto' }}>
                            {fetchError?.message || 'An error occurred while fetching your leave balance summary.'}
                        </p>
                        <AppButton variant="outline-primary" size="sm" icon="solar:refresh-broken" onClick={() => fetchBalances()}>
                            Retry
                        </AppButton>
                    </CardBody>
                </Card>
            ) : balances.length === 0 ? (
                <Card className="border shadow-none">
                    <CardBody className="p-5 text-center">
                        <div
                            className="avatar-lg rounded-circle bg-body-tertiary text-muted mx-auto d-flex align-items-center justify-content-center mb-3"
                            style={{ width: '60px', height: '60px' }}
                        >
                            <IconifyIcon icon="solar:calendar-broken" className="fs-28" />
                        </div>
                        <h6 className="fw-semibold text-body mb-1">No Leave Balance Records</h6>
                        <p className="text-muted fs-13 mb-0" style={{ maxWidth: '380px', margin: '0 auto' }}>
                            No leave allocation records found for calendar year {selectedYear}. Try selecting a different year above.
                        </p>
                    </CardBody>
                </Card>
            ) : (
                <>
                    {/* Visual Policy Balance Cards */}
                    <Row className="g-3 leave-anim-3">
                        {rows.map((item) => {
                            const theme = getPolicyTheme(item.policy_name);
                            const { balance, used, carry, pending, usable, entitlement, quota } = item;
                            const usablePercent = quota > 0 ? (usable / quota) * 100 : 0;

                            return (
                                <Col xs={12} md={6} xl={6} key={item.id}>
                                    <div
                                        className="leave-policy-card p-3 rounded-3 border bg-body h-100 d-flex flex-column justify-content-between shadow-none"
                                    >
                                        {/* Card Top: Policy Header */}
                                        <div>
                                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom">
                                                <div className="d-flex align-items-center gap-2 min-w-0">
                                                    <div
                                                        className={`policy-icon-wrapper rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 ${theme.iconBg}`}
                                                        style={{ width: '38px', height: '38px' }}
                                                    >
                                                        <IconifyIcon icon={theme.icon} className="fs-22" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h6 className="fw-bold text-body mb-0 fs-14 text-break">{item.policy_name}</h6>
                                                        <small className="text-muted fs-11">Calendar Year {item.year}</small>
                                                    </div>
                                                </div>

                                                <div className="d-flex align-items-center flex-wrap gap-1">
                                                    {carry > 0 && (
                                                        <Badge bg="info-subtle" text="info" className="px-2 py-1 fs-11 fw-medium border border-info-subtle">
                                                            +{carry} Carried
                                                        </Badge>
                                                    )}
                                                    <Badge bg="secondary-subtle" className="text-body px-2 py-1 fs-11 border">
                                                        Quota: {quota} {quota === 1 ? 'Day' : 'Days'}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Headline: what can actually be booked right now */}
                                            <div className="d-flex align-items-baseline justify-content-between flex-wrap gap-2 my-2">
                                                <div>
                                                    <div className="text-muted fs-11 text-uppercase fw-semibold">Usable Now</div>
                                                    <div className="d-flex align-items-baseline gap-1 mt-0.5">
                                                        <span className="fs-28 fw-bold text-body lh-1">{usable}</span>
                                                        <span className="text-muted fs-13">/ {quota} Days</span>
                                                    </div>
                                                </div>
                                                <div className="text-end">
                                                    <Badge
                                                        bg={usable > 0 ? 'success-subtle' : 'danger-subtle'}
                                                        text={usable > 0 ? 'success' : 'danger'}
                                                        className="px-2.5 py-1 fs-12 fw-semibold"
                                                    >
                                                        {usablePercent.toFixed(0)}% Bookable
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Taken / pending / usable, all against the same quota */}
                                            <div className="my-3">
                                                <ProgressBar
                                                    style={{ height: '7px', borderRadius: '4px' }}
                                                    className="bg-body-tertiary"
                                                >
                                                    <ProgressBar now={item.usedPct} variant="warning" key="used" />
                                                    <ProgressBar now={item.pendingPct} variant="info" key="pending" />
                                                    <ProgressBar now={item.usablePct} variant="success" key="usable" />
                                                </ProgressBar>
                                                <div className="d-flex flex-wrap justify-content-between gap-2 text-muted fs-11 mt-1.5">
                                                    <span>
                                                        <strong className="text-body">{used}</strong> taken
                                                    </span>
                                                    <span>
                                                        <strong className="text-body">{pending}</strong> pending
                                                    </span>
                                                    <span>
                                                        <strong className="text-body">{usable}</strong> usable
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Micro Metrics Strip */}
                                        <div className="pt-2 border-top">
                                            <Row className="g-2 text-center fs-11">
                                                <Col xs={6} sm={3}>
                                                    <div className="p-1.5 rounded bg-body-tertiary border">
                                                        <div className="text-muted">Entitlement</div>
                                                        <div className="fw-bold text-body mt-0.5">{entitlement} Days</div>
                                                    </div>
                                                </Col>
                                                <Col xs={6} sm={3}>
                                                    <div className="p-1.5 rounded bg-body-tertiary border">
                                                        <div className="text-muted">Carry Fwd</div>
                                                        <div className="fw-bold text-info mt-0.5">{carry} Days</div>
                                                    </div>
                                                </Col>
                                                <Col xs={6} sm={3}>
                                                    <div className="p-1.5 rounded bg-body-tertiary border">
                                                        <div className="text-muted">Taken</div>
                                                        <div className="fw-bold text-warning mt-0.5">{used} Days</div>
                                                    </div>
                                                </Col>
                                                <Col xs={6} sm={3}>
                                                    <div className="p-1.5 rounded bg-body-tertiary border">
                                                        <div className="text-muted">Balance</div>
                                                        <div className="fw-bold text-primary mt-0.5">{balance} Days</div>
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
                        <CardHeader className="py-2.5 px-3 bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <span className="fw-semibold text-body fs-13 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:list-check-bold-duotone" className="fs-18 text-primary flex-shrink-0" />
                                Comprehensive Leave Balance Matrix
                            </span>
                            <small className="text-muted fs-12">Year {selectedYear}</small>
                        </CardHeader>
                        <CardBody className="p-0">
                            <div className="table-responsive">
                                <table className="table table-sm table-hover align-middle mb-0 fs-13">
                                    <thead className="bg-body-tertiary">
                                        <tr>
                                            <th className="ps-3" style={{ width: '40px' }}>#</th>
                                            <th>Leave Policy</th>
                                            <th className="text-center">Year</th>
                                            <th className="text-center">Entitlement</th>
                                            <th className="text-center">Carried Over</th>
                                            <th className="text-center">Days Taken</th>
                                            <th className="text-center">Pending</th>
                                            <th className="text-center">Balance</th>
                                            <th className="text-center">Usable Now</th>
                                            <th className="pe-3" style={{ minWidth: '160px' }}>Utilization Meter</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((row, idx) => {
                                            const theme = getPolicyTheme(row.policy_name);
                                            const { balance: bal, used, carry, pending, usable, entitlement } = row;

                                            return (
                                                <tr
                                                    key={row.id || idx}
                                                    className="leave-matrix-row table-row-fade-in"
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
                                                            <span className="fw-semibold text-body">{row.policy_name}</span>
                                                        </div>
                                                    </td>
                                                    <td className="text-center text-muted font-monospace">{row.year}</td>
                                                    <td className="text-center fw-medium text-body">{entitlement} Days</td>
                                                    <td className="text-center text-info">{carry > 0 ? `+${carry}` : '0'}</td>
                                                    <td className="text-center fw-semibold text-warning">{used} Days</td>
                                                    <td className="text-center text-info">{pending} Days</td>
                                                    <td className="text-center fw-semibold text-primary">{bal} Days</td>
                                                    <td className="text-center fw-semibold text-success">
                                                        {usable} {usable === 1 ? 'Day' : 'Days'}
                                                    </td>
                                                    <td className="pe-3">
                                                        <div className="d-flex align-items-center gap-2">
                                                            <ProgressBar
                                                                style={{ height: '6px', flex: 1 }}
                                                                className="bg-body-tertiary"
                                                            >
                                                                <ProgressBar now={row.usedPct} variant="warning" key="used" />
                                                                <ProgressBar now={row.pendingPct} variant="info" key="pending" />
                                                                <ProgressBar now={row.usablePct} variant="success" key="usable" />
                                                            </ProgressBar>
                                                            <span className="text-muted fs-11 font-monospace text-nowrap" style={{ minWidth: '40px' }}>
                                                                {row.usedPct.toFixed(0)}%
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
