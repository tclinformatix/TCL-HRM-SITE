'use client';

export const renderSqCodeLink = ({ href, children, title }) => {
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

export const renderTextWithMonoCode = (primary, code, prefix = '') => (
  <span className="text-dark fw-medium">
    {primary || '—'}
    {code ? (
      <span className="text-muted small ms-1 font-monospace">
        ({prefix}
        {code})
      </span>
    ) : null}
  </span>
);
