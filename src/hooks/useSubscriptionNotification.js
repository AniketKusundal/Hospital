import { useState, useEffect } from 'react';

/**
 * Custom hook to manage subscription expiry notifications
 * Shows notifications 7 days before expiry, 3 times daily (9 AM, 2 PM, 9 PM)
 */
export const useSubscriptionNotification = (hospital) => {
    const [shouldShowNotification, setShouldShowNotification] = useState(false);
    const [daysRemaining, setDaysRemaining] = useState(null);
    const [urgencyLevel, setUrgencyLevel] = useState('warning'); // 'warning' or 'danger'

    useEffect(() => {
        if (!hospital?.subscription?.endDate) {
            setShouldShowNotification(false);
            return;
        }

        const checkNotification = () => {
            // Get subscription end date
            const getDate = (dateVal) => {
                if (!dateVal) return null;
                if (typeof dateVal.toDate === 'function') {
                    return dateVal.toDate();
                }
                return new Date(dateVal);
            };

            const endDate = getDate(hospital.subscription.endDate);
            if (!endDate) {
                setShouldShowNotification(false);
                return;
            }

            // Calculate days remaining
            const now = new Date();
            const timeDiff = endDate.getTime() - now.getTime();
            const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

            setDaysRemaining(daysLeft);

            // Only show if within 7 days
            if (daysLeft > 7 || daysLeft < 0) {
                setShouldShowNotification(false);
                return;
            }

            // Set urgency level
            if (daysLeft <= 3) {
                setUrgencyLevel('danger');
            } else {
                setUrgencyLevel('warning');
            }

            // Determine current time slot
            const currentHour = now.getHours();
            let timeSlot;

            if (currentHour >= 9 && currentHour < 14) {
                timeSlot = 'morning'; // 9 AM - 1:59 PM
            } else if (currentHour >= 14 && currentHour < 21) {
                timeSlot = 'afternoon'; // 2 PM - 8:59 PM
            } else {
                timeSlot = 'night'; // 9 PM - 8:59 AM
            }

            // Check if notification was dismissed for this time slot today
            const storageKey = 'subscription_notification_dismissed';
            const dismissedData = localStorage.getItem(storageKey);

            if (dismissedData) {
                try {
                    const parsed = JSON.parse(dismissedData);
                    const today = now.toISOString().split('T')[0];

                    // If dismissed today for this time slot and hospital, don't show
                    if (
                        parsed.hospitalId === hospital.id &&
                        parsed.date === today &&
                        parsed.timeSlot === timeSlot
                    ) {
                        setShouldShowNotification(false);
                        return;
                    }
                } catch (e) {
                    console.error('Error parsing notification data:', e);
                }
            }

            // Show notification
            setShouldShowNotification(true);
        };

        // Check immediately
        checkNotification();

        // Check every minute to handle time slot changes
        const interval = setInterval(checkNotification, 60000);

        return () => clearInterval(interval);
    }, [hospital]);

    const dismissNotification = () => {
        if (!hospital?.id) return;

        const now = new Date();
        const currentHour = now.getHours();
        let timeSlot;

        if (currentHour >= 9 && currentHour < 14) {
            timeSlot = 'morning';
        } else if (currentHour >= 14 && currentHour < 21) {
            timeSlot = 'afternoon';
        } else {
            timeSlot = 'night';
        }

        const dismissData = {
            hospitalId: hospital.id,
            date: now.toISOString().split('T')[0],
            timeSlot: timeSlot
        };

        localStorage.setItem('subscription_notification_dismissed', JSON.stringify(dismissData));
        setShouldShowNotification(false);
    };

    return {
        shouldShowNotification,
        daysRemaining,
        urgencyLevel,
        dismissNotification
    };
};
