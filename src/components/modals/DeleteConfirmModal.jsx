import React, { useEffect } from 'react';
import { Modal } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/AppButton';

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
    // Capture current Fiber node during render
    const currentFiber = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentOwner?.current;

    useEffect(() => {
        if (error) {
            showToast(error, 'danger');
            
            // Reset parent's error state to allow future identical error notifications
            try {
                let parentFiber = currentFiber?.return;
                while (parentFiber) {
                    let hook = parentFiber.memoizedState;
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
                    parentFiber = parentFiber.return;
                }
            } catch (e) {
                // Fail-silent in case React internals change
            }
        }
    }, [error, currentFiber]);

    return (
        <Modal show={show} onHide={onHide} centered>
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