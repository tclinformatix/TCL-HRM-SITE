import { Table } from "react-bootstrap";

const ChangesTable = ({ changes }) => {
    if (!changes?.length) {
        return <p className="text-muted small mb-0 ps-2">No field-level changes recorded.</p>;
    }

    return (
        <>
            <Table size="sm" bordered className="mb-0 small table-responsive">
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
            {/* <div className="mt-2 ps-3">
                <small className="text-muted d-block mb-1">
                    <strong>Changes ({record.changes_count}):</strong>
                </small>
                <ul className="mb-0" style={{ fontSize: '0.85rem' }}>
                    {record.changes_made.map((change, idx) => (
                        <li key={idx} className="mb-1">
                            <span className="text-muted">{change.display}</span>
                        </li>
                    ))}
                </ul>
            </div> */}
        </>
    );
};

export default ChangesTable;