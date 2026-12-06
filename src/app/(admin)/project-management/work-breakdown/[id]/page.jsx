'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, IconifyIcon } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import { WORK_BREAKDOWN_CONFIG } from '../config/module.config';
import { WORK_BREAKDOWN_DETAIL_CONFIG } from '../config/detail.config';
import WorkBreakdownModal from '../modals/WorkBreakdownModal';

function HierarchyNode({ node, currentId, companyId, level = 0, onNavigate }) {
  if (!node) return null;
  const isCurrent = node.id === Number(currentId);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  return (
    <div className="position-relative">
      <div className="d-flex align-items-stretch my-1">
        {Array.from({ length: level }).map((_, i) => (
          <div
            key={i}
            style={{
              width: '20px',
              alignSelf: 'stretch',
              borderRight: '1px dashed #dee2e6',
              marginRight: '10px',
            }}
          />
        ))}

        <div
          className={`d-flex align-items-center py-2 px-3 flex-grow-1 rounded ${
            isCurrent ? 'bg-soft-primary border-start border-3 border-primary' : ''
          }`}
          style={{ cursor: isCurrent ? 'default' : 'pointer' }}
          onClick={() => {
            if (!isCurrent) onNavigate(node.id, companyId);
          }}
        >
          <IconifyIcon
            icon={
              isCurrent
                ? 'solar:document-bold-duotone'
                : hasChildren
                  ? 'solar:folder-bold-duotone'
                  : 'solar:document-bold-duotone'
            }
            className={`me-2 ${
              isCurrent ? 'text-primary' : hasChildren ? 'text-warning' : 'text-secondary'
            }`}
            style={{ fontSize: '1.25rem' }}
          />
          <div className="d-flex flex-column flex-grow-1">
            <span className={`fs-14 ${isCurrent ? 'fw-bold text-primary' : 'fw-medium text-dark'}`}>
              {node.name}
            </span>
            <small className="text-muted font-monospace fs-11">{node.code}</small>
          </div>
          {isCurrent && (
            <span className="badge bg-primary rounded-pill px-2 py-1 fs-10 text-uppercase fw-semibold ms-2">
              Current
            </span>
          )}
        </div>
      </div>

      {hasChildren &&
        node.children.map((child) => (
          <HierarchyNode
            key={child.id}
            node={child}
            currentId={currentId}
            companyId={companyId}
            level={level + 1}
            onNavigate={onNavigate}
          />
        ))}
    </div>
  );
}

function WorkBreakdownDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...WORK_BREAKDOWN_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/project-management/work-breakdown?${qs}`
        : '/project-management/work-breakdown',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  const handleNavigateNode = useCallback(
    (nodeId, companyId) => {
      const query = companyId ? `?company=${encodeURIComponent(companyId)}` : '';
      router.push(`/project-management/work-breakdown/${nodeId}${query}`);
    },
    [router]
  );

  return (
    <CrudDetailsPage
      config={WORK_BREAKDOWN_CONFIG}
      detailConfig={detailConfig}
      api={workBreakdownApi}
      recordId={id}
      actions={actions}
      EditModal={WorkBreakdownModal}
      afterSections={({ record }) => (
        <Card className="mt-3">
          <CardHeader className="py-2 border-bottom">
            <h6 className="mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-16" />
              Work Breakdown Hierarchy
            </h6>
          </CardHeader>
          <CardBody className="p-3">
            {record?.hierarchy_tree ? (
              <HierarchyNode
                node={record.hierarchy_tree}
                currentId={id}
                companyId={record?.work_type?.company?.id || searchParams.get('company') || ''}
                onNavigate={handleNavigateNode}
              />
            ) : (
              <div className="text-center py-4 text-muted fs-13">No Hierarchy Available</div>
            )}
          </CardBody>
        </Card>
      )}
    />
  );
}

export default function WorkBreakdownDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Work Breakdown Details"
          message="Loading work breakdown details..."
        />
      }
    >
      <WorkBreakdownDetailContent />
    </Suspense>
  );
}
