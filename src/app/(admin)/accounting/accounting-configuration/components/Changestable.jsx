import { Modal, Button, Alert, Spinner, Badge, Collapse, Table } from "react-bootstrap";

const ChangesTable = ({ changes }) => {
    if (!changes?.length) {
        return <p className="text-muted small mb-0 ps-2">No field-level changes recorded.</p>;
    }

    return (
        <Table size="sm" bordered className="mb-0 small">
            <thead className="table-light">
                <tr>
                    <th>Field</th>
                    <th>Old Value</th>
                    <th>New Value</th>
                </tr>
            </thead>
            <tbody>
                {changes.map((change, idx) => (
                    <tr key={idx}>
                        <td className="fw-semibold text-nowrap">{change.field_name || change.field}</td>
                        <td>
                            <span className="text-danger">
                                {change.old_value ?? <em className="text-muted">—</em>}
                            </span>
                        </td>
                        <td>
                            <span className="text-success">
                                {change.new_value ?? <em className="text-muted">—</em>}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );
};

export default ChangesTable;