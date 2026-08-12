import { memo } from 'react';
import { Spinner } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';

/**
 * Store-driven tree row. Expansion + children come from the lazy tree store
 * (`tree` prop) rather than from a nested `account.children` array, so each level
 * is fetched on demand and the whole tree never lives in memory at once.
 */
const AccountTreeNode = ({
    account,
    level = 0,
    uiPermissions,
    onAddChild,
    onEdit,
    onView,
    onViewHistory,
    onDelete,
    accountTypeColors,
    isExpanded,
    isLoading,
    childNodes = [],
    onToggle,
    onIsExpanded,
    onIsLoading,
    onGetChildNodes,
}) => {
    const hasChildren = !!account.has_children;
    const indent = level * 30; // 30px per level

    const getAccountTypeBadge = (accountType) => {
        const variant = accountTypeColors[accountType] || 'secondary';
        return (
            <StatusBadge
                value={accountType}
                variant={variant}
                status_display={accountType || 'N/A'}
            />
        );
    };

    const getBalanceTypeBadge = (balanceType) => {
        const variant = balanceType === 'DEBIT' ? 'info' : 'warning';
        const label = balanceType === 'DEBIT' ? 'DR' : 'CR';
        return (
            <StatusBadge
                value={balanceType}
                variant={variant}
                status_display={label}
                className="ms-1"
            />
        );
    };

    return (
        <>
            <tr className={`account-tree-row${account.is_match ? ' table-warning' : ''}`}>
                <td style={{ paddingLeft: `${indent + 10}px` }}>
                    <div className="d-flex align-items-center">
                        {hasChildren ? (
                            <Button
                                variant="link"
                                size="sm"
                                className="p-0 me-2 text-decoration-none"
                                onClick={() => onToggle(account)}
                                style={{ width: '20px' }}
                                disabled={isLoading}
                            >
                                <IconifyIcon
                                    icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                    className="text-muted"
                                    style={{ opacity: isLoading ? 0.5 : 1 }}
                                />
                            </Button>
                        ) : (
                            <span style={{ width: '20px', display: 'inline-block', marginRight: '8px' }}></span>
                        )}
                        <div className="d-flex align-items-center">
                            {isLoading ? (
                                <Spinner
                                    animation="border"
                                    size="sm"
                                    className="text-warning me-2"
                                    style={{ width: '1.2rem', height: '1.2rem', borderWidth: '1.5px' }}
                                />
                            ) : (
                                <IconifyIcon
                                    icon={hasChildren ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                                    className={`me-2 ${hasChildren ? 'text-warning' : 'text-primary'}`}
                                    style={{ fontSize: '1.2rem' }}
                                />
                            )}
                            <div>
                                <span
                                    className="fw-semibold text-primary text-hover-underline"
                                    onClick={() => onView(account)}
                                >
                                    {account.name}
                                </span>
                                {!account.is_active && (
                                    <StatusBadge
                                        value="inactive"
                                        status_display="Inactive"
                                        variant="danger"
                                        className="ms-2"
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </td>
                <td>
                    <code
                        className="text-primary text-hover-underline"
                        onClick={() => onView(account)}
                    >
                        {account.code}
                    </code>
                </td>
                <td>{getAccountTypeBadge(account.account_type)}</td>
                <td>{getBalanceTypeBadge(account.normal_balance)}</td>
                <td>
                    {account.description ? (
                        <span className="text-muted small">{account.description.substring(0, 50)}{account.description.length > 50 ? '...' : ''}</span>
                    ) : (
                        <span className="text-muted">-</span>
                    )}
                </td>
                <td>
                    <div className="d-flex gap-1">
                        {uiPermissions.canCreate && (
                            <Button
                                variant="soft-success"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => onAddChild(account)}
                                title="Add Child Account"
                            >
                                <IconifyIcon icon="solar:add-folder-bold" className="fs-18" />
                            </Button>
                        )}
                        <Button
                            variant="soft-info"
                            size="sm"
                            className="d-inline-flex align-items-center justify-content-center"
                            style={{ width: '32px', height: '32px', padding: 0 }}
                            onClick={() => onView(account)}
                            title="View Details"
                        >
                            <IconifyIcon icon="solar:eye-broken" className="fs-18" />
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="soft-warning"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => onEdit(account)}
                                title="Edit Account"
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="fs-18" />
                            </Button>
                        )}
                        {uiPermissions.canDelete && !hasChildren && (
                            <Button
                                variant="soft-danger"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => onDelete(account)}
                                title="Delete Account"
                            >
                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-18" />
                            </Button>
                        )}
                        {uiPermissions.canAuditView && (
                            <Button
                                variant='soft-secondary'
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => onViewHistory(account)}
                                disabled={false}
                                title="View Edit History"
                            >
                                <IconifyIcon icon="solar:history-broken" className="fs-18" />
                            </Button>
                        )}
                    </div>
                </td>
            </tr>

            {/* Render children from the store (lazily loaded) */}
            {isExpanded && childNodes.map((child) => (
                <AccountTreeNode
                    key={child.id}
                    account={child}
                    level={level + 1}
                    uiPermissions={uiPermissions}
                    onAddChild={onAddChild}
                    onEdit={onEdit}
                    onView={onView}
                    onViewHistory={onViewHistory}
                    onDelete={onDelete}
                    accountTypeColors={accountTypeColors}
                    isExpanded={onIsExpanded(child.id)}
                    isLoading={onIsLoading(child.id)}
                    childNodes={onGetChildNodes(child.id)}
                    onToggle={onToggle}
                    onIsExpanded={onIsExpanded}
                    onIsLoading={onIsLoading}
                    onGetChildNodes={onGetChildNodes}
                />
            ))}
        </>
    );
};

export default memo(AccountTreeNode, (prevProps, nextProps) => {
    return (
        prevProps.account === nextProps.account &&
        prevProps.level === nextProps.level &&
        prevProps.uiPermissions === nextProps.uiPermissions &&
        prevProps.isExpanded === nextProps.isExpanded &&
        prevProps.isLoading === nextProps.isLoading &&
        prevProps.accountTypeColors === nextProps.accountTypeColors &&
        prevProps.childNodes.length === nextProps.childNodes.length &&
        prevProps.childNodes.every((child, idx) => child === nextProps.childNodes[idx])
    );
});
