import React, { useState, useMemo, useEffect, useRef } from "react";
import { Form } from "react-bootstrap"; // for Form.Label
import IconifyIcon from "@/components/wrappers/IconifyIcon";

const UniversalSearchableDropdown = ({
    className = "",
    options = [],
    value = null,
    onChange,
    placeholder = "Select...",
    name = "dropdown",
    label = null,                  // 🆕 new prop for Form.Label
    labelKey = "label",
    valueKey = "value",
    isMulti = false,
    isInvalid = false,
    required = false,
    disabled = false,
    icon = "solar:user-broken",
    showIcon = true,
    showAssignedToggle = false,
    assignedFilterKey = "isAssigned",
    searchByBothKeys = true,
    showLabelAndValue = false,
}) => {
    const dropdownRef = useRef(null);

    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selected, setSelected] = useState(isMulti ? [] : null);
    const [showAssigned, setShowAssigned] = useState("all");

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Sync external value changes
    useEffect(() => {
        if (isMulti) {
            const selectedItems = options.filter((opt) =>
                value?.includes(opt[valueKey])
            );
            setSelected(selectedItems);
        } else {
            const selectedItem = options.find(
                (opt) => opt[valueKey]?.toString() === value?.toString()
            );
            setSelected(selectedItem || null);
        }
    }, [value, options, isMulti, valueKey]);

    // Filter by search term and assigned toggle
    const filteredOptions = useMemo(() => {
        let filtered = options.filter((opt) => {
            const labelText = opt[labelKey]?.toString().toLowerCase() || "";
            const valText = opt[valueKey]?.toString().toLowerCase() || "";
            if (!searchTerm) return true;
            if (searchByBothKeys)
                return (
                    labelText.includes(searchTerm.toLowerCase()) ||
                    valText.includes(searchTerm.toLowerCase())
                );
            return labelText.includes(searchTerm.toLowerCase());
        });

        if (showAssigned === "assigned")
            filtered = filtered.filter((opt) => opt[assignedFilterKey]);
        if (showAssigned === "unassigned")
            filtered = filtered.filter((opt) => !opt[assignedFilterKey]);

        return filtered;
    }, [options, searchTerm, showAssigned, searchByBothKeys, assignedFilterKey, labelKey, valueKey]);

    const handleSelect = (item) => {
        if (isMulti) {
            const alreadySelected = selected.some(
                (sel) => sel[valueKey] === item[valueKey]
            );
            const newSelected = alreadySelected
                ? selected.filter((sel) => sel[valueKey] !== item[valueKey])
                : [...selected, item];
            setSelected(newSelected);
            onChange({
                target: { name, value: newSelected.map((sel) => sel[valueKey]) },
            });
        } else {
            setSelected(item);
            onChange({
                target: { name, value: item[valueKey] },
            });
            setIsOpen(false);
        }
    };

    const removeSelection = (item) => {
        if (isMulti) {
            const updated = selected.filter((sel) => sel[valueKey] !== item[valueKey]);
            setSelected(updated);
            onChange({
                target: { name, value: updated.map((sel) => sel[valueKey]) },
            });
        } else {
            setSelected(null);
            onChange({ target: { name, value: null } });
        }
    };

    const getDisplayText = (item) => {
        if (!item) return "";
        return showLabelAndValue
            ? `${item[labelKey]} (${item[valueKey]})`
            : item[labelKey];
    };

    return (
        <div className={`position-relative w-100 ${className}`} ref={dropdownRef}>
            {/* 🏷️ Label Section */}
            {label ? (
                typeof label === "string" ? (
                    <Form.Label>
                        {label}{" "}
                        {required && <span className="text-danger">*</span>}
                    </Form.Label>
                ) : (
                    label
                )
            ) : null}

            {/* Dropdown Control */}
            <div
                className={`form-control d-flex flex-wrap align-items-center justify-content-between gap-2 ${isInvalid ? "is-invalid" : ""
                    } ${disabled ? "bg-light" : ""}`}
                style={{
                    cursor: disabled ? "not-allowed" : "pointer",
                    minHeight: "42px",
                }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <div className="d-flex flex-wrap align-items-center gap-1 flex-grow-1">
                    {isMulti && selected?.length > 0 ? (
                        selected.map((item) => (
                            <span
                                key={item[valueKey]}
                                className="badge bg-primary-subtle text-primary d-flex align-items-center gap-1"
                            >
                                {showIcon && <IconifyIcon icon={icon} className="fs-12" />}
                                {getDisplayText(item)}
                                <IconifyIcon
                                    icon="solar:close-circle-bold-duotone"
                                    className="cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeSelection(item);
                                    }}
                                />
                            </span>
                        ))
                    ) : selected ? (
                        <span className="text-dark d-flex align-items-center justify-content-between gap-1 w-100">
                            {showIcon && <IconifyIcon icon={icon} className="fs-14" />}
                            {getDisplayText(selected)}
                            <IconifyIcon
                                icon="solar:close-circle-bold-duotone"
                                className="ms-1 cursor-pointer text-danger fs-18"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    removeSelection(selected);
                                }}
                            />
                        </span>
                    ) : (
                        <span className="text-muted">
                            {placeholder}
                            {required && " *"}
                        </span>
                    )}
                </div>
                <IconifyIcon
                    icon={
                        isOpen
                            ? "solar:alt-arrow-up-broken"
                            : "solar:alt-arrow-down-broken"
                    }
                />
            </div>

            {/* Dropdown Menu */}
            {isOpen && !disabled && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        // Needs to sit above Bootstrap modals/backdrops as well.
                        zIndex: 2000,
                        maxHeight: "350px",
                        overflow: "auto",
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                        {showAssignedToggle && (
                            <div className="d-flex justify-content-between mt-2">
                                {["all", "assigned", "unassigned"].map((filter) => (
                                    <button
                                        key={filter}
                                        className={`btn btn-sm ${showAssigned === filter
                                            ? "btn-primary"
                                            : "btn-outline-primary"
                                            }`}
                                        onClick={() => setShowAssigned(filter)}
                                    >
                                        {filter.charAt(0).toUpperCase() + filter.slice(1)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {filteredOptions.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No options found
                        </div>
                    ) : (
                        filteredOptions.map((opt) => (
                            <button
                                key={opt[valueKey]}
                                type="button"
                                className={`dropdown-item d-flex align-items-center ${isMulti &&
                                    selected.some((sel) => sel[valueKey] === opt[valueKey])
                                    ? "active"
                                    : ""
                                    }`}
                                onClick={() => handleSelect(opt)}
                            >
                                {showIcon && (
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon={icon} className="text-muted fs-12" />
                                        </div>
                                    </div>
                                )}
                                <div className="flex-grow-1 fw-medium">
                                    {getDisplayText(opt)}
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default UniversalSearchableDropdown;
