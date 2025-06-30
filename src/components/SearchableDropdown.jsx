import React, { useState, useEffect, useMemo } from 'react';
import { Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SearchableDropdown = ({
    // Data and selection
    data = [],
    value = '',
    onChange,

    // Search functionality
    searchValue = '',
    onSearchChange,
    searchFields = ['name'], // Fields to search in

    // Display configuration
    label = '',
    placeholder = 'Search...',
    required = false,
    disabled = false,

    // Validation
    isInvalid = false,
    errorMessage = '',

    // Dropdown configuration
    maxHeight = '200px',
    showClearOption = false,
    clearOptionText = 'All Items',
    emptyMessage = 'No items found',
    emptyIcon = 'solar:file-text-broken',

    // Custom rendering functions
    getItemValue = (item) => item.id,
    getItemDisplay = (item) => item.name,
    renderItem = null, // Custom item renderer

    // Success message
    showSelectedConfirmation = false,
    getSelectedDisplay = null,

    // Styling
    size = 'md',
    className = ''
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [internalSearchValue, setInternalSearchValue] = useState(searchValue);

    // Use internal search state if no external search control is provided
    const currentSearchValue = onSearchChange ? searchValue : internalSearchValue;
    const handleSearchChange = onSearchChange || setInternalSearchValue;

    // Helper function to get nested object values
    const getNestedValue = (obj, path) => {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : '';
        }, obj);
    };

    // Filter data based on search
    const filteredData = useMemo(() => {
        if (!currentSearchValue.trim()) return data;

        const searchTerm = currentSearchValue.toLowerCase();
        return data.filter(item => {
            return searchFields.some(field => {
                const fieldValue = getNestedValue(item, field);
                return fieldValue && fieldValue.toString().toLowerCase().includes(searchTerm);
            });
        });
    }, [data, currentSearchValue, searchFields]);

    // Handle item selection
    const handleItemSelect = (item) => {
        const itemValue = getItemValue(item);
        const itemDisplay = getItemDisplay(item);

        onChange && onChange(itemValue, item);
        handleSearchChange(itemDisplay);
        setIsOpen(false);
    };

    // Handle clear selection
    const handleClearSelect = () => {
        onChange && onChange('', null);
        handleSearchChange(clearOptionText);
        setIsOpen(false);
    };

    // Handle input changes
    const handleInputChange = (e) => {
        const newValue = e.target.value;
        handleSearchChange(newValue);
        setIsOpen(true);

        // Clear selection if user types something different
        if (value && newValue !== getItemDisplay(data.find(item => getItemValue(item) === value))) {
            onChange && onChange('', null);
        }
    };

    // Handle input focus
    const handleInputFocus = () => {
        setIsOpen(true);
    };

    // Click outside handler
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isOpen && !event.target.closest('.searchable-dropdown-container')) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Default item renderer
    const defaultRenderItem = (item, index) => (
        <div
            key={getItemValue(item)}
            className="p-2 border-bottom cursor-pointer hover-bg-light"
            style={{ cursor: 'pointer' }}
            onClick={() => handleItemSelect(item)}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
        >
            <div>{getItemDisplay(item)}</div>
        </div>
    );

    // Get selected item for confirmation display
    const selectedItem = value ? data.find(item => getItemValue(item) === value) : null;
    const selectedDisplayText = selectedItem ?
        (getSelectedDisplay ? getSelectedDisplay(selectedItem) : getItemDisplay(selectedItem)) :
        '';

    return (
        <Form.Group className={`mb-3 ${className}`}>
            {label && (
                <Form.Label>
                    {label}
                    {required && <span className="text-danger"> *</span>}
                </Form.Label>
            )}

            <div className="position-relative searchable-dropdown-container">
                <Form.Control
                    type="text"
                    placeholder={placeholder}
                    value={currentSearchValue}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    isInvalid={isInvalid}
                    disabled={disabled}
                    size={size}
                />

                {isOpen && !disabled && (
                    <div
                        className="position-absolute w-100 bg-white border rounded shadow-sm mt-1"
                        style={{ zIndex: 1050, maxHeight, overflowY: 'auto' }}
                    >
                        {/* Clear option */}
                        {showClearOption && (
                            <div
                                className="p-2 border-bottom cursor-pointer hover-bg-light text-muted"
                                style={{ cursor: 'pointer' }}
                                onClick={handleClearSelect}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                            >
                                <small>{clearOptionText}</small>
                            </div>
                        )}

                        {/* Filtered items */}
                        {filteredData.length > 0 ? (
                            filteredData.map((item, index) =>
                                renderItem ? renderItem(item, index, handleItemSelect) : defaultRenderItem(item, index)
                            )
                        ) : (
                            <div className="p-3 text-center text-muted">
                                <IconifyIcon icon={emptyIcon} className="fs-24 mb-2" />
                                <div>{emptyMessage}</div>
                            </div>
                        )}
                    </div>
                )}

                <Form.Control.Feedback type="invalid">{errorMessage}</Form.Control.Feedback>
            </div>

            {/* Selected confirmation */}
            {showSelectedConfirmation && value && selectedDisplayText && (
                <div className="mt-1">
                    <small className="text-success">
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Selected: {selectedDisplayText}
                    </small>
                </div>
            )}
        </Form.Group>
    );
};

export default SearchableDropdown;