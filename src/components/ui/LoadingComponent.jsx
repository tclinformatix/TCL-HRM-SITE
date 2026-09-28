'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';
import { PageSkeleton } from '@/components/ui/skeleton/PageSkeleton';
import { DetailsSkeleton } from '@/components/ui/skeleton/DetailsSkeleton';

/**
 * LoadingComponent
 * Content-aware skeleton loading wrapper.
 * Automatically renders a realistic layout skeleton based on page type,
 * with optional fallback to spinner if explicitly requested.
 *
 * @param {object} props
 * @param {string} [props.title]
 * @param {string} [props.pageTitle]
 * @param {string} [props.subName]
 * @param {string} [props.pageSubName]
 * @param {string} [props.message="Loading..."]
 * @param {'auto'|'page'|'details'|'spinner'} [props.variant='auto']
 * @param {boolean} [props.showSpinner=false]
 */
const LoadingComponent = ({
  title,
  pageTitle,
  subName,
  pageSubName,
  message = 'Loading...',
  variant = 'auto',
  showSpinner = false,
}) => {
  const pathname = usePathname() || '';
  const resolvedTitle = title || pageTitle || '';
  const resolvedSubName = subName || pageSubName || '';

  // Explicit spinner mode
  if (variant === 'spinner' || showSpinner) {
    return (
      <Row>
        <Col xl={12}>
          <Card className="skeleton-card-container">
            <CardBody className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 text-muted mb-0">{message}</p>
            </CardBody>
          </Card>
        </Col>
      </Row>
    );
  }

  // Explicit or auto-detected details page skeleton
  const isDetailPage =
    variant === 'details' ||
    (variant === 'auto' &&
      (resolvedTitle.toLowerCase().includes('detail') ||
        resolvedTitle.toLowerCase().includes('view') ||
        /\/(details|\[id\]|\[pk\]|[0-9a-f-]{10,})/i.test(pathname)));

  if (isDetailPage) {
    return <DetailsSkeleton title={resolvedTitle} />;
  }

  // Default: Full page / listing skeleton
  return (
    <PageSkeleton
      title={resolvedTitle}
      subName={resolvedSubName}
      showFilters={true}
      tableRows={6}
    />
  );
};

export default LoadingComponent;
