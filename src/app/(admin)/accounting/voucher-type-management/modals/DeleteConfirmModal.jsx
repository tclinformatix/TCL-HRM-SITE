import React, { useEffect, useRef } from 'react';
import { Modal } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';

const DeleteConfirmModal = ({
    show,
    onHide,
    onConfirm,
    title = "Confirm Deletion",
    message = "Are you sure you want to delete this item?",
    itemName = "",
    submitting = false,
    error = "" // Add this prop
}) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (error) {
            showToast(error, 'danger');
            
            const timer = setTimeout(() => {
                try {
                    if (!containerRef.current) return;
                    const domNode = containerRef.current;
                    const reactKey = Object.keys(domNode).find(
                        (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
                    );
                    if (!reactKey) return;
                    
                    let fiber = domNode[reactKey];
                    while (fiber) {
                        let hook = fiber.memoizedState;
                        let found = false;
                        while (hook && typeof hook === 'object') {
                            if (hook.memoizedState === error && hook.queue && typeof hook.queue.dispatch === 'function') {
                                hook.queue.dispatch('');
                                found = true;
                                break;
                            }
                            hook = hook.next;
                        }
                        if (found) break;
                        fiber = fiber.return;
                    }
                } catch (e) {
                    // Fail silent
                }
            }, 50);

            return () => clearTimeout(timer);
        }
    }, [error]);

    return (
        <Modal show={show} onHide={onHide} centered>
            <div ref={containerRef} style={{ display: 'none' }} />
            <Modal.Header closeButton className="border-0 pb-0">
                <Modal.Title className="text-danger">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    {title}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="pt-2">
                <p className="mb-2">{message}</p>
                {itemName && (
                    <div className="bg-light p-3 rounded">
                        <strong>{itemName}</strong>
                    </div>
                )}
                <p className="text-muted mt-3 mb-0">
                    <small>This action cannot be undone.</small>
                </p>
            </Modal.Body>
            <Modal.Footer className="border-0">
                <AppButton
                    variant="outline-secondary"
                    onClick={onHide}
                    disabled={submitting}
                >
                    Cancel
                </AppButton>
                <AppButton
                    variant="danger"
                    onClick={onConfirm}
                    disabled={submitting}
                >
                    {submitting ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            Deleting...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="" />
                            Delete
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteConfirmModal;