import { useMemo } from "react";
import { Badge } from "react-bootstrap";

export const useSignatoryLayerTableConfig = ({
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
            align: "center",
            render: (val) => <Badge bg="primary" className="fs-6">Layer {val}</Badge>,
        },
        {
            key: "signatories_count",
            label: "Signatories",
            align: "center",
            render: (val) => <Badge bg="success" className="fs-6">{val}</Badge>,
        },
    ], []);

    const actions = useMemo(() => [
        {
            key: "view",
            onClick: openView,
        },
        {
            key: "edit",
            onClick: openEdit,
        },
        {
            key: "delete",
            onClick: (record) => {
                setSelectedLayer(record);
                setShowDelete(true);
            },
        },
        {
            key: "history",
            onClick: (record) => {
                setSelectedLayer(record);
                setShowRecordHistory(true);
            },
        },
    ], [openView, openEdit, setSelectedLayer, setShowDelete, setShowRecordHistory]);

    return {
 columns,
actions 
};
};
