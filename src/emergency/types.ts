export type EmergencyRelationship =
  | 'Husband / Partner'
  | 'Mother / Father'
  | 'Family Member'
  | 'Friend'
  | 'Assigned ASHA Worker'
  | 'Healthcare Professional'
  | 'Other';

export type EmergencyContactCategory =
  | 'Family'
  | 'ASHA Worker'
  | 'Healthcare'
  | 'Friend'
  | 'Other';

export type EmergencyCategory =
  | 'heavy_bleeding'
  | 'severe_abdominal_pain'
  | 'headache_vision'
  | 'breathing_difficulty'
  | 'seizures_unconscious'
  | 'labor_water_broke'
  | 'general_emergency';

export type NotificationChannel =
  | 'whatsapp'
  | 'sms'
  | 'native_share'
  | 'copy_link'
  | 'sms_provider';

export type EmergencyNotificationStatus =
  | 'prepared'
  | 'shared'
  | 'sent'
  | 'delivery_confirmed'
  | 'failed';

export interface EmergencyContact {
  id: string;
  userId: string;
  contactName: string;
  relationship: EmergencyRelationship;
  mobileNumber: string;
  email: string | null;
  contactCategory: EmergencyContactCategory;
  isPrimary: boolean;
  isTrusted: boolean;
  notifyOnSos: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyContactInput {
  contactName: string;
  relationship: EmergencyRelationship;
  mobileNumber: string;
  email?: string | null;
  contactCategory: EmergencyContactCategory;
  isPrimary: boolean;
  isTrusted: boolean;
  notifyOnSos: boolean;
}

export interface EmergencySession {
  id: string;
  userId: string;
  status: 'active' | 'ended';
  emergencyCategory: EmergencyCategory | string | null;
  activatedAt: string;
  endedAt: string | null;
  locationSharingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  synced?: boolean;
}

export interface EmergencyLocation {
  id: string;
  emergencySessionId: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
  createdAt: string;
}

export interface EmergencyNotification {
  id: string;
  emergencySessionId: string;
  userId: string;
  contactId: string | null;
  recipientName: string | null;
  recipientMobile: string | null;
  deliveryChannel: NotificationChannel;
  notificationStatus: EmergencyNotificationStatus;
  messagePreview: string | null;
  sentAt: string | null;
  deliveryConfirmedAt: string | null;
  createdAt: string;
}

export type GpsCaptureStatus =
  | 'idle'
  | 'requesting'
  | 'captured'
  | 'permission_denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported';

export interface GpsCaptureState {
  status: GpsCaptureStatus;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  capturedAt: string | null;
  errorMessage: string | null;
  isLiveTracking: boolean;
  lastUpdatedAt: string | null;
  isIframeBlocked: boolean;
  manualAddress: string;
  manualLatitude: number | null;
  manualLongitude: number | null;
}
