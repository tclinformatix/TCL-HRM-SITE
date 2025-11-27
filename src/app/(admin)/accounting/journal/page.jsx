'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import { Button, Card, CardBody, CardHeader, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const JournalPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('journal', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    

    return (
        <PageAccessGuard featureName="journal" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal" />

            </>
        </PageAccessGuard>
    );
};

export default JournalPage;