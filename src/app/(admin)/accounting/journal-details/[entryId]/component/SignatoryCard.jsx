import { Card, CardBody, CardHeader, Badge } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_MAP = {
    Pending:  { bg: "warning",   text: "dark",  icon: "solar:clock-circle-broken"     },
    Approved: { bg: "success",   text: "white", icon: "solar:check-circle-broken"     },
    Rejected: { bg: "danger",    text: "white", icon: "solar:close-circle-broken"     },
    default:  { bg: "secondary", text: "white", icon: "solar:question-circle-broken"  },
};

const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default;

// ─── Single employee row inside a layer ──────────────────────────────────────

const EmployeeRow = ({ emp, showStatus }) => {
    const approver  = emp.sequence_approver_informtion ?? {};
    const { bg, text, icon } = getStatus(emp.status);

    return (
        <div className="d-flex align-items-center justify-content-between gap-2 py-1">
            <div className="d-flex align-items-center gap-2 min-w-0">
                {/* Avatar */}
                {/* <div
                    className="rounded-circle bg-body-secondary text-muted d-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
                    style={{ width: 28, height: 28, fontSize: 11 }}
                >
                    {(approver.full_name || "?")[0]}
                </div> */}
                <div className="min-w-0">
                    <div className="fw-medium lh-sm text-truncate" style={{ fontSize: 13 }}>
                        {approver.full_name || "—"}
                    </div>
                    <div className="text-muted" style={{ fontSize: 11 }}>ID: {approver.id}</div>
                    {emp?.action_by_information?.comments && 
                        <div className="text-muted">Comment: {emp.action_by_information.comments}</div>
                    }
                </div>
            </div>

            {showStatus ? (
                <Badge
                    bg={bg}
                    text={text}
                    className="d-flex align-items-center gap-1 flex-shrink-0"
                    style={{ fontSize: 10 }}
                >
                    <IconifyIcon icon={icon} /> {emp.status}
                </Badge>
            ) : (
                <span className="text-muted" style={{ fontSize: 11 }}>—</span>
            )}
        </div>
    );
};

// ─── Single layer card ────────────────────────────────────────────────────────

const LayerCard = ({ seq, employees }) => {
    // Find the employee who acted (Approved or Rejected), if any
    const actor = employees.find(e => e.status === "Approved" || e.status === "Rejected");
    const layerStatus = actor?.status ?? "Pending";
    const { bg, text, icon } = getStatus(layerStatus);

    return (
        <div className="border rounded-3 overflow-auto">

            {/* Layer header */}
            <div className={`d-flex align-items-center justify-content-between px-3 py-2 bg-${bg} bg-opacity-10 border-bottom`}>
                <span className="fw-semibold d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                    <span
                        className={`rounded-circle bg-${bg} text-${text} d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
                        style={{ width: 22, height: 22, fontSize: 11 }}
                    >
                        {seq}
                    </span>
                    Layer {seq}
                    <span className="text-muted fw-normal" style={{ fontSize: 11 }}>
                        · {employees.length} {employees.length === 1 ? "approver" : "approvers"}
                    </span>
                </span>
                <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
                    <IconifyIcon icon={icon} /> {layerStatus}
                </Badge>
            </div>

            {/* Employees */}
            <div className="px-3 py-2 d-flex flex-column gap-1">
                {employees.map((emp) => {
                    // If layer is acted: show only the actor's status; hide others
                    const showStatus = !actor || emp === actor;
                    return (
                        <EmployeeRow
                            key={emp.sequence_approver_informtion?.id ?? Math.random()}
                            emp={emp}
                            showStatus={showStatus}
                        />
                    );
                })}

                {/* Timestamp — shown once per layer, from the actor or first employee */}
                {(actor ?? employees[0])?.action_at && (
                    <div className="text-muted d-flex align-items-center gap-1 mt-1 pt-1 border-top" style={{ fontSize: 11 }}>
                        <IconifyIcon icon="solar:calendar-broken" />
                        {(actor ?? employees[0]).action_at}
                    </div>
                )}
            </div>
        </div>
    );
};

// ─── Main panel ───────────────────────────────────────────────────────────────

/**
 * Renders the full signatories approval panel.
 *
 * @param {Object} signatory_details  — raw API object: { "1": [...employees], "2": [...] }
 */
const SignatoryCard = ({ signatory_details = {} }) => {
    // Sort layers by their numeric key (1 first)
    const layers = Object.entries(signatory_details)
        //.sort(([a], [b]) => +b - +a);   // [..., ["2", [...]], ["1", [...]]]

    const totalLayers    = layers.length;
    const resolvedLayers = layers.filter(([, emps]) =>
        emps.some(e => e.status === "Approved" || e.status === "Rejected")
    ).length;

    return (
        <Card className="border h-100">
            <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between">
                    <span className="fw-medium d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
                        Signatories
                    </span>
                    {totalLayers > 0 && (
                        <span className="text-muted small">{resolvedLayers}/{totalLayers} layers</span>
                    )}
                </div>
            </CardHeader>

            <CardBody className="d-flex flex-column gap-1">
                {layers.length === 0 ? (
                    <span className="text-muted small">No signatories assigned.</span>
                ) : (
                    layers.map(([seq, employees]) => (
                        <LayerCard key={seq} seq={seq} employees={employees} />
                    ))
                )}
            </CardBody>
        </Card>
    );
};

export default SignatoryCard;