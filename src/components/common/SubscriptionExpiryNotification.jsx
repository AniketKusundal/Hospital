import { X, AlertTriangle, Clock } from 'lucide-react';

const SubscriptionExpiryNotification = ({
    daysRemaining,
    urgencyLevel,
    onDismiss
}) => {
    // Determine colors and messages based on   urgency
    const isUrgent = urgencyLevel === 'danger';

    const bgColor = isUrgent ? 'bg-red-50' : 'bg-yellow-50';
    const borderColor = isUrgent ? 'border-red-200' : 'border-yellow-200';
    const textColor = isUrgent ? 'text-red-800' : 'text-yellow-800';
    const iconColor = isUrgent ? 'text-red-600' : 'text-yellow-600';
    const buttonHoverBg = isUrgent ? 'hover:bg-red-100' : 'hover:bg-yellow-100';

    const getMessage = () => {
        if (daysRemaining === 0) {
            return 'Your subscription expires today!';
        } else if (daysRemaining === 1) {
            return 'Your subscription expires tomorrow!';
        } else {
            return `Your subscription expires in ${daysRemaining} days.`;
        }
    };

    return (
        <div className={`${bgColor} ${borderColor} border-l-4 p-4 mb-4 rounded-r-lg shadow-sm animate-in slide-in-from-top-2 fade-in duration-300`}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                    <div className="flex-shrink-0 mt-0.5">
                        {isUrgent ? (
                            <AlertTriangle className={`w-5 h-5 ${iconColor}`} />
                        ) : (
                            <Clock className={`w-5 h-5 ${iconColor}`} />
                        )}
                    </div>
                    <div className="flex-1">
                        <h3 className={`font-semibold ${textColor} text-sm mb-1`}>
                            {isUrgent ? '⚠️ Urgent: Subscription Expiring Soon' : '⏰ Subscription Reminder'}
                        </h3>
                        <p className={`${textColor} text-sm`}>
                            {getMessage()} Please contact your administrator to renew your subscription to avoid service interruption.
                        </p>
                        {isUrgent && (
                            <p className={`${textColor} text-xs mt-2 font-medium`}>
                                Action required: Renew now to maintain uninterrupted access.
                            </p>
                        )}
                    </div>
                </div>
                <button
                    onClick={onDismiss}
                    className={`flex-shrink-0 p-1 rounded-lg ${textColor} ${buttonHoverBg} transition-colors`}
                    aria-label="Dismiss notification">
                    <X className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

export default SubscriptionExpiryNotification;