import { Alert, Badge, Col, Form, Modal, Placeholder, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton';

const EmployeeCheckbox = ({ emp, checked, onToggle, disabled }) => (
    <Form.Check
        type="checkbox"
        id={`edit-emp-${emp.employee_id}`}
        checked={checked}
        onChange={() => onToggle(emp.employee_id)}
        disabled={disabled}
        className="mb-2"
        label={
            <div>
                <div className="fw-medium">{emp.employee_full_name}</div>
                <small className="text-muted">
                    ID: {emp.employee_id}
                    {emp.employee_designation?.title ? ` • ${emp.employee_designation.title}` : ""}
                </small>
            </div>
        }
    />
);

export default EmployeeCheckbox;