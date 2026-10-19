'use client';

import React, { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import GuideButton from '@/guidance/components/GuideButton';

/**
 * Page heading. Sets the document title and renders the `<h4>`.
 *
 * With only `title` it renders exactly what it always has. The optional slots
 * turn the same row into a page header, so a page's own actions sit beside its
 * name instead of in a second toolbar row on the first card:
 *
 * @param {string} title - also used for the browser tab title
 * @param {React.ReactNode} [leading] - before the title, e.g. a BackButton
 * @param {React.ReactNode} [titleExtra] - inline after the title, e.g. status badges
 * @param {React.ReactNode} [subtitle] - one muted line (or a node) under the title
 * @param {React.ReactNode} [actions] - right-aligned; wraps below the title on a phone
 * @param {string} [guideKey] - page guide to offer (src/guidance/registry.js). Defaults to
 *   the menu item whose url is this page's; pass it on sub-views such as detail pages.
 *   The "?" button only appears when that guide exists.
 */
const PageTitle = ({
  title,
  leading = null,
  titleExtra = null,
  subtitle = null,
  actions = null,
  showHeading = false,
  guideKey,
}) => {
  useEffect(() => {
    if (title) {
      const expectedTitle = `NEXORA | ${title}`;
      if (typeof window !== 'undefined') {
        window.__customTitle = expectedTitle;
        document.title = expectedTitle;
        window.dispatchEvent(new CustomEvent('page-title-update', { detail: { title, subtitle } }));
      }
      return () => {
        if (typeof window !== 'undefined') {
          window.__customTitle = null;
          window.dispatchEvent(new CustomEvent('page-title-update', { detail: { title: null, subtitle: null } }));
        }
      };
    }
  }, [title, subtitle]);

  const isHeader = Boolean(leading || titleExtra || subtitle || actions);

  // If there are no custom header slots (leading/actions/subtitle/titleExtra) and showHeading is false,
  // do not render the redundant in-page heading box since the title is now in the sticky topbar.
  if (!isHeader && !showHeading) {
    return null;
  }

  return (
    <Row>
      <Col xs={12}>
        {isHeader ? (
          <div className="page-title-box align-items-start">
            <div className="d-flex align-items-start gap-3 min-w-0" style={{ flex: '1 1 280px' }}>
              {leading && <div className="flex-shrink-0">{leading}</div>}
              <div className="min-w-0 flex-grow-1">
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <h4 className="mb-0 fw-semibold text-break">{title}</h4>
                  <GuideButton guideKey={guideKey} />
                  {titleExtra}
                </div>
                {subtitle && <div className="text-muted fs-13 mt-1">{subtitle}</div>}
              </div>
            </div>
            {actions && (
              <div className="d-flex align-items-center flex-wrap gap-2 flex-shrink-1">{actions}</div>
            )}
          </div>
        ) : (
          <div className="page-title-box">
            <div className="page-title-heading">
              <h4 className="mb-0 fw-semibold">{title}</h4>
              <GuideButton guideKey={guideKey} />
            </div>
          </div>
        )}
      </Col>
    </Row>
  );
};
export default PageTitle;
