'use client';

import React, { Suspense, useMemo } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { ModuleGuard, PageTitle, showToast, useFeaturePermissions } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ChequeManagement from './components/ChequeManagement';
import {
  CHEQUE_BOOK_CONFIG,
  CHEQUE_MANAGEMENT_CONFIG,
  DEPOSIT_SLIP_CONFIG,
  PDC_REGISTER_CONFIG,
  PRINT_TEMPLATES_CONFIG,
} from './config/module.config';

const ChequeManagementPage = () => {
  const { loading: regLoading, can: canReg } = useFeaturePermissions(
    CHEQUE_MANAGEMENT_CONFIG,
    CHEQUE_MANAGEMENT_CONFIG.listPermissions
  );
  const { loading: pdcLoading, can: canPdc } = useFeaturePermissions(
    PDC_REGISTER_CONFIG,
    PDC_REGISTER_CONFIG.listPermissions
  );
  const { loading: bookLoading, can: canBook } = useFeaturePermissions(
    CHEQUE_BOOK_CONFIG,
    CHEQUE_BOOK_CONFIG.listPermissions
  );
  const { loading: slipLoading, can: canSlip } = useFeaturePermissions(
    DEPOSIT_SLIP_CONFIG,
    DEPOSIT_SLIP_CONFIG.listPermissions
  );
  const { loading: tempLoading, can: canTemp } = useFeaturePermissions(
    PRINT_TEMPLATES_CONFIG,
    PRINT_TEMPLATES_CONFIG.listPermissions
  );

  const permissionsLoading =
    regLoading || pdcLoading || bookLoading || slipLoading || tempLoading;

  const uiPermissions = useMemo(() => {
    const canPrint = Boolean(canReg.create);
    return {
      register: {
        canView: Boolean(canReg.view),
        canCreate: Boolean(canReg.create),
        canUpdate: Boolean(canReg.update),
        canDelete: Boolean(canReg.delete),
        canPost: Boolean(canReg.post || canReg.update),
        canCancel: Boolean(canReg.cancel || canReg.update),
        canExport: Boolean(canReg.export),
        canPrint,
        canAuditView: Boolean(canReg.auditView),
        canAuditViewModel: Boolean(canReg.auditViewModel),
      },
      pdc: {
        canView: Boolean(canPdc.view),
        canCreate: Boolean(canPdc.create),
        canUpdate: Boolean(canPdc.update),
        canDelete: Boolean(canPdc.delete),
        canPost: Boolean(canPdc.post || canReg.post || canPdc.update),
        canCancel: Boolean(canPdc.cancel || canReg.cancel || canPdc.update),
        canExport: Boolean(canPdc.export),
        canPrint,
        canAuditView: Boolean(canPdc.auditView),
        canAuditViewModel: Boolean(canPdc.auditViewModel),
      },
      books: {
        canView: Boolean(canBook.view),
        canCreate: Boolean(canBook.create),
        canUpdate: Boolean(canBook.update),
        canDelete: Boolean(canBook.delete),
        canExport: Boolean(canBook.export),
        canAuditView: Boolean(canBook.auditView),
        canAuditViewModel: Boolean(canBook.auditViewModel),
      },
      slips: {
        canView: Boolean(canSlip.view),
        canCreate: Boolean(canSlip.create),
        canUpdate: Boolean(canSlip.update),
        canDelete: Boolean(canSlip.delete),
        canExport: Boolean(canSlip.export),
        canAuditView: Boolean(canSlip.auditView),
        canAuditViewModel: Boolean(canSlip.auditViewModel),
      },
      templates: {
        canView: Boolean(canTemp.view),
        canCreate: Boolean(canTemp.create),
        canUpdate: Boolean(canTemp.update),
        canDelete: Boolean(canTemp.delete),
        canExport: Boolean(canTemp.export),
        canAuditView: Boolean(canTemp.auditView),
        canAuditViewModel: Boolean(canTemp.auditViewModel),
      },
    };
  }, [canReg, canPdc, canBook, canSlip, canTemp]);

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={CHEQUE_MANAGEMENT_CONFIG.subName}
        title={CHEQUE_MANAGEMENT_CONFIG.title}
        message="Checking permissions..."
      />
    );
  }

  const hasAnyView = Boolean(
    uiPermissions.register.canView ||
      uiPermissions.pdc.canView ||
      uiPermissions.books.canView ||
      uiPermissions.slips.canView ||
      uiPermissions.templates.canView
  );

  return (
    <ModuleGuard config={CHEQUE_MANAGEMENT_CONFIG} can={{ view: hasAnyView }}>
      <PageTitle
        subName={CHEQUE_MANAGEMENT_CONFIG.subName}
        title={CHEQUE_MANAGEMENT_CONFIG.title}
      />
      <Row>
        <Col xl={12}>
          <Card className="border shadow-sm">
            <CardBody className="p-0">
              <Suspense
                fallback={
                  <LoadingComponent
                    subName={CHEQUE_MANAGEMENT_CONFIG.subName}
                    title={CHEQUE_MANAGEMENT_CONFIG.title}
                    message="Loading…"
                  />
                }
              >
                <ChequeManagement
                  uiPermissions={uiPermissions}
                  showAlert={(msg, type = 'success') => showToast(msg, type)}
                />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ModuleGuard>
  );
};

export default ChequeManagementPage;
