'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  IconifyIcon,
  ModuleGuard,
  useCompanySolver,
  useFeaturePermissions,
} from '@/core';
import BackButton from '@/components/ui/BackButton';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import TemplateCardGrid from '@/components/document-templates/TemplateCardGrid';
import BankAdviceTemplateEditor from '@/components/bank-advice/BankAdviceTemplateEditor';
import useOpt from '@/hooks/useOpt';
import { bankAdviceTemplateApi } from '@/utils/bankAdviceApi';
import { BANK_ADVICE_TEMPLATES_CONFIG } from './config/module.config';

/**
 * Bank advice layouts for one company.
 *
 * Gated on `payroll-settings` rather than `bank-advice` so layout configuration
 * stays separated from routine monthly advice generation.
 */
export default function BankAdviceTemplatesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { can, loading: permissionsLoading } = useFeaturePermissions(
    BANK_ADVICE_TEMPLATES_CONFIG,
    ['view', 'create', 'update', 'delete']
  );

  // undefined = list, null = new template, object = editing existing template
  const [editing, setEditing] = useState(undefined);
  const editorSessionRef = useRef(0);

  const openEditor = useCallback((target) => {
    editorSessionRef.current += 1;
    setEditing(target);
  }, []);

  const closeEditor = useCallback(() => {
    editorSessionRef.current += 1;
    setEditing(undefined);
  }, []);

  const {
    companies,
    companyId,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanySolver({
    utilsApi: bankAdviceTemplateApi.getUtils,
    syncUrl: true,
    enabled: Boolean(can.view),
    onCompanySelected: closeEditor,
  });

  const activeCompanyRef = useRef(companyId);
  activeCompanyRef.current = companyId;

  const {
    data: templates = [],
    isLoading: loadingTemplates,
    error: templatesError,
  } = useQuery({
    queryKey: ['bank-advice-templates', 'list', companyId],
    queryFn: async () => {
      const list = await bankAdviceTemplateApi.list(companyId);
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(companyId && can.view),
    staleTime: 30 * 1000,
  });

  const {
    data: catalogue = null,
    error: catalogueError,
  } = useQuery({
    queryKey: ['bank-advice-templates', 'placeholders'],
    queryFn: () => bankAdviceTemplateApi.placeholders(),
    enabled: Boolean(can.view),
    staleTime: 5 * 60 * 1000,
  });

  const companyOptions = useOpt(companies, 'id', 'name');
  const inEditor = editing !== undefined;

  const refresh = useCallback(
    async (targetCompanyId = companyId) => {
      await queryClient.invalidateQueries({
        queryKey: ['bank-advice-templates', 'list', targetCompanyId],
      });
    },
    [queryClient, companyId]
  );

  useEffect(() => {
    document.title = 'NEXORA | Bank Advice Templates';
  }, []);

  const apiError = templatesError || catalogueError;

  return (
    <ModuleGuard
      config={BANK_ADVICE_TEMPLATES_CONFIG}
      can={can}
      loading={permissionsLoading || companyLoading}
      apiError={apiError}
    >
      <div className="page-title-box">
        <div className="d-flex align-items-center gap-2">
          <BackButton
            fallbackUrl="/payroll/bank-advice"
            onClick={() => router.push('/payroll/bank-advice')}
          />
          <h4 className="mb-0 fw-semibold">Bank Advice Templates</h4>
        </div>
      </div>

      {companies.length > 1 && (
        <FilterContainer>
          <Row className="g-2">
            <Col xs={12} sm={6} md={4} lg={3}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={handleCompanyChange}
                valueKey="id"
                labelKey="name"
              />
            </Col>
          </Row>
        </FilterContainer>
      )}

      {!companyId ? (
        <Card>
          <CardBody className="text-center py-5 text-muted">
            Select a company to see the layouts its salary advices are printed from.
          </CardBody>
        </Card>
      ) : inEditor ? (
        <BankAdviceTemplateEditor
          template={editing}
          companyId={companyId}
          catalogue={catalogue}
          canUpdate={editing ? can.update : can.create}
          onCancel={closeEditor}
          onSaved={async () => {
            const savedSession = editorSessionRef.current;
            const savedCompany = companyId;
            await refresh(savedCompany);
            if (
              editorSessionRef.current === savedSession &&
              activeCompanyRef.current === savedCompany
            ) {
              closeEditor();
            }
          }}
        />
      ) : !catalogue ? (
        <Card>
          <CardBody className="text-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm me-2" /> Loading the editor…
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="p-3">
            <TemplateCardGrid
              templates={templates}
              loading={loadingTemplates}
              can={can}
              api={bankAdviceTemplateApi}
              onEdit={openEditor}
              onCreate={() => openEditor(null)}
              onRefresh={refresh}
              heading="Bank Advice Templates"
              subHeading="A generated advice uses the default unless another is chosen."
              emptyTitle="No bank advice templates yet"
              emptyBody="A template decides how the salary advice letter reads — who it is addressed to, the sentence instructing the bank to debit your account, and which columns the employee schedule carries. Until one exists, advices print from the built-in layout."
              emptyIcon="solar:letter-broken"
              deleteTitle="Delete Bank Advice Template"
              deleteMessage="Delete this layout? Advices already printed keep the wording they were printed with, but future ones will fall back to the default."
              createLabel="New Template"
            />
          </CardBody>
        </Card>
      )}

      {!inEditor && companyId && templates.length > 0 && (
        <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
          These letters print on your own letterhead paper, so no letterhead is drawn unless a
          template asks for one.
        </div>
      )}
    </ModuleGuard>
  );
}
