import { useMemo } from "react";

export const useSignatoryEngineTableConfig = ({
    uiPermissions,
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
                    onClick={() => {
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
            visible: uiPermissions.canView,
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
            visible: uiPermissions.canUpdate,
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setModalMode("edit"); 
                setShowModal(true); 
            },
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: uiPermissions.canDelete,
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
            visible: uiPermissions.canAuditView,
            onClick: (record) => handleShowRecordHistoryModal(record),
        },
    ].filter((a) => a.visible), [uiPermissions, fetchRecordDetails, setModalMode, setShowModal, setShowDeleteModal, handleShowRecordHistoryModal]);

    return { columns, actions };
};
