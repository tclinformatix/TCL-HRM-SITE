'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { NEXT_ACTION_META } from '../utils/emergencyMeta';

/**
 * The record's next step as a soft chip, in the colour of the action.
 *
 * With `onClick` it becomes a shortcut to that step. It renders as a `span` with a button
 * role rather than a `<button>`, because it sits inside clickable rows and cards (the
 * phone cards are themselves buttons, and buttons cannot nest). The click is stopped there
 * so it doesn't also fire the row's own "open the record".
 */
const NextActionChip = ({ action, className = '', onClick = null }) => {
    const key = action?.key || action;
    const meta = NEXT_ACTION_META[key] || NEXT_ACTION_META.NONE;
    const clickable = typeof onClick === 'function';

    const activate = (e) => {
        e.stopPropagation();
        e.preventDefault();
        onClick();
    };

    return (
        <span
            className={`badge bg-${meta.variant}-subtle text-${meta.variant} border border-${meta.variant}-subtle fw-medium d-inline-flex align-items-center gap-1 text-wrap ${clickable ? 'text-decoration-underline' : ''} ${className}`}
            {...(clickable ? {
                role: 'button',
                tabIndex: 0,
                title: `${action?.label || meta.label} now`,
                style: { cursor: 'pointer' },
                onClick: activate,
                onKeyDown: (e) => {
                    if (e.key === 'Enter' || e.key === ' ') activate(e);
                },
            } : {})}
        >
            <IconifyIcon icon={meta.icon} className="flex-shrink-0" />
            {action?.label || meta.label}
        </span>
    );
};

export default NextActionChip;
