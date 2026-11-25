'use client';

import React, { useState, useEffect } from 'react';
import AppModal from '@/components/ui/AppModal';
import PunchWindowFields, { punchWindowFromRecord } from '../components/PunchWindowFields';

// Sets one location's punch window. Starts from the location's override, or from the
// company's values when it has none yet.
const LocationPunchWindowModal = ({
    show,
    onHide,
    onSubmit,
    location = null,
    companySettings = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState(punchWindowFromRecord(null));

    useEffect(() => {
        if (show && location) {
            setFormData(punchWindowFromRecord(location.override || companySettings));
        }
    }, [show, location, companySettings]);

    const handleInputChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        onSubmit(formData);
    };

    return (
        <AppModal
            guideId="attendance-settings.location"
            show={show}
            onHide={onHide}
            title={`Punch Window — ${location?.location_name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={location?.override ? 'Update Override' : 'Save Override'}
            submitting={submitting}
        >
            <p className="text-muted fs-13 mb-2">
                These values replace the company&apos;s punch window for everyone working at this location.
            </p>
            <PunchWindowFields
                value={formData}
                onChange={handleInputChange}
                idPrefix="location"
                guidePrefix="attendance-settings.location"
            />
        </AppModal>
    );
};

export default LocationPunchWindowModal;
