const formatTime = (timeString) => {
    if (timeString === '--:--:--' || timeString === undefined || timeString === null) return '--:--';
    if (!timeString) return '--:--';
    try {
        // Check if it's a full ISO datetime string (contains 'T' and possibly timezone)
        if (timeString.includes('T')) {
            // It's a full datetime, parse it directly
            return new Date(timeString).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } else {
            // It's just a time string, use the original logic
            return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        }
    } catch {
        return timeString;
    }
};

export default formatTime;