import React from 'react';
import { Card, CardHeader, CardTitle, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

const SettingsCard = ({ title, icon, variant, items, guideId }) => {
    const variantClasses = {
        primary: { bg: 'bg-primary-subtle', text: 'text-primary' },
        success: { bg: 'bg-success-subtle', text: 'text-success' },
        warning: { bg: 'bg-warning-subtle', text: 'text-warning' },
        danger: { bg: 'bg-danger-subtle', text: 'text-danger' },
    }[variant] || { bg: 'bg-primary-subtle', text: 'text-primary' };

    return (
        <Card className="card-settings mb-4 h-100" {...guideAnchor(guideId)}>
            <CardHeader className="card-header-custom d-flex align-items-center py-3">
                <div className={`avatar avatar-sm ${variantClasses.bg} ${variantClasses.text} rounded-circle me-2 d-flex align-items-center justify-content-center`} style={{ width: '32px', height: '32px' }}>
                    <IconifyIcon icon={icon} className="fs-18" />
                </div>
                <CardTitle className="mb-0 fs-14 fw-bold text-dark">{title}</CardTitle>
            </CardHeader>
            <CardBody className="p-0">
                <div className="d-flex flex-column h-100">
                    {items.map((item, index) => {
                        if (item.show === false) return null;
                        return (
                            <div key={index} className="setting-row">
                                <div className="d-flex align-items-center gap-2">
                                    <IconifyIcon icon={item.icon} className={`${variantClasses.text} fs-16 opacity-75`} />
                                    <span className="text-muted fs-13 fw-medium">{item.label}</span>
                                </div>
                                <span className="fw-semibold text-dark fs-13">
                                    {item.value}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </CardBody>
        </Card>
    );
};

export default SettingsCard;
