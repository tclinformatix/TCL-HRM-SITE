import { Modal, Button, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ActionConfirmModal = ({
    show,
    onHide,
    onConfirm,
    actionName = "Submit",
    variant = "success",
    message = "Are you sure you want to submit this item?",
    itemName = "",
    submitting = false,
    error = "",
    comment = "",
    setComment = null
}) => {
    return (
        <Modal show={show} onHide={onHide} centered>
            {error && 
                    <Alert
                        variant="danger"
                        //dismissible
                        //onClose={() => (EMPTY_MESSAGE)}
                        className="d-flex align-items-center gap-2 mt-2 mx-2"
                    >
                        <IconifyIcon
                            icon={"solar:danger-circle-broken"}
                            className="flex-shrink-0"
                        />
                        {error}
                    </Alert>
                }
            <Modal.Header closeButton className="border-0 pb-0">   
                <Modal.Title className={`text-${variant}`}>
                    <IconifyIcon icon={`solar:${variant}-triangle-broken`} className="me-2" />
                    Confirm {actionName}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="pt-2">
                <p className="mb-2">{message}</p>
                {itemName && (
                    <div className="bg-light p-3 rounded">
                        <strong>{itemName}</strong>
                    </div>
                )}
                {comment && setComment && (
                    <Form.Control
                        type="text"
                        placeholder="Write Comment"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                    />
                )}
                <p className="text-muted mt-3 mb-0">
                    <small>This action cannot be undone.</small>
                </p>
            </Modal.Body>
            <Modal.Footer className="border-0">
                <Button
                    variant= "secondary"
                    onClick={onHide}
                    disabled={submitting}
                >
                    Cancel
                </Button>
                <Button
                    variant={variant}
                    onClick={onConfirm}
                    disabled={submitting}
                >
                    {submitting ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            {actionName}ing...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                            {actionName}
                        </>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ActionConfirmModal;