'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useState, useEffect, useMemo } from 'react';

/**
 * SearchableEmployeeDropdown Component
 * Reusable dropdown component for employee selection with search functionality
 */
const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`
                .toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm) ||
            employee.employee_designation_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [employees, searchTerm]);

    const handleSelect = (employee) => {
        setSelectedEmployee(employee);
        onChange({
            target: {
                name: name,
                value: employee.employee_id
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setSelectedEmployee(null);
        onChange({
            target: {
                name: name,
                value: ''
            }
        });
        setSearchTerm('');
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? (
                        <div>
                            <div>{selectedEmployee.employee_full_name} (ID: {selectedEmployee.employee_id})</div>
                            {selectedEmployee.employee_designation_name && (
                                <small className="text-muted">{selectedEmployee.employee_designation_name}</small>
                            )}
                        </div>
                    ) : placeholder}
                </span>
                <div className="d-flex align-items-center gap-2">
                    {selectedEmployee && !disabled && (
                        <IconifyIcon
                            icon="solar:close-circle-broken"
                            className="text-danger"
                            style={{ cursor: 'pointer', fontSize: '18px' }}
                            onClick={handleClear}
                        />
                    )}
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>
            </div>

            {isOpen && !disabled && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search by name, ID, or designation..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        filteredEmployees.map(employee => (
                            <button
                                key={employee.employee_id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(employee)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">
                                        {employee.employee_full_name}
                                    </div>
                                    <small className="text-muted">
                                        ID: {employee.employee_id}
                                        {employee.employee_designation_name && (
                                            <> • {employee.employee_designation_name}</>
                                        )}
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default SearchableEmployeeDropdown;