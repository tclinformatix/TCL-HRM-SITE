import { useState, useCallback } from 'react';

export const useModal = (init = false) => {
    const [open, setOpen] = useState(init);
    const show = useCallback(() => setOpen(true),  []);
    const hide = useCallback(() => setOpen(false), []);
    return { open, show, hide };
};

export const useModalView = useModal;
export default useModal;