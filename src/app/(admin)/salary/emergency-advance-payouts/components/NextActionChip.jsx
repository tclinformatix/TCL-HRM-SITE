'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { NEXT_ACTION_META } from '../utils/emergencyMeta';

/** The record's next step as a soft chip, in the colour of the action. */
const NextActionChip = ({ action, className = '' }) => {
    const key = action?.key || action;
    const meta = NEXT_ACTION_META[key] || NEXT_ACTION_META.NONE;
    return (
        <span
            className={`badge bg-${meta.variant}-subtle text-${meta.variant} border border-${meta.variant}-subtle fw-medium d-inline-flex align-items-center gap-1 text-wrap ${className}`}
        >
            <IconifyIcon icon={meta.icon} className="flex-shrink-0" />
            {action?.label || meta.label}
        </span>
    );
};

export default NextActionChip;
