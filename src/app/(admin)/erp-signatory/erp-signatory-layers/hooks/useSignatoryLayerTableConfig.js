import { useMemo } from "react";
import { Badge } from "react-bootstrap";

export const useSignatoryLayerTableConfig = ({
    uiPermissions,
    openView,
    openEdit,
    setSelectedLayer,
    setShowDelete,
    setShowRecordHistory,
}) => {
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
            align:"center",
            render: (val) => <Badge bg="primary" className="fs-6">Layer {val}</Badge>,
        },
        {
            key: "signatories_count",
            label: "Signatories",
            align:"center",
            render: (val) => <Badge bg="success" className="fs-6">{val}</Badge>,
        },
    ], []);

    const actions = useMemo(() => [
        {
            key: "view",
            label: "View",
            icon: "solar:eye-broken",
            variant: "soft-info",
            visible: uiPermissions.canView,
            onClick: openView,
        },
        {
            key: "edit",
            label: "Edit",
            icon: "solar:pen-2-broken",
            variant: "soft-primary",
            visible: uiPermissions.canUpdate,
            onClick: openEdit,
        },
        {
            key: "delete",
            label: "Delete",
            icon: "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: uiPermissions.canDelete,
            onClick: (record) => {
                setSelectedLayer(record);
                setShowDelete(true);
            },
        },
        {
            key: "audit",
            label: "Audit History",
            icon: "solar:history-broken",
            variant: "soft-secondary",
            visible: uiPermissions.canAuditView,
            onClick: (record) => {
                setSelectedLayer(record);
                setShowRecordHistory(true);
            },
        },
    ].filter((a) => a.visible), [uiPermissions, openView, openEdit, setSelectedLayer, setShowDelete, setShowRecordHistory]);

    return { columns, actions };
};
