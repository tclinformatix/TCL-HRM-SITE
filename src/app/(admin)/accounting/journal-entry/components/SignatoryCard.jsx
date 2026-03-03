import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Spinner, Form, Alert } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

const SignatoryCard = ({ seq, info }) => {
    const { status, role, sequence_approver_informtion: approver, action_at } = info;
    const color = { Pending: "warning", Approved: "success", Rejected: "danger" }[status] ?? "secondary";
    return (
        <div className="d-flex align-items-start gap-3 p-3 border rounded bg-light">
            <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 fw-bold"
                style={{ width: 36, height: 36, fontSize: 13 }}>
                {seq}
            </div>
            <div className="flex-grow-1 min-w-0">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <span className="fw-semibold">{approver?.full_name || "—"}</span>
                    <Badge bg={color} className="text-capitalize">{status}</Badge>
                </div>
                <div className="small text-muted mt-1 d-flex flex-wrap gap-3">
                    <span>
                        <IconifyIcon icon="solar:user-id-broken" className="me-1" />{approver?.id}
                    </span>
                    <span>Role: {role}</span>
                    {action_at && 
                        <span>
                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />{action_at}
                        </span>
                    }
                </div>
            </div>
        </div>
    );
};

export default SignatoryCard;