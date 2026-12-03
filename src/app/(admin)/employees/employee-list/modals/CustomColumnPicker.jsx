'use client';

import React, { useMemo, useState } from 'react';
import { Form, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Column picker for the custom employee export.
 *
 * `groups` comes from the backend (`export_custom_columns.groups`):
 *   [{ key, label, columns: [{ key, label }] }]
 * Selected keys are kept in click order, which is the column order in the
 * exported file. Reuses the list styles registered by SearchableCheckboxList,
 * which is always rendered alongside this in the export modal.
 */
const CustomColumnPicker = ({
    groups = [],
    fixedColumns = [],
    maxColumns = 10,
    selected = [],
    onChange,
}) => {
    const [search, setSearch] = useState('');

    const labelByKey = useMemo(() => {
        const map = {};
        groups.forEach((group) => {
            group.columns.forEach((column) => {
                map[column.key] = { label: column.label, group: group.label.replace(/^Employee /, '') };
            });
        });
        return map;
    }, [groups]);

    const filteredGroups = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return groups;
        return groups
            .map((group) => (
                group.label.toLowerCase().includes(q)
                    ? group
                    : { ...group, columns: group.columns.filter((c) => c.label.toLowerCase().includes(q)) }
            ))
            .filter((group) => group.columns.length > 0);
    }, [groups, search]);

    const selectedSet = useMemo(() => new Set(selected), [selected]);
    const limitReached = selected.length >= maxColumns;

    const toggle = (key) => {
        if (selectedSet.has(key)) {
            onChange(selected.filter((k) => k !== key));
        } else if (!limitReached) {
            onChange([...selected, key]);
        }
    };

    return (
        <Form.Group>
            <div className="d-flex align-items-center justify-content-between mb-1">
                <Form.Label className="fw-semibold text-body fs-13 mb-0">
                    Columns <span className="text-danger">*</span>
                </Form.Label>
                <Badge
                    bg={limitReached ? 'warning-subtle' : 'primary-subtle'}
                    className={`border px-2 py-1 fs-11 ${limitReached ? 'text-warning border-warning-subtle' : 'text-primary border-primary-subtle'}`}
                >
                    {selected.length} / {maxColumns} selected
                </Badge>
            </div>

            {/* Selected columns, in export order */}
            <div className="border rounded-3 p-2 mb-2">
                <div className="d-flex flex-wrap gap-2 align-items-center">
                    {fixedColumns.map((label) => (
                        <span key={label} className="badge bg-body-tertiary text-secondary border fs-11 fw-semibold px-2 py-1" title="Always included">
                            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1 align-middle" />
                            {label}
                        </span>
                    ))}
                    {selected.map((key, index) => (
                        <span key={key} className="selection-pill-custom" title={labelByKey[key]?.group}>
                            <span className="me-1 opacity-75">{index + 1}.</span>
                            <span className="text-truncate" style={{ maxWidth: '180px' }}>
                                {labelByKey[key]?.label || key}
                            </span>
                            <span
                                role="button"
                                className="d-flex align-items-center ms-1 hover-text-danger"
                                onClick={() => toggle(key)}
                            >
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                            </span>
                        </span>
                    ))}
                    {selected.length === 0 && (
                        <span className="text-muted fs-12">Pick columns below — they appear in the order you select them.</span>
                    )}
                    {selected.length > 0 && (
                        <button type="button" className="btn-link-action ms-auto" onClick={() => onChange([])}>
                            Clear all
                        </button>
                    )}
                </div>
            </div>

            <div className="search-box-wrapper mb-2">
                <IconifyIcon icon="solar:magnifer-broken" className="search-box-icon text-muted" />
                <Form.Control
                    className="search-box-input"
                    placeholder="Search columns (e.g. Bank Name, Blood Group)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                    <button type="button" className="search-box-clear" onClick={() => setSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                    </button>
                )}
            </div>

            <div className="scrollable-list-container custom-scrollable-container" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                {filteredGroups.length === 0 ? (
                    <div className="text-muted text-center py-4 fs-12">No columns match your search</div>
                ) : (
                    filteredGroups.map((group) => {
                        const pickedInGroup = group.columns.filter((c) => selectedSet.has(c.key)).length;
                        return (
                            <div key={group.key} className="mb-3">
                                <div className="group-header d-flex align-items-center justify-content-between">
                                    <span className="group-title">{group.label}</span>
                                    {pickedInGroup > 0 && (
                                        <span className="badge bg-primary-subtle text-primary rounded-pill fs-10 px-2">
                                            {pickedInGroup}
                                        </span>
                                    )}
                                </div>
                                <div className="checkbox-list-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
                                    {group.columns.map((column) => {
                                        const isSelected = selectedSet.has(column.key);
                                        const isDisabled = !isSelected && limitReached;
                                        return (
                                            <div
                                                key={column.key}
                                                onClick={() => !isDisabled && toggle(column.key)}
                                                className={`list-item-interactive ${isSelected ? 'item-selected' : ''}`}
                                                style={{
                                                    padding: '8px 12px',
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                    opacity: isDisabled ? 0.5 : 1,
                                                }}
                                                title={isDisabled ? `You can select up to ${maxColumns} columns` : undefined}
                                            >
                                                <div className="d-flex align-items-center gap-2 overflow-hidden w-100">
                                                    {isSelected ? (
                                                        <IconifyIcon icon="solar:check-square-bold" className="text-primary fs-18 flex-shrink-0" />
                                                    ) : (
                                                        <div className="checkbox-outline-custom flex-shrink-0" />
                                                    )}
                                                    <span className={`fs-13 fw-semibold text-truncate user-select-none ${isSelected ? 'text-primary' : 'text-body'}`}>
                                                        {column.label}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
            <Form.Text className="text-muted fs-11 mt-1 d-block">
                The report is laid out in landscape, so up to {maxColumns} columns fit alongside {fixedColumns.join(', ')}.
            </Form.Text>
        </Form.Group>
    );
};

export default CustomColumnPicker;
