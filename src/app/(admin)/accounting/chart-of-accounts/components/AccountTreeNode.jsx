import { useState, useEffect } from 'react';
import { Button, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
    expandAll
}) => {
    // Initialize based on expandAll prop
    const [isExpanded, setIsExpanded] = useState(expandAll || false);

    const hasChildren = account.children && account.children.length > 0;
    const indent = level * 30; // 30px per level

    const toggleExpand = () => {
        if (hasChildren) {
            setIsExpanded(!isExpanded);
        }
    };

    const getAccountTypeBadge = (accountType) => {
        const color = accountTypeColors[accountType] || 'secondary';
        return <Badge bg={color}>{accountType || 'N/A'}</Badge>;
    };

    const getBalanceTypeBadge = (balanceType) => {
        const color = balanceType === 'DEBIT' ? 'info' : 'warning';
        return (
            <Badge bg={color} className="ms-1">
                {balanceType === 'DEBIT' ? 'DR' : 'CR'}
            </Badge>
        );
    };

    // Update isExpanded when expandAll changes
    useEffect(() => {
        if (expandAll !== undefined && expandAll !== null) {
            setIsExpanded(expandAll);
        }
    }, [expandAll]);

    return (
        <>
            <tr className="account-tree-row">
                <td style={{ paddingLeft: `${indent + 10}px` }}>
                    <div className="d-flex align-items-center">
                        {hasChildren ? (
                            <Button
                                variant="link"
                                size="sm"
                                className="p-0 me-2 text-decoration-none"
                                onClick={toggleExpand}
                                style={{ width: '20px' }}
                            >
                                <IconifyIcon
                                    icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                    className="text-muted"
                                />
                            </Button>
                        ) : (
                            <span style={{ width: '20px', display: 'inline-block', marginRight: '8px' }}></span>
                        )}
                        <div className="d-flex align-items-center">
                            <IconifyIcon
                                icon={hasChildren ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                                className={`me-2 ${hasChildren ? 'text-warning' : 'text-primary'}`}
                                style={{ fontSize: '1.2rem' }}
                            />
                            <div>
                                <div className="fw-semibold">{account.name}</div>
                                {!account.is_active && (
                                    <Badge bg="danger" className="ms-2">Inactive</Badge>
                                )}
                            </div>
                        </div>
                    </div>
                </td>
                <td>
                    <code className="text-primary">{account.code}</code>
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
                                onClick={() => onAddChild(account)}
                                title="Add Child Account"
                            >
                                <IconifyIcon icon="solar:add-folder-bold" />
                            </Button>
                        )}
                        <Button
                            variant="soft-info"
                            onClick={() => onView(account)}
                            title="View Details"
                        >
                            <IconifyIcon icon="solar:eye-broken" />
                        </Button> 
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="soft-primary"
                                onClick={() => onEdit(account)}
                                title="Edit Account"
                            >
                                <IconifyIcon icon="solar:pen-2-broken" />
                            </Button>
                        )}
                        {uiPermissions.canDelete && !hasChildren && (
                            <Button
                                variant="soft-danger"
                                onClick={() => onDelete(account)}
                                title="Delete Account"
                            >
                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                            </Button>
                        )}
                        {uiPermissions.canAuditView && (
                            <Button
                                variant='soft-secondary'
                                onClick={()=>onViewHistory(account)}
                                disabled={false}
                                title="View Edit Hostory"
                            >
                                <IconifyIcon icon="solar:history-broken" />
                            </Button>
                        )}
                    </div>
                </td>
            </tr>

            {/* Render children recursively */}
            {isExpanded && hasChildren && account.children.map((child) => (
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
                    expandAll={expandAll}
                />
            ))}
        </>
    );
};

export default AccountTreeNode;