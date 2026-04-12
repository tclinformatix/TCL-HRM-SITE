import { useEffect } from 'react';
import { Modal, Button, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ActionConfirmModal = ({
    show,
    onHide,
    onConfirm,
    icon = "solar:question-broken",
    actionName = "Submit",
    actionTimeName = "",
    variant = "success",
    message = "Are you sure you want to submit this item?",
    itemName = "",
    submitting = false,
    error = "",
    children = null,
}) => {
    
    useEffect(()=>{
        if(error) window.scrollTo({ top: 0, behavior: 'smooth' });
    },[error])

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
                {children && (
                    <div className="mt-2">
                        {children}
                    </div>
                )}
                <p className="text-muted mt-3 mb-0">
                    <small>This action cannot be undone.</small>
                </p>
            </Modal.Body>
            <Modal.Footer className="border-0">
                <Button
                    variant="outline-secondary"    // ← was just "secondary", now always neutral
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
                            {actionTimeName? actionTimeName : actionName+"ing"}
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon={icon} className="me-1" />
                            {actionName}
                        </>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ActionConfirmModal;