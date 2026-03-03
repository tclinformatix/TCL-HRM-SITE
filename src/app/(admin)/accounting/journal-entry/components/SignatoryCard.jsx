import { Card, CardBody, CardHeader, Badge } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

// ─── Single signatory row ─────────────────────────────────────────────────────

const SignatoryRow = ({ seq, info }) => {
    const { status, role, sequence_approver_informtion: approver, action_at } = info;

    const STATUS_MAP = {
        Pending:  { bg: "warning", icon: "solar:clock-circle-broken" },
        Approved: { bg: "success", icon: "solar:check-circle-broken" },
        Rejected: { bg: "danger",  icon: "solar:close-circle-broken" },
    };
    const { bg, icon } = STATUS_MAP[status] ?? { bg: "secondary", icon: "solar:question-circle-broken" };

    return (
        <div className="d-flex align-items-start gap-2 p-2 border rounded-3 bg-light position-relative overflow-hidden">
            <div className={`bg-${bg} rounded-start position-absolute top-0 start-0 bottom-0`} style={{ width: 3 }} />
            <div
                className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0 fw-bold ms-2"
                style={{ width: 32, height: 32, fontSize: 12 }}
            >
                {seq}
            </div>
            <div className="flex-grow-1 min-w-0">
                <div className="d-flex align-items-start justify-content-between gap-1 flex-wrap">
                    <div>
                        <div className="fw-semibold lh-sm" style={{ fontSize: 13 }}>{approver?.full_name || "—"}</div>
                        <div className="text-muted" style={{ fontSize: 11 }}>ID: {approver?.id} · {role}</div>
                    </div>
                    <Badge bg={bg} className="d-flex align-items-center gap-1 flex-shrink-0" style={{ fontSize: 10 }}>
                        <IconifyIcon icon={icon} /> {status}
                    </Badge>
                </div>
                {action_at && (
                    <div className="text-muted mt-1 d-flex align-items-center gap-1" style={{ fontSize: 11 }}>
                        <IconifyIcon icon="solar:calendar-broken" /> {action_at}
                    </div>
                )}
            </div>
        </div>
    );
};

// ─── Full signatories panel ───────────────────────────────────────────────────

const SignatoryCard = ({ signatories = [] }) => (
    <Card className="border h-100">
        <CardHeader className="py-2 border-bottom">
            <span className="fw-medium d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
                Signatories
                <Badge bg="primary" pill>{signatories.length}</Badge>
            </span>
        </CardHeader>
        <CardBody className="d-flex flex-column gap-2">
            {signatories.length === 0
                ? <span className="text-muted small">No signatories assigned.</span>
                : signatories.map(([seq, info]) => <SignatoryRow key={seq} seq={seq} info={info} />)
            }
        </CardBody>
    </Card>
);

export default SignatoryCard;