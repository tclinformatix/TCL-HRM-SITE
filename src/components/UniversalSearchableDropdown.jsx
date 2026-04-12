import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Form } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { createPortal } from "react-dom";

const UniversalSearchableDropdown = ({
    className = "",
    options = [],
    value = null,
    onChange,
    placeholder = "Select...",
    name = "dropdown",
    label = null,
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
    const controlRef  = useRef(null);
    const menuRef     = useRef(null);

    const [menuStyle,    setMenuStyle]    = useState({});
    const [isOpen,       setIsOpen]       = useState(false);
    const [searchTerm,   setSearchTerm]   = useState("");
    const [selected,     setSelected]     = useState(isMulti ? [] : null);
    const [showAssigned, setShowAssigned] = useState("all");

    // ── Position ───────────────────────────────────────────────────────────

    const updateMenuPosition = useCallback(() => {
        if (!controlRef.current) return;
        const rect = controlRef.current.getBoundingClientRect();
        setMenuStyle({
            position:  "fixed",
            top:       rect.bottom,
            left:      rect.left,
            width:     rect.width,
            zIndex:    9999,
            maxHeight: "350px",
            overflowY: "auto",
        });
    }, []);

    // ── Click-outside + scroll/resize ──────────────────────────────────────

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                dropdownRef.current && !dropdownRef.current.contains(e.target) &&
                menuRef.current     && !menuRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        if (isOpen) {
            window.addEventListener("scroll", updateMenuPosition, true);
            window.addEventListener("resize", updateMenuPosition);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", updateMenuPosition, true);
            window.removeEventListener("resize", updateMenuPosition);
        };
    }, [isOpen, updateMenuPosition]);

    // ── Sync external value ────────────────────────────────────────────────

    useEffect(() => {
        if (isMulti) {
            setSelected(options.filter((opt) => value?.includes(opt[valueKey])));
        } else {
            setSelected(options.find((opt) => opt[valueKey]?.toString() === value?.toString()) || null);
        }
    }, [value, options, isMulti, valueKey]);

    // ── Filtered options ───────────────────────────────────────────────────

    const filteredOptions = useMemo(() => {
        let filtered = options.filter((opt) => {
            const labelText = opt[labelKey]?.toString().toLowerCase() || "";
            const valText   = opt[valueKey]?.toString().toLowerCase() || "";
            if (!searchTerm) return true;
            return searchByBothKeys
                ? labelText.includes(searchTerm.toLowerCase()) || valText.includes(searchTerm.toLowerCase())
                : labelText.includes(searchTerm.toLowerCase());
        });
        if (showAssigned === "assigned")   filtered = filtered.filter((opt) =>  opt[assignedFilterKey]);
        if (showAssigned === "unassigned") filtered = filtered.filter((opt) => !opt[assignedFilterKey]);
        return filtered;
    }, [options, searchTerm, showAssigned, searchByBothKeys, assignedFilterKey, labelKey, valueKey]);

    // ── Handlers ───────────────────────────────────────────────────────────

    const handleSelect = (item) => {
        if (isMulti) {
            const alreadySelected = selected.some((sel) => sel[valueKey] === item[valueKey]);
            const newSelected = alreadySelected
                ? selected.filter((sel) => sel[valueKey] !== item[valueKey])
                : [...selected, item];
            setSelected(newSelected);
            onChange({ target: { name, value: newSelected.map((sel) => sel[valueKey]) } });
        } else {
            setSelected(item);
            onChange({ target: { name, value: item[valueKey] } });
            setIsOpen(false);
        }
    };

    const removeSelection = (item) => {
        if (isMulti) {
            const updated = selected.filter((sel) => sel[valueKey] !== item[valueKey]);
            setSelected(updated);
            onChange({ target: { name, value: updated.map((sel) => sel[valueKey]) } });
        } else {
            setSelected(null);
            onChange({ target: { name, value: null } });
        }
    };

    const getDisplayText = (item) => {
        if (!item) return "";
        return showLabelAndValue ? `${item[labelKey]} (${item[valueKey]})` : item[labelKey];
    };

    const isOptionSelected = (opt) => isMulti && selected.some((sel) => sel[valueKey] === opt[valueKey]);

    // ── Render ─────────────────────────────────────────────────────────────

    return (
        <div className={`position-relative w-100 ${className}`} ref={dropdownRef}>

            {/* Label */}
            {label && (
                typeof label === "string"
                    ? <Form.Label>{label} {required && <span className="text-danger">*</span>}</Form.Label>
                    : label
            )}

            {/* Control */}
            <div
                ref={controlRef}
                className={`form-control d-flex flex-wrap align-items-center justify-content-between gap-2 ${isInvalid ? "is-invalid" : ""} ${disabled ? "bg-light" : ""}`}
                style={{ cursor: disabled ? "not-allowed" : "pointer", minHeight: "42px" }}
                onClick={() => {
                    if (disabled) return;
                    updateMenuPosition();
                    setIsOpen(o => !o);
                }}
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
                                {!disabled && 
                                    <IconifyIcon
                                        icon="solar:close-circle-bold-duotone"
                                        className="cursor-pointer"
                                        onClick={(e) => { e.stopPropagation(); removeSelection(item); }}
                                    />
                                }
                            </span>
                        ))
                    ) : selected ? (
                        <span className="text-dark d-flex align-items-center justify-content-between gap-1 w-100">
                            {showIcon && <IconifyIcon icon={icon} className="fs-14" />}
                            {getDisplayText(selected)}
                            {!disabled && 
                                <IconifyIcon
                                    icon="solar:close-circle-bold-duotone"
                                    className="ms-1 cursor-pointer text-danger fs-18"
                                    onClick={(e) => { e.stopPropagation(); removeSelection(selected); }}
                                />
                            }
                        </span>
                    ) : (
                        <span className="text-muted">{placeholder}{required && " *"}</span>
                    )}
                </div>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {/* Portal Menu */}
            {isOpen && !disabled && createPortal(
                <div
                    ref={menuRef}
                    style={{
                        ...menuStyle,
                        display:         "block",
                        backgroundColor: "#fff",
                        border:          "1px solid rgba(0,0,0,.15)",
                        borderRadius:    "0.375rem",
                        boxShadow:       "0 0.5rem 1rem rgba(0,0,0,.175)",
                        overflowY:       "auto",
                    }}
                >
                    {/* Search */}
                    <div style={{ padding: "8px" }}>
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
                                        className={`btn btn-sm ${showAssigned === filter ? "btn-primary" : "btn-outline-primary"}`}
                                        onClick={() => setShowAssigned(filter)}
                                    >
                                        {filter.charAt(0).toUpperCase() + filter.slice(1)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Options */}
                    {filteredOptions.length === 0 ? (
                        <div style={{ padding: "12px", textAlign: "center", color: "#6c757d" }}>
                            No options found
                        </div>
                    ) : (
                        filteredOptions.map((opt) => (
                            <button
                                key={opt[valueKey]}
                                type="button"
                                style={{
                                    display:         "flex",
                                    alignItems:      "center",
                                    width:           "100%",
                                    padding:         "8px 16px",
                                    border:          "none",
                                    backgroundColor: isOptionSelected(opt) ? "#0d6efd" : "transparent",
                                    color:           isOptionSelected(opt) ? "#fff"    : "#212529",
                                    cursor:          "pointer",
                                    textAlign:       "left",
                                }}
                                onMouseEnter={(e) => {
                                    if (!isOptionSelected(opt))
                                        e.currentTarget.style.backgroundColor = "#f8f9fa";
                                }}
                                onMouseLeave={(e) => {
                                    if (!isOptionSelected(opt))
                                        e.currentTarget.style.backgroundColor = "transparent";
                                }}
                                onClick={() => handleSelect(opt)}
                            >
                                {showIcon && (
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon={icon} className="text-muted fs-12" />
                                        </div>
                                    </div>
                                )}
                                <div style={{ fontWeight: 500 }}>{getDisplayText(opt)}</div>
                            </button>
                        ))
                    )}
                </div>,
                document.body
            )}
        </div>
    );
};

export default UniversalSearchableDropdown;