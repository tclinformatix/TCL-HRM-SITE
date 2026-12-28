import { useCallback, useState } from 'react';
import { showToast } from '@/core';

/** Runs one download at a time and reports how it went. */
export const useDownload = () => {
  const [downloading, setDownloading] = useState(false);

  const download = useCallback(async (task) => {
    setDownloading(true);
    try {
      const result = await task();
      if (result?.queued) showToast(result.detail, 'info');
      else showToast(result?.opened ? 'PDF opened in a new tab.' : 'Download ready.', 'success');
    } catch (error) {
      showToast(error?.message || 'The download failed.', 'danger');
    } finally {
      setDownloading(false);
    }
  }, []);

  return { downloading, download };
};

export default useDownload;
