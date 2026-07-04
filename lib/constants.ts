export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] as const
export type BloodGroup = (typeof BLOOD_GROUPS)[number]

export const URGENCY_LEVELS = ["normal", "urgent", "emergency"] as const
export type Urgency = (typeof URGENCY_LEVELS)[number]

export const REQUEST_STATUSES = ["open", "fulfilled", "cancelled"] as const
export type RequestStatus = (typeof REQUEST_STATUSES)[number]
