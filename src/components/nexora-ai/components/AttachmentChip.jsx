'use client';

/**
 * A file in the conversation, and a way back into it.
 *
 * Clicking the chip opens the file: a PDF, an image or a text file is shown
 * here, over the page; anything the browser cannot show (Word, Excel) is
 * downloaded instead. Either way the user gets their file back without
 * needing the original.
 *
 * The bytes are fetched with the user's token and shown from a Blob in this
 * page -- the service never serves an upload for a browser to render. Text is
 * rendered as text, and only the types in `attachmentViewKind` are previewed,
 * so nothing a person uploaded is ever interpreted as markup.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { fetchAttachmentBlob } from '@/utils/nexoraAiApi';
import { attachmentViewKind } from '@/utils/nexoraAiHelpers';

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const save = (url, name) => {
  const link = document.createElement('a');
  link.href = url;
  link.download = name || 'file';
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const Viewer = ({ file, view, onClose }) => {
  useEffect(() => {
    // Captured, and stopped: Escape closes the preview and only the preview.
    // Left to bubble it also reached the panel's own handler and closed the
    // whole chat out from under the file.
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return createPortal(
    <div className="nexora-ai-viewer" role="dialog" aria-modal="true" aria-label={file.original_name}>
      <button
        type="button"
        className="nexora-ai-viewer-scrim"
        aria-label="Close preview"
        onClick={onClose}
      />
      <div className="nexora-ai-viewer-frame">
        <div className="nexora-ai-viewer-head">
          <span className="nexora-ai-viewer-name">{file.original_name}</span>
          <button
            type="button"
            className="nexora-ai-icon-button"
            aria-label="Close preview"
            title="Close"
            onClick={onClose}
          >
            <IconifyIcon icon="ri:close-line" className="fs-18" />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => save(view.url, file.original_name)}
          >
            <IconifyIcon icon="ri:download-2-line" className="me-1" />
            Download
          </button>
        </div>
        <div className="nexora-ai-viewer-body">
          {view.kind === 'pdf' && (
            <iframe src={view.url} title={file.original_name} />
          )}
          {view.kind === 'image' && (
            // A Blob URL: next/image has nothing to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={view.url} alt={file.original_name} />
          )}
          {view.kind === 'text' && <pre>{view.text}</pre>}
        </div>
      </div>
    </div>,
    document.body,
  );
};

const AttachmentChip = ({ file, className = '', icon = 'ri:attachment-2', children }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState(null);

  // The Blob is held only while the preview is open.
  useEffect(() => () => {
    if (view?.url) URL.revokeObjectURL(view.url);
  }, [view]);

  const kind = attachmentViewKind(file);

  const open = async () => {
    if (busy || !file.id) return;
    setBusy(true);
    setError('');
    try {
      const blob = await fetchAttachmentBlob(file);
      const url = URL.createObjectURL(blob);
      if (!kind) {
        save(url, file.original_name);
        // After the click has been handled, not during it.
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return;
      }
      setView({ kind, url, text: kind === 'text' ? await blob.text() : '' });
    } catch (failure) {
      setError(failure.message || 'This file could not be opened.');
    } finally {
      setBusy(false);
    }
  };

  const label = kind ? `View ${file.original_name}` : `Download ${file.original_name}`;

  return (
    <>
      <span className={`nexora-ai-file-chip ${className}`}>
        <button
          type="button"
          className="nexora-ai-file-open"
          onClick={open}
          disabled={busy || !file.id}
          title={error || label}
          aria-label={label}
        >
          <IconifyIcon
            icon={busy ? 'ri:loader-4-line' : icon}
            className={`fs-14 ${busy ? 'nexora-ai-spin' : ''}`}
          />
          <span className="nexora-ai-file-name">{file.original_name}</span>
          <span className="nexora-ai-file-size">{formatSize(file.size_bytes)}</span>
          {!!error && (
            <IconifyIcon icon="ri:error-warning-line" className="fs-14 text-danger" />
          )}
        </button>
        {children}
      </span>
      {view && <Viewer file={file} view={view} onClose={() => setView(null)} />}
    </>
  );
};

export default AttachmentChip;
