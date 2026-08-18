import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Modern setup-progress header: an animated SVG progress ring + a single
 * continuous "water-fill" progress track. Self-contained (no extra deps,
 * no global CSS file).
 */
const ProgressHeader = ({ done = 0, total = 0, loading = false }) => {
    const pct = total ? Math.round((done / total) * 100) : 0;
    const complete = pct === 100 && total > 0;
    const inProgress = done < total ? 1 : 0;
    const pending = Math.max(total - done - inProgress, 0);

    // ring geometry
    const size = 104;
    const stroke = 10;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - (loading ? 0 : pct) / 100);

    const accent = complete ? '#16a34a' : '#0d6efd';
    const accentFrom = complete ? '#22c55e' : '#4f8cff';

    // Proportional zones: green (done) → blue (in progress) → light red (pending)
    const donePct = total ? (done / total) * 100 : 0;
    const activeEnd = total ? ((done + inProgress) / total) * 100 : 0;
    const trackGradient = complete
        ? 'linear-gradient(90deg, #16a34a, #22c55e)'
        : `linear-gradient(90deg,
            #16a34a 0%, #22c55e ${donePct}%,
            #3b82f6 ${donePct}%, #60a5fa ${activeEnd}%,
            #f87171 ${activeEnd}%, #fecaca 100%)`;

    return (
        <Card className="mb-3 shadow-sm border-light overflow-hidden">
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '5px',
                    background: `linear-gradient(180deg, ${accentFrom}, ${accent})`,
                }}
            />
            <CardBody>
                <div className="d-flex align-items-center gap-4 flex-wrap flex-md-nowrap">
                    {/* Progress ring */}
                    <div className="position-relative flex-shrink-0" style={{ width: size, height: size }}>
                        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                            <defs>
                                <linearGradient id="setupRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor={accentFrom} />
                                    <stop offset="100%" stopColor={accent} />
                                </linearGradient>
                            </defs>
                            <circle cx={size / 2} cy={size / 2} r={r} fill="none"
                                stroke="var(--bs-secondary-bg, #e9ecef)" strokeWidth={stroke} />
                            <circle cx={size / 2} cy={size / 2} r={r} fill="none"
                                stroke="url(#setupRingGrad)" strokeWidth={stroke} strokeLinecap="round"
                                strokeDasharray={circ} strokeDashoffset={offset}
                                style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.4,0,.2,1)' }} />
                        </svg>
                        <div className="position-absolute top-50 start-50 translate-middle text-center lh-1">
                            {complete ? (
                                <IconifyIcon icon="solar:verified-check-bold" className="text-success" style={{ fontSize: 34 }} />
                            ) : (
                                <>
                                    <div className="fw-bold" style={{ fontSize: 26, color: accent }}>
                                        {pct}<span style={{ fontSize: 14 }}>%</span>
                                    </div>
                                    <div className="text-muted" style={{ fontSize: 11 }}>{done}/{total}</div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Text + water-fill track */}
                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex align-items-center gap-2 mb-1">
                            <h5 className="mb-0 fw-bold">Accounting Setup</h5>
                            {complete ? (
                                <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:check-circle-bold" /> Ready to transact
                                </span>
                            ) : (
                                <span className="badge rounded-pill bg-primary-subtle text-primary">
                                    {total - done} step{total - done === 1 ? '' : 's'} left
                                </span>
                            )}
                        </div>
                        <p className="text-muted mb-3" style={{ fontSize: 13 }}>
                            {complete
                                ? 'All required configuration is complete — your accounting modules are ready.'
                                : 'Complete each step in order to enable accounting transactions.'}
                        </p>

                        {/* Proportional gradient track: done / in-progress / pending */}
                        <div className="setup-track" style={{ background: trackGradient }} />

                        {/* Legend */}
                        <div className="d-flex flex-wrap gap-3 mt-2" style={{ fontSize: 12 }}>
                            <span className="d-inline-flex align-items-center gap-1 text-muted">
                                <span className="setup-dot setup-dot--done" /> Done ({done})
                            </span>
                            <span className="d-inline-flex align-items-center gap-1 text-muted">
                                <span className="setup-dot setup-dot--active" /> In progress ({inProgress})
                            </span>
                            <span className="d-inline-flex align-items-center gap-1 text-muted">
                                <span className="setup-dot setup-dot--pending" /> Pending ({pending})
                            </span>
                        </div>

                        <style>{`
                            .setup-track {
                                height: 10px;
                                border-radius: 999px;
                                background: var(--bs-secondary-bg, #e9ecef);
                                overflow: hidden;
                                transition: background .5s ease;
                            }
                            .setup-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
                            .setup-dot--done { background: #16a34a; }
                            .setup-dot--active { background: #3b82f6; }
                            .setup-dot--pending { background: #f87171; }
                        `}</style>
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};

export default ProgressHeader;
