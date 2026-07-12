import { useMemo } from "react";

export const useSignatoryEngineTableConfig = ({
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
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setModalMode("view"); 
                setShowModal(true); 
            },
        },
        {
            key:     "edit",
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setModalMode("edit"); 
                setShowModal(true); 
            },
        },
        {
            key:     "delete",
            onClick: (record) => { 
                fetchRecordDetails(record.id, record.company); 
                setShowDeleteModal(true); 
            },
        },
        {
            key:     "history",
            onClick: (record) => handleShowRecordHistoryModal(record),
        },
    ], [fetchRecordDetails, setModalMode, setShowModal, setShowDeleteModal, handleShowRecordHistoryModal]);

    return {
 columns,
actions 
};
};
