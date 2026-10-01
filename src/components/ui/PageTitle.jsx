import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';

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
 */
const PageTitle = ({
  title,
  leading = null,
  titleExtra = null,
  subtitle = null,
  actions = null,
}) => {
  useEffect(() => {
    if (title) {
      const expectedTitle = `NEXORA | ${title}`;
      if (typeof window !== 'undefined') {
        window.__customTitle = expectedTitle;
        document.title = expectedTitle;
      }
      return () => {
        if (typeof window !== 'undefined') {
          window.__customTitle = null;
        }
      };
    }
  }, [title]);

  const isHeader = Boolean(leading || titleExtra || subtitle || actions);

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
            <h4 className="mb-0 fw-semibold">{title}</h4>
          </div>
        )}
      </Col>
    </Row>
  );
};
export default PageTitle;
