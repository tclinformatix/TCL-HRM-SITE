import { useMemo } from "react";
import { Badge, OverlayTrigger, Tooltip } from "react-bootstrap";

export const useSignatoryLayerTableConfig = ({
    openView,
    openEdit,
    setSelectedLayer,
    setShowDelete,
    setShowRecordHistory,
    onView,
    onEdit,
    onDelete,
    onHistory,
}) => {
    const handleView = onView || openView;
    const handleEdit = onEdit || openEdit;
    const handleDelete = onDelete || setShowDelete;
    const handleHistory = onHistory || ((record) => {
        if (setSelectedLayer) setSelectedLayer(record);
        if (setShowRecordHistory) setShowRecordHistory(true);
    });

    const columns = useMemo(() => [
        {
            key: "name",
            label: "Name",
            underlineOnHover: true,
            render: (value) => (
                <span className="fw-medium text-dark">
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
    ], []);

    const actions = useMemo(() => [
        {
            key: "view",
            onClick: handleView,
        },
        {
            key: "edit",
            onClick: handleEdit,
        },
        {
            key: "delete",
            onClick: handleDelete,
        },
        {
            key: "history",
            onClick: handleHistory,
        },
    ], [handleView, handleEdit, handleDelete, handleHistory]);

    return {
        columns,
        actions,
    };
};
