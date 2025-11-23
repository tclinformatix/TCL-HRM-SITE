

const formatTimeHours = (decimalHours) => {
    if (!decimalHours || decimalHours === 0) return '0 hours';

    const hours = Math.floor(decimalHours);
    const minutes = Math.round((decimalHours - hours) * 60);

    if (hours === 0) {
        return `${minutes} minutes`;
    } else if (minutes === 0) {
        return `${hours} hour${hours > 1 ? 's' : ''}`;
    } else {
        return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
    }
};

export default formatTimeHours;