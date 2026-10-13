import React from 'react';
import AppBadge from './AppBadge';

/**
 * CountBadge — Enterprise component for table numeric count columns.
 * Displays count values in a standardized pill badge.
 * Supports optional `onClick` handler for interactive table column navigation.
 *
 * @param {number|string} count - The numeric count to display
 * @param {function} [onClick] - Optional click handler for column navigation
 * @param {string} [variant='primary'] - Badge color theme ('primary', 'info', etc.)
 * @param {string} [className] - Additional custom CSS classes
 */
const CountBadge = ({
    count,
    onClick,
    variant = 'primary',
    className = '',
}) => {
    if (count === undefined || count === null) {
        return <span className="text-muted">—</span>;
    }

    return (
        <AppBadge
            variant={variant}
            size="sm"
            pill
            className={`font-monospace fw-normal ${className}`}
            onClick={onClick}
        >
            {count}
        </AppBadge>
    );
};

export default CountBadge;
export { CountBadge };
