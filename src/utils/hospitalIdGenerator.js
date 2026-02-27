/**
 * Generate a unique hospital ID
 * Format: HOSP_YYYYMMDD_XXX
 * Example: HOSP_20260116_001
 */
export const generateHospitalId = (existingIds = []) => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dateStr = `${year}${month}${day}`;

    // Find existing IDs with today's date
    const todayIds = existingIds.filter(id => id.includes(dateStr));

    // Extract sequence numbers
    const sequences = todayIds.map(id => {
        const parts = id.split('_');
        return parseInt(parts[2] || '0', 10);
    });

    // Get next sequence number
    const nextSequence = sequences.length > 0 ? Math.max(...sequences) + 1 : 1;
    const sequenceStr = String(nextSequence).padStart(3, '0');

    return `HOSP_${dateStr}_${sequenceStr}`;
};

/**
 * Validate hospital ID format
 */
export const isValidHospitalId = (hospitalId) => {
    const regex = /^HOSP_\d{8}_\d{3}$/;
    return regex.test(hospitalId);
};
