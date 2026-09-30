'use client';

import React, { useState } from 'react';
import AppButton from '@/components/ui/AppButton';
import { getDownloadFilename, saveBlob } from '@/utils/downloadBlob';
import { showToast } from '@/utils/toast';

/**
 * Reusable Document Download Button.
 * Fetches the file at `fileUrl`, converts it to a blob, and triggers an automatic browser download
 * rather than opening in a new tab. Includes fallback direct download and loading state.
 *
 * @param {string} fileUrl - Remote URL of the file to download
 * @param {string} [fileName] - Optional fallback file name
 * @param {string} [label='Download Document'] - Button label text
 * @param {string} [icon='solar:file-download-broken'] - Icon name
 * @param {string} [variant='soft-primary'] - AppButton variant
 * @param {string} [size='sm'] - AppButton size ('sm', 'md', 'lg')
 * @param {string} [className=''] - Additional CSS classes
 * @param {boolean} [disabled=false] - Disabled state
 */
const DocumentDownloadButton = ({
    fileUrl,
    fileName = '',
    label = 'Download Document',
    icon = 'solar:file-download-broken',
    variant = 'soft-primary',
    size = 'sm',
    className = '',
    disabled = false,
    ...props
}) => {
    const [downloading, setDownloading] = useState(false);

    if (!fileUrl) {
        return null;
    }

    const handleDownload = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();
        if (downloading) return;

        setDownloading(true);

        const extractedName = fileUrl.split('/').pop()?.split('?')[0] || 'document';
        const fallback = fileName || extractedName;

        try {
            const response = await fetch(fileUrl);
            if (!response.ok) {
                if (response.status === 404) {
                    showToast('The requested file was not found on the server (404).', 'warning');
                    return;
                }
                throw new Error(`Failed to fetch file (${response.status})`);
            }

            const blob = await response.blob();
            const targetFilename = getDownloadFilename(response, fallback) || fallback;
            saveBlob(blob, targetFilename);
            showToast('Document downloaded successfully.', 'success');
        } catch (err) {
            console.warn('[DocumentDownloadButton] Direct blob download failed, attempting anchor trigger:', err);
            try {
                const link = document.createElement('a');
                link.href = fileUrl;
                link.setAttribute('download', fallback);
                link.setAttribute('target', '_self');
                document.body.appendChild(link);
                link.click();
                link.remove();
            } catch (fallbackErr) {
                showToast('Failed to download document. File may be unavailable.', 'danger');
            }
        } finally {
            setDownloading(false);
        }
    };

    return (
        <AppButton
            variant={variant}
            size={size}
            icon={icon}
            loading={downloading}
            disabled={disabled || downloading}
            onClick={handleDownload}
            className={className}
            {...props}
        >
            {label}
        </AppButton>
    );
};

export default DocumentDownloadButton;
