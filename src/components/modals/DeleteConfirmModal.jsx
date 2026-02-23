import { Modal, Button, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton className="border-0 pb-0">
                {error && 
                    <Alert
                        variant="danger"
                        //dismissible
                        //onClose={() => (EMPTY_MESSAGE)}
                        className="d-flex align-items-center gap-2"
                    >
                        <IconifyIcon
                            icon={"solar:danger-circle-broken"}
                            className="fs-18 flex-shrink-0"
                        />
                        {error}
                    </Alert>
                }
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
                <Button
                    variant="secondary"
                    onClick={onHide}
                    disabled={submitting}
                >
                    Cancel
                </Button>
                <Button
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
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                            Delete
                        </>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteConfirmModal;