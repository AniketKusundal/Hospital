import { addYears, addMonths, addDays, differenceInDays, isPast, parseISO, format } from 'date-fns';

/**
 * Calculate subscription end date based on plan duration
 */
export const calculateEndDate = (startDate, months = 12) => {
    return addMonths(new Date(startDate), months);
};

/**
 * Add time to a date
 */
export const extendDate = (date, { years = 0, months = 0, days = 0 }) => {
    let newDate = new Date(date);
    if (years) newDate = addYears(newDate, years);
    if (months) newDate = addMonths(newDate, months);
    if (days) newDate = addDays(newDate, days);
    return newDate;
};

/**
 * Check if subscription is expired
 */
export const isSubscriptionExpired = (endDate) => {
    if (!endDate) return true;
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
    return isPast(end);
};

/**
 * Check if subscription expires within specified days
 */
export const expiresWithinDays = (endDate, days = 30) => {
    if (!endDate) return false;
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
    const daysUntilExpiry = differenceInDays(end, new Date());
    return daysUntilExpiry > 0 && daysUntilExpiry <= days;
};

/**
 * Get days remaining until expiry
 */
export const getDaysRemaining = (endDate) => {
    if (!endDate) return 0;
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
    const days = differenceInDays(end, new Date());
    return days > 0 ? days : 0;
};

/**
 * Format date for display
 */
export const formatDate = (date, formatStr = 'MMM dd, yyyy') => {
    if (!date) return '';
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, formatStr);
};

/**
 * Format date for input fields (YYYY-MM-DD)
 */
export const formatDateForInput = (date) => {
    if (!date) return '';
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'yyyy-MM-dd');
};

/**
 * Get subscription status
 */
export const getSubscriptionStatus = (endDate) => {
    if (!endDate) return 'EXPIRED';
    if (isSubscriptionExpired(endDate)) return 'EXPIRED';
    if (expiresWithinDays(endDate, 30)) return 'EXPIRING_SOON';
    return 'ACTIVE';
};
