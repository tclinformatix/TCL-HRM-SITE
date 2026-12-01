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
  const isMobileOnly = !isHeader && !showHeading;

  return (
    <>
      <Row className={isMobileOnly ? 'd-md-none' : ''}>
        <Col xs={12}>
          {isHeader ? (
            <div className="page-title-box details-header-box">
              <div className={`details-header-inner ${leading ? '' : 'details-header-no-back'}`.trim()}>
                <div className="details-header-left">
                  {leading && <div className="details-header-back">{leading}</div>}
                  <div className="details-header-main">
                    <div className="details-header-title-row">
                      <h4 className="details-header-title mb-0 fw-semibold">{title}</h4>
                      <div className="details-header-meta">
                        <GuideButton guideKey={guideKey} />
                        {titleExtra}
                      </div>
                    </div>
                    {subtitle && (
                      <div className="details-header-subtitle text-muted fs-13 mt-1">{subtitle}</div>
                    )}
                  </div>
                </div>
                {actions && <div className="details-header-actions">{actions}</div>}
              </div>
            </div>
          ) : (
            <div className="page-title-box py-2">
              <div className="page-title-heading d-flex align-items-center gap-2 min-w-0 flex-wrap">
                <h5 className="mb-0 fw-semibold fs-16 text-break">{title}</h5>
                <GuideButton guideKey={guideKey} />
              </div>
            </div>
          )}
        </Col>
      </Row>

      {/* When title is in the topbar on desktop, maintain a clean 18px gap from the topbar */}
      {isMobileOnly && (
        <div className="d-none d-md-block" style={{ height: '18px' }} aria-hidden="true" />
      )}
    </>
  );
};
export default PageTitle;
