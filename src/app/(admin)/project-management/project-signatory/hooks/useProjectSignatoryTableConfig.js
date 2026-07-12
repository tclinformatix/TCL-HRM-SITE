import { useMemo } from "react";
import { Badge, OverlayTrigger, Tooltip } from "react-bootstrap";
import formatDateText from "@/utils/formatDateText";

export const useProjectSignatoryTableConfig = ({
    can,
    openView,
    openEdit,
    setSelectedLayer,
    setShowDelete,
    setShowRecordHistory,
}) => {
    const columns = useMemo(() => [
        {
            key: "name",
            label: "Layer Name",
            underlineOnHover: true,
            render: (value) => (
                <span className="fw-medium text-dark">
                    {value || "—"}
                </span>
            ),
        },
        {
            key: "project",
            label: "Project Code",
            render: (value) => (
                <span className="font-monospace fs-13 text-secondary">
                    {value || "—"}
                </span>
            ),
        },
        {
            key: "project_name",
            label: "Project Name",
            render: (value) => (
                <span className="text-muted">
                    {value || "—"}
                </span>
            ),
        },
        {
            key: "layer_number",
            label: "Layer",
            align: "center",
            render: (val) => <Badge bg="primary" className="fs-6">Layer {val}</Badge>,
        },
        {
            key: "signatories",
            label: "Signatories",
            render: (value) => {
                if (!Array.isArray(value) || value.length === 0) {
                    return <span className="text-muted">—</span>;
                }
                
                const maxVisible = 2;
                const visibleSigs = value.slice(0, maxVisible);
                const extraSigs = value.slice(maxVisible);

                return (
                    <div className="d-flex align-items-center gap-1 flex-wrap">
                        {visibleSigs.map((sig) => (
                            <Badge
                                key={sig.employee_id || sig.id}
                                bg="primary-subtle"
                                className="text-primary border border-primary-subtle px-2 py-1 fs-11 fw-semibold"
                            >
                                {sig.employee_full_name || sig.name || sig.employee_id} ({sig.employee_id})
                            </Badge>
                        ))}
                        {extraSigs.length > 0 && (
                            <OverlayTrigger
                                placement="top"
                                overlay={
                                    <Tooltip id="extra-signatories-tooltip">
                                        <div className="text-start p-1 fs-12">
                                            {extraSigs.map((sig) => (
                                                <div key={sig.employee_id || sig.id} className="py-0.5">
                                                    {sig.employee_full_name || sig.name || sig.employee_id} ({sig.employee_id})
                                                </div>
                                            ))}
                                        </div>
                                    </Tooltip>
                                }
                            >
                                <Badge
                                    bg="secondary-subtle"
                                    className="text-secondary border border-secondary-subtle px-2 py-1 fs-11 fw-semibold cursor-pointer"
                                >
                                    +{extraSigs.length} more
                                </Badge>
                            </OverlayTrigger>
                        )}
                    </div>
                );
            },
        },
        {
            key: "created_at",
            label: "Created At",
            align: "center",
            render: formatDateText,
        },
    ], []);

    const actions = useMemo(() => [
        {
            key: "view",
            label: "View Details",
            icon: "solar:eye-broken",
            variant: "soft-info",
            visible: can.view,
            onClick: openView,
        },
        {
            key: "edit",
            label: "Edit",
            icon: "solar:pen-2-broken",
            variant: "soft-warning",
            visible: can.update,
            onClick: openEdit,
        },
        {
            key: "delete",
            label: "Delete",
            icon: "solar:trash-bin-trash-broken",
            variant: "soft-danger",
            visible: can.delete,
            onClick: (record) => {
                setSelectedLayer(record);
                setShowDelete(true);
            },
        },
        {
            key: "history",
            label: "View History",
            icon: "solar:history-broken",
            variant: "soft-secondary",
            visible: can.auditView,
            onClick: (record) => {
                setSelectedLayer(record);
                setShowRecordHistory(true);
            },
        },
    ], [can, openView, openEdit, setSelectedLayer, setShowDelete, setShowRecordHistory]);

    return {
        columns,
        actions,
    };
};

