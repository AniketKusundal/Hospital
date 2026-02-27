/**
 * Validate email address
 */
export const isValidEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
};

/**
 * Validate phone number (Indian format)
 */
export const isValidPhone = (phone) => {
    // Accepts: +91XXXXXXXXXX, 91XXXXXXXXXX, XXXXXXXXXX
    const regex = /^(\+91|91)?[6-9]\d{9}$/;
    return regex.test(phone.replace(/[\s-]/g, ''));
};

/**
 * Validate password strength
 */
export const isValidPassword = (password) => {
    // Minimum 8 characters, at least one letter and one number
    return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
};

/**
 * Get password strength message
 */
export const getPasswordStrength = (password) => {
    if (!password) return { strength: 'none', message: '' };

    if (password.length < 8) {
        return { strength: 'weak', message: 'Password must be at least 8 characters' };
    }

    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (hasLetter && hasNumber && hasSpecial) {
        return { strength: 'strong', message: 'Strong password' };
    }

    if (hasLetter && hasNumber) {
        return { strength: 'medium', message: 'Good password' };
    }

    return { strength: 'weak', message: 'Password should contain letters and numbers' };
};

/**
 * Validate required field
 */
export const isRequired = (value) => {
    if (typeof value === 'string') {
        return value.trim().length > 0;
    }
    return value !== null && value !== undefined;
};

/**
 * Validate file size (in MB)
 */
export const isValidFileSize = (file, maxSizeMB = 2) => {
    if (!file) return false;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
};

/**
 * Validate image file type
 */
export const isValidImageType = (file) => {
    if (!file) return false;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    return validTypes.includes(file.type);
};
