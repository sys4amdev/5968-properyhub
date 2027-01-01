export const EMAIL_LIMITS = {
  daily: 100,
  monthly: 3000,
  dailyNotifications: 70,
  monthlyNotifications: 2070, // Leaves 30 a day for 31 days for all other email.
} as const;
