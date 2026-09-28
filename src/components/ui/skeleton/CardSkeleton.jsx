'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import Skeleton from './Skeleton';

/**
 * KpiSkeleton Component
 * Placeholder for KPI metric tiles
 */
export const KpiSkeleton = ({ count = 4, xl = 3, lg = 6, sm = 12 }) => {
  return (
    <Row className="g-3 mb-3">
      {Array.from({ length: count }).map((_, i) => (
        <Col key={i} xl={xl} lg={lg} sm={sm}>
          <Card className="skeleton-card-container h-100 mb-0">
            <CardBody className="p-3">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <Skeleton variant="text-sm" width="55%" height={12} />
                <Skeleton variant="circular" width={32} height={32} />
              </div>
              <Skeleton variant="heading" width="40%" height={24} className="mb-2" />
              <div className="d-flex align-items-center gap-2">
                <Skeleton variant="pill" width={50} height={16} />
                <Skeleton variant="text-sm" width="40%" height={10} />
              </div>
            </CardBody>
          </Card>
        </Col>
      ))}
    </Row>
  );
};

/**
 * FilterBarSkeleton Component
 * Placeholder for top filter search bar and dropdowns
 */
export const FilterBarSkeleton = () => {
  return (
    <Card className="skeleton-card-container mb-3">
      <CardBody className="p-3">
        <Row className="g-2 align-items-center">
          <Col md={4} sm={6}>
            <Skeleton variant="input" width="100%" height={36} />
          </Col>
          <Col md={3} sm={6}>
            <Skeleton variant="input" width="100%" height={36} />
          </Col>
          <Col md={3} sm={6}>
            <Skeleton variant="input" width="100%" height={36} />
          </Col>
          <Col md={2} sm={6} className="d-flex gap-2 justify-content-end">
            <Skeleton variant="button" width="100%" height={36} />
          </Col>
        </Row>
      </CardBody>
    </Card>
  );
};

/**
 * Generic Card Skeleton
 */
export const CardSkeleton = ({
  height = 200,
  showHeader = true,
  titleWidth = 140,
  className = '',
}) => {
  return (
    <Card className={`skeleton-card-container mb-3 ${className}`}>
      {showHeader && (
        <CardHeader className="py-2 d-flex align-items-center justify-content-between">
          <Skeleton variant="heading" width={titleWidth} height={18} />
          <Skeleton variant="circular" width={24} height={24} />
        </CardHeader>
      )}
      <CardBody className="p-3" style={{ minHeight: height }}>
        <Skeleton variant="text" width="100%" count={4} />
      </CardBody>
    </Card>
  );
};

export default CardSkeleton;
