'use client';

export const renderDetailCodeLink = ({ href, children, title }) => {
  if (!href) {
    return (
      <span className="text-dark fw-semibold font-monospace">
        {children || '—'}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  );
};

export const renderCreatedByWithCode = (name, code) => (
  <span className="text-dark fw-medium">
    {name || '—'}
    {code ? (
      <small className="text-muted ms-1 font-monospace">({code})</small>
    ) : null}
  </span>
);

export const renderRaisedRemarks = (val) => (
  <p
    className="text-dark fw-medium bg-light p-3 rounded mb-0 border text-break"
    style={{ whiteSpace: 'pre-wrap' }}
  >
    {val || <span className="text-muted fst-italic">No remarks provided.</span>}
  </p>
);
