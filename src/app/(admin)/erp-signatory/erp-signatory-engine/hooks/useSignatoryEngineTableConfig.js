import { useMemo } from "react";

export const useSignatoryEngineTableConfig = ({
    onView,
    onDelete,
    onHistory,
}) => {
    // ── Column definitions ────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key:    "name",
            label:  "Name",
            underlineOnHover: true,
            render: (value) => (
                <span className="fw-medium text-dark">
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
    ], []);

    // ── Action definitions ────────────────────────────────────────────────────
    const actions = useMemo(() => [
        {
            key:     "view",
            onClick: onView,
        },
        {
            key:     "delete",
            onClick: onDelete,
        },
        {
            key:     "history",
            onClick: onHistory,
        },
    ], [onView, onDelete, onHistory]);

    return {
        columns,
        actions,
    };
};
