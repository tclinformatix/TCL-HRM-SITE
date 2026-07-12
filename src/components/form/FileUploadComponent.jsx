// FileUploadComponent.jsx
'use client';

import { useState } from 'react';
import Button from '@/components/ui/AppButton';
import Image from 'next/image';
import { Card, Row, Col, Alert, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const FileUploadComponent = ({ onFilesChange, maxFiles = 5, allowedTypes = ['image/*', 'application/pdf', '.doc', '.docx'] }) => {
    const [files, setFiles] = useState([]);
    const [uploadProgress, setUploadProgress] = useState({});
    const [error, setError] = useState('');

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const handleFileSelect = (event) => {
        const selectedFiles = Array.from(event.target.files);
        setError('');

        // Validate file count
        if (files.length + selectedFiles.length > maxFiles) {
            setError(`Maximum ${maxFiles} files allowed. You can only add ${maxFiles - files.length} more file(s).`);
            return;
        }

        // Validate file size (5MB per file)
        const maxSize = 5 * 1024 * 1024; // 5MB
        const invalidFiles = selectedFiles.filter(file => file.size > maxSize);
        if (invalidFiles.length > 0) {
            setError(`Some files exceed 5MB limit: ${invalidFiles.map(f => f.name).join(', ')}`);
            return;
        }

        // Add files with metadata
        const newFiles = selectedFiles.map((file, index) => ({
            id: Date.now() + index,
            file: file,
            name: file.name,
            size: file.size,
            type: file.type,
            preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
        }));

        const updatedFiles = [...files, ...newFiles];
        setFiles(updatedFiles);
        onFilesChange(updatedFiles.map(f => f.file));

        // Simulate upload progress for visual feedback
        newFiles.forEach(newFile => {
            simulateUploadProgress(newFile.id);
        });
    };

    const simulateUploadProgress = (fileId) => {
        let progress = 0;
        const interval = setInterval(() => {
            progress += 10;
            setUploadProgress(prev => ({
 ...prev,
[fileId]: progress 
}));
            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    setUploadProgress(prev => {
                        const newProgress = { ...prev };
                        delete newProgress[fileId];
                        return newProgress;
                    });
                }, 500);
            }
        }, 100);
    };

    const removeFile = (fileId) => {
        const updatedFiles = files.filter(f => f.id !== fileId);
        setFiles(updatedFiles);
        onFilesChange(updatedFiles.map(f => f.file));

        // Revoke object URL if it's an image
        const fileToRemove = files.find(f => f.id === fileId);
        if (fileToRemove?.preview) {
            URL.revokeObjectURL(fileToRemove.preview);
        }
    };

    const getFileIcon = (type) => {
        if (type.startsWith('image/')) return 'solar:gallery-bold';
        if (type === 'application/pdf') return 'solar:file-text-bold';
        if (type.includes('word')) return 'solar:document-bold';
        return 'solar:file-bold';
    };

    return (
        <div className="file-upload-component">
            {error && (
                <Alert variant="danger" dismissible onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            {/* Upload Area */}
            <div
                className="border-2 border-dashed rounded p-4 text-center mb-3 position-relative"
                style={{
                    borderColor: '#dee2e6',
                    backgroundColor: '#f8f9fa',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#0d6efd';
                    e.currentTarget.style.backgroundColor = '#e7f1ff';
                }}
                onDragLeave={(e) => {
                    e.currentTarget.style.borderColor = '#dee2e6';
                    e.currentTarget.style.backgroundColor = '#f8f9fa';
                }}
                onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#dee2e6';
                    e.currentTarget.style.backgroundColor = '#f8f9fa';
                    const droppedFiles = Array.from(e.dataTransfer.files);
                    handleFileSelect({ target: { files: droppedFiles } });
                }}
            >
                <input
                    type="file"
                    multiple
                    accept={allowedTypes.join(',')}
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                    id="file-upload-input"
                    disabled={files.length >= maxFiles}
                />
                <label htmlFor="file-upload-input" style={{
 cursor: 'pointer',
margin: 0 
}}>
                    <IconifyIcon icon="solar:cloud-upload-bold-duotone" className="fs-48 text-primary mb-2" />
                    <p className="mb-2 fw-semibold">
                        Click to upload or drag and drop
                    </p>
                    <p className="text-muted small mb-0">
                        PDF, DOC, DOCX, or Images (Max 5MB per file)
                    </p>
                    <p className="text-muted small">
                        {files.length}/{maxFiles} files uploaded
                    </p>
                </label>
            </div>

            {/* Uploaded Files List */}
            {files.length > 0 && (
                <div className="uploaded-files">
                    <h6 className="mb-3">Uploaded Documents ({files.length})</h6>
                    <Row className="g-3">
                        {files.map((file) => (
                            <Col md={6} key={file.id}>
                                <Card className="shadow-sm">
                                    <Card.Body className="p-3">
                                        <div className="d-flex align-items-start">
                                            {/* File Icon/Preview */}
                                            <div className="me-3">
                                                {file.preview ? (
                                                    <div style={{
 position: 'relative',
width: '50px',
height: '50px' 
}}>
                                                        <Image
                                                            src={file.preview}
                                                            alt={file.name}
                                                            fill
                                                            style={{
                                                                objectFit: 'cover',
                                                                borderRadius: '8px'
                                                            }}
                                                            unoptimized
                                                        />
                                                    </div>
                                                ) : (
                                                    <div
                                                        className="bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center"
                                                        style={{
 width: '50px',
height: '50px' 
}}
                                                    >
                                                        <IconifyIcon
                                                            icon={getFileIcon(file.type)}
                                                            className="text-primary fs-24"
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            {/* File Info */}
                                            <div className="flex-grow-1 overflow-hidden">
                                                <p className="mb-1 fw-semibold text-truncate" title={file.name}>
                                                    {file.name}
                                                </p>
                                                <p className="text-muted small mb-0">
                                                    {formatFileSize(file.size)}
                                                </p>

                                                {/* Upload Progress */}
                                                {uploadProgress[file.id] && uploadProgress[file.id] < 100 && (
                                                    <ProgressBar
                                                        now={uploadProgress[file.id]}
                                                        variant="success"
                                                        className="mt-2"
                                                        style={{ height: '4px' }}
                                                    />
                                                )}

                                                {/* Success Check */}
                                                {!uploadProgress[file.id] && (
                                                    <div className="text-success small mt-1">
                                                        <IconifyIcon icon="solar:check-circle-bold" className="" />
                                                        Uploaded
                                                    </div>
                                                )}
                                            </div>

                                            {/* Remove Button */}
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="text-danger p-0 ms-2"
                                                onClick={() => removeFile(file.id)}
                                                title="Remove file"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-bold" className="fs-20" />
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            )}
        </div>
    );
};

export default FileUploadComponent;