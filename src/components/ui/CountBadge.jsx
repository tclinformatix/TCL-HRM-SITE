'use client';

import React from 'react';
import { Badge } from 'react-bootstrap';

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

    const isClickable = Boolean(onClick);

    return (
        <Badge
            bg={variant}
            className={`bg-opacity-10 text-${variant} fw-normal font-monospace fs-12 px-2.5 py-1 ${className}`}
            style={isClickable ? { cursor: 'pointer' } : undefined}
            onClick={(e) => {
                if (isClickable) {
                    e.stopPropagation();
                    onClick(e);
                }
            }}
        >
            {count}
        </Badge>
    );
};

export default CountBadge;
