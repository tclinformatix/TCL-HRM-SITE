import { useMemo } from "react";

export const useSignatoryEngineTableConfig = ({
    can,
    fetchRecordDetails,
    setModalMode,
    setShowModal,
    setShowDeleteModal,
    handleShowRecordHistoryModal,
}) => {
    // ── Column definitions ────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key:    "name",
            label:  "Name",
            underlineOnHover: true,
            render: (value, record) => (
                <span 
                    className="fw-medium text-dark cursor-pointer"
                    onClick={(e) => {
                        e.stopPropagation()
                        fetchRecordDetails(record.id, record.company); 
                        setModalMode("view"); 
                        setShowModal(true);
                    }}
                >
                    {value || "—"}
                </span>
            )
        },
        {
            key:   "task_type",
            label: "Task Type",
            render: (value) => (
                <span className="text-dark fw-medium">{value ?? "—"}</span>
            ),
        },
        {
            key:   "company_name",
            label: "Company",
            render: (value) => (
                <span className="text-muted">{value ?? "All Companies"}</span>
            ),
        }
    ], [fetchRecordDetails, setModalMode, setShowModal]);

    // ── Action definitions ────────────────────────────────────────────────────
    const actions = useMemo(() => [
        {
            key:     "view",
            label:   "View",
            icon:    "solar:eye-broken",
            variant: "soft-info",
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setModalMode("view"); 
                setShowModal(true); 
            },
        },
        {
            key:     "edit",
            label:   "Edit",
            icon:    "solar:pen-2-broken",
            variant: "soft-primary",
            visible: () => can.update,
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setModalMode("edit"); 
                setShowModal(true); 
            },
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-broken",
            variant: "soft-danger",
            visible: () => can.delete,
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setShowDeleteModal(true); 
            },
        },
        {
            key:     "audit",
            label:   "Audit History",
            icon:    "solar:history-broken",
            variant: "soft-secondary",
            visible: () => can.auditView,
            onClick: (record) => handleShowRecordHistoryModal(record),
        },
    ], [can, fetchRecordDetails, setModalMode, setShowModal, setShowDeleteModal, handleShowRecordHistoryModal]);

    return { columns, actions };
};
