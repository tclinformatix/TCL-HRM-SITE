'use client';

import React from 'react';

/**
 * CodeBadge — Standardized badge component for code / identifier columns across tables.
 *
 * Provides consistent styling:
 * `text-primary font-monospace fs-11 px-2.5 py-1 rounded-pill text-wrap text-start`
 *
 * @param {string|number} [value] - Code value to display
 * @param {React.ReactNode} [children] - Alternate children to display
 * @param {React.ReactNode} [fallback='—'] - Fallback when value is empty
 * @param {string} [className] - Additional classes
 * @param {object} [style] - Inline style overrides
 */
const CodeBadge = ({
    value,
    children,
    fallback = '—',
    className = '',
    style,
    ...props
}) => {
    const rawVal = value ?? children;

    if (rawVal === undefined || rawVal === null || rawVal === '') {
        return typeof fallback === 'string' ? (
            <span className="text-muted">{fallback}</span>
        ) : (
            fallback
        );
    }

    return (
        <span
            className={`text-primary font-monospace fs-11 px-2.5 py-1 rounded-pill text-wrap text-start ${className}`.trim()}
            style={style}
            {...props}
        >
            {rawVal}
        </span>
    );
};

export default CodeBadge;
export { CodeBadge };
