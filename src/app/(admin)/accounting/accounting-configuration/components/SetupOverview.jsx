import { useState, useMemo } from 'react';
import { Card, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { SETUP_GROUPS, STEPS } from '../config/steps';
import ProgressHeader from '../shared/ProgressHeader';
import StepCard from '../shared/StepCard';

const GROUP_META = {
    'Foundation': {
        title: 'Foundation & Currency',
        icon: 'solar:settings-minimalistic-broken',
        description: 'Base functional currency, system rules, and optional foreign exchange rates.',
    },
    'Fiscal Calendar': {
        title: 'Fiscal Calendar & Periods',
        icon: 'solar:calendar-broken',
        description: 'Fiscal years and monthly accounting periods for transaction posting.',
    },
    'Accounts & Books': {
        title: 'Chart of Accounts & Journals',
        icon: 'solar:notebook-broken',
        description: 'GL account master hierarchy and posting books (General, Bank, Purchase).',
    },
    'Sub-ledger & Tax': {
        title: 'Sub-ledger, Cost Centers & Tax',
        icon: 'solar:shield-check-broken',
        description: 'Cost centers, tax rate mappings, and control account tagging policies.',
    },
    'Module GL Wiring': {
        title: 'Module GL Integration',
        icon: 'solar:link-circle-broken',
        description: 'Default accounting accounts and journals for Procurement, Treasury, and Fixed Assets.',
    },
};

/**
 * The Guided Setup Hub landing view:
 * Clean, structured enterprise layout with grouped card sections, clear status pills, and high readability.
 */
const SetupOverview = ({ statuses = {}, loading, doneCount, totalRequired, onOpen }) => {
    const [filter, setFilter] = useState('all');

    const filteredSteps = useMemo(() => {
        return STEPS.filter((step) => {
            const status = statuses[step.key]?.status;
            const isDone = status === 'configured' || status === 'optional';
            if (filter === 'completed') return isDone;
            if (filter === 'pending') return !isDone;
            return true;
        });
    }, [statuses, filter]);

    return (
        <>
            <ProgressHeader
                done={doneCount}
                total={totalRequired}
                loading={loading}
                activeFilter={filter}
                onFilterChange={setFilter}
            />

            <div className="d-flex flex-column gap-3">
                {SETUP_GROUPS.map((groupKey, groupIdx) => {
                    const groupName = typeof groupKey === 'string' ? groupKey : groupKey.key || groupKey.title;
                    const meta = GROUP_META[groupName] || {
                        title: groupName,
                        icon: 'solar:folder-open-broken',
                        description: '',
                    };

                    const groupSteps = filteredSteps.filter((s) => s.group === groupName);
                    if (!groupSteps.length) return null;

                    // Calculate group progress
                    const allStepsInGroup = STEPS.filter((s) => s.group === groupName);
                    const doneInGroup = allStepsInGroup.filter((s) => {
                        const st = statuses[s.key]?.status;
                        return st === 'configured' || st === 'optional';
                    }).length;
                    const groupComplete = doneInGroup === allStepsInGroup.length && allStepsInGroup.length > 0;

                    return (
                        <Card key={groupName} className="border border-light-subtle shadow-sm overflow-hidden mb-3">
                            {/* Group Card Header */}
                            <Card.Header className="bg-light-subtle py-3 px-3 px-md-4 border-bottom border-light-subtle">
                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 border"
                                            style={{
                                                width: 36,
                                                height: 36,
                                                background: groupComplete ? 'var(--bs-success-bg-subtle)' : 'var(--bs-primary-bg-subtle)',
                                                borderColor: groupComplete ? 'rgba(var(--bs-success-rgb), 0.3)' : 'rgba(var(--bs-primary-rgb), 0.3)',
                                                color: groupComplete ? 'var(--bs-success)' : 'var(--bs-primary)',
                                            }}
                                        >
                                            <IconifyIcon icon={meta.icon} className="fs-18" />
                                        </div>
                                        <div>
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="badge badge-soft-secondary border border-secondary border-opacity-25 font-monospace fs-10 fw-bold px-2 py-0.5 text-uppercase">
                                                    PHASE {groupIdx + 1}
                                                </span>
                                                <span className="text-muted fs-12">•</span>
                                                <h6 className="mb-0 fw-bold text-body fs-14">{meta.title}</h6>
                                            </div>
                                            {meta.description && (
                                                <p className="text-muted fs-12 mb-0 mt-0.5">{meta.description}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        {groupComplete ? (
                                            <Badge bg="success" className="badge-soft-success border border-success border-opacity-25 px-2.5 py-1 fs-11 fw-semibold">
                                                <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
                                                All {allStepsInGroup.length} Configured
                                            </Badge>
                                        ) : (
                                            <Badge bg="primary" className="badge-soft-primary border border-primary border-opacity-25 px-2.5 py-1 fs-11 fw-semibold">
                                                {doneInGroup} / {allStepsInGroup.length} Completed
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            </Card.Header>

                            {/* Group Step Items */}
                            <Card.Body className="p-0">
                                {groupSteps.map((step, idx) => (
                                    <StepCard
                                        key={step.key}
                                        step={step}
                                        state={statuses[step.key]}
                                        onOpen={onOpen}
                                        isLast={idx === groupSteps.length - 1}
                                    />
                                ))}
                            </Card.Body>
                        </Card>
                    );
                })}
            </div>
        </>
    );
};

export default SetupOverview;