import type { AppLanguage } from '@/shared/types/unified';
import type {
  EmergencyCategory,
  EmergencyContactCategory,
  EmergencyNotificationStatus,
  EmergencyRelationship,
} from './types';

export interface EmergencyCopy {
  sosButtonText: string;
  sosSubtitle: string;
  sosActiveBadge: string;
  openEmergencyHub: string;
  confirmTitle: string;
  confirmSubtitle: string;
  optionalCategoryLabel: string;
  activateSosBtn: string;
  callHelplineBtn: string;
  callAmbulanceBtn: string;
  cancelBtn: string;
  diallerNotice: string;
  emergencyNumbersTitle: string;
  helpline112Title: string;
  helpline112Desc: string;
  ambulance108Title: string;
  ambulance108Desc: string;
  gpsTitle: string;
  gpsRequesting: string;
  gpsCaptured: string;
  gpsPermissionDenied: string;
  gpsUnavailable: string;
  gpsTimeout: string;
  gpsUnsupported: string;
  gpsLowAccuracyTitle: string;
  gpsLowAccuracyBody: string;
  gpsExactDisclaimer: string;
  gpsCoordinatesLabel: string;
  gpsAccuracyLabel: string;
  gpsLastUpdatedLabel: string;
  gpsSessionIdLabel: string;
  refreshLocationBtn: string;
  openInNewTabBtn: string;
  iframeBlockedHint: string;
  manualLocationTitle: string;
  manualLocationSubtitle: string;
  manualAddressLabel: string;
  manualAddressPlaceholder: string;
  manualCoordsToggle: string;
  manualLatPlaceholder: string;
  manualLonPlaceholder: string;
  manualLocationActiveBadge: string;
  copyLinkBtn: string;
  copiedSuccess: string;
  shareLocationBtn: string;
  openMapsLink: string;
  liveLocationTitle: string;
  liveLocationToggleLabel: string;
  liveLocationActiveBadge: string;
  liveLocationOffBadge: string;
  stopSharingBtn: string;
  shareUpdatedLocationBtn: string;
  liveLocationBrowserNotice: string;
  contactsSectionTitle: string;
  contactsSectionSubtitle: string;
  addContactBtn: string;
  editContactBtn: string;
  removeContactBtn: string;
  importAshaBtn: string;
  importDoctorBtn: string;
  noContactsTitle: string;
  noContactsBody: string;
  contactNameLabel: string;
  relationshipLabel: string;
  mobileNumberLabel: string;
  mobileHint: string;
  emailLabel: string;
  categoryLabel: string;
  primaryContactLabel: string;
  trustedContactLabel: string;
  notifyOnSosLabel: string;
  saveContactBtn: string;
  cancelEditBtn: string;
  primaryBadge: string;
  trustedBadge: string;
  sosRecipientBadge: string;
  invalidPhoneError: string;
  invalidEmailError: string;
  nameRequiredError: string;
  shareSectionTitle: string;
  shareConfirmPrompt: string;
  includeMyNameLabel: string;
  selectRecipientsLabel: string;
  noRecipientsSelectedWarning: string;
  shareViaWhatsapp: string;
  shareViaSms: string;
  shareViaNative: string;
  copyAlertMessage: string;
  browserShareDisclaimer: string;
  smsProviderStatusNote: string;
  notificationLogTitle: string;
  endSessionBtn: string;
  endSessionConfirm: string;
  sessionEndedBanner: string;
  warningSignsTitle: string;
  warningSignsInstruction: string;
  warningSigns: string[];
  relationships: Record<EmergencyRelationship, string>;
  contactCategories: Record<EmergencyContactCategory, string>;
  emergencyCategories: Record<EmergencyCategory, string>;
  notificationStatuses: Record<EmergencyNotificationStatus, string>;
}

export const EMERGENCY_COPY: Record<AppLanguage, EmergencyCopy> = {
  en: {
    sosButtonText: 'EMERGENCY SOS',
    sosSubtitle: 'Instant helpline, GPS location & trusted contact alert',
    sosActiveBadge: 'SOS ACTIVE',
    openEmergencyHub: 'Open Emergency Dashboard',
    confirmTitle: 'Do you need emergency medical assistance?',
    confirmSubtitle:
      'You can call emergency services right away without waiting for GPS or filling out any forms.',
    optionalCategoryLabel: 'Optional emergency type (you can skip this)',
    activateSosBtn: 'Activate Emergency SOS',
    callHelplineBtn: 'Call Emergency Helpline (112)',
    callAmbulanceBtn: 'Call Ambulance (108)',
    cancelBtn: 'Cancel',
    diallerNotice:
      'Tapping a call button opens your phone dialler so you can confirm the call. Opening a link does not automatically dispatch an ambulance.',
    emergencyNumbersTitle: 'Emergency Phone Numbers — India',
    helpline112Title: '112 — Unified Emergency Helpline',
    helpline112Desc: 'Emergency Response Support System (Police, Fire, Medical)',
    ambulance108Title: '108 — Ambulance Service',
    ambulance108Desc: 'Emergency medical ambulance, subject to local availability',
    gpsTitle: 'GPS Location Capture',
    gpsRequesting: 'Requesting your device GPS location...',
    gpsCaptured: 'GPS location captured',
    gpsPermissionDenied:
      'Location permission was denied. You can still call 112, 108, or your contacts immediately, or allow location permission in browser settings and tap Refresh Location.',
    gpsUnavailable:
      'Your GPS location is currently unavailable. Emergency calling still works immediately.',
    gpsTimeout:
      'Location check timed out. Try moving near a window or tapping Refresh Location. Emergency calling works without GPS.',
    gpsUnsupported:
      'This browser does not support GPS geolocation. Use emergency call buttons directly.',
    gpsLowAccuracyTitle: 'Low GPS accuracy detected',
    gpsLowAccuracyBody:
      'Your device reported an approximate area radius rather than an exact pinpoint (common indoors or on mobile data). Share a nearby landmark if possible.',
    gpsExactDisclaimer:
      'Coordinates are only as precise as your device reported accuracy radius.',
    gpsCoordinatesLabel: 'Coordinates',
    gpsAccuracyLabel: 'Reported accuracy',
    gpsLastUpdatedLabel: 'Last location update',
    gpsSessionIdLabel: 'Emergency Session ID',
    refreshLocationBtn: 'Refresh Location',
    openInNewTabBtn: 'Open in New Browser Tab for GPS',
    iframeBlockedHint:
      'Embedded preview frames often block browser GPS access. Open MaatruCare in a new browser tab to allow device GPS, or enter your nearest address/landmark below so your contacts still receive your location.',
    manualLocationTitle: 'Manual Location / Nearest Landmark',
    manualLocationSubtitle:
      'Use this anytime GPS is blocked, unavailable, or inaccurate indoors. Clearly marked as user-entered.',
    manualAddressLabel: 'Area, House / Floor, or Nearest Landmark',
    manualAddressPlaceholder: 'e.g. House 19, Banyan Lane, near Kalyanpur PHC',
    manualCoordsToggle: 'Add optional Latitude / Longitude',
    manualLatPlaceholder: 'Latitude (e.g. 12.9716)',
    manualLonPlaceholder: 'Longitude (e.g. 77.5946)',
    manualLocationActiveBadge: 'Manual location included in alert',
    copyLinkBtn: 'Copy Location Link',
    copiedSuccess: 'Copied',
    shareLocationBtn: 'Share Location',
    openMapsLink: 'Open in Google Maps',
    liveLocationTitle: 'Share Live Location',
    liveLocationToggleLabel: 'Enable live GPS updates while this emergency session is active',
    liveLocationActiveBadge: 'Live Tracking Active',
    liveLocationOffBadge: 'Live Tracking Off',
    stopSharingBtn: 'Stop Sharing',
    shareUpdatedLocationBtn: 'Share Updated Location',
    liveLocationBrowserNotice:
      'Browser limitation: Live updates work only while this app remains open in the foreground and stop if you close the browser or tap Stop Sharing. Recipients receive updates only when you tap Share Updated Location.',
    contactsSectionTitle: 'My Emergency Contacts',
    contactsSectionSubtitle:
      'Private trusted contacts stored only on your account. Select who you want to notify during an emergency.',
    addContactBtn: 'Add Emergency Contact',
    editContactBtn: 'Edit',
    removeContactBtn: 'Remove',
    importAshaBtn: 'Add My Linked ASHA',
    importDoctorBtn: 'Add My Linked Doctor',
    noContactsTitle: 'No emergency contacts saved yet',
    noContactsBody:
      'Add your partner, parent, ASHA worker, or doctor so you can quickly share your GPS location during an emergency.',
    contactNameLabel: 'Contact Name',
    relationshipLabel: 'Relationship',
    mobileNumberLabel: 'Mobile Number',
    mobileHint: '10-15 digit phone number or international (+...), e.g. 112233445566',
    emailLabel: 'Email Address (Optional)',
    categoryLabel: 'Contact Category',
    primaryContactLabel: 'Set as Primary Emergency Contact',
    trustedContactLabel: 'Mark as Trusted Contact',
    notifyOnSosLabel: 'Select for SOS notifications',
    saveContactBtn: 'Save Contact',
    cancelEditBtn: 'Cancel',
    primaryBadge: 'Primary',
    trustedBadge: 'Trusted',
    sosRecipientBadge: 'SOS Alert',
    invalidPhoneError:
      'Please enter a valid 10-15 digit phone number or international number starting with +.',
    invalidEmailError: 'Please enter a valid email address or leave it blank.',
    nameRequiredError: 'Please enter the contact name.',
    shareSectionTitle: 'Share Emergency Location',
    shareConfirmPrompt:
      'Confirm the recipients and choose how you would like to share your alert message:',
    includeMyNameLabel: 'Include my name in the emergency alert message',
    selectRecipientsLabel: 'Selected recipients to notify',
    noRecipientsSelectedWarning:
      'Select at least one contact above, or use Copy Link / Native Share to send to anyone.',
    shareViaWhatsapp: 'Share via WhatsApp',
    shareViaSms: 'Share via SMS',
    shareViaNative: 'Device Native Share',
    copyAlertMessage: 'Copy Full Alert',
    browserShareDisclaimer:
      'Important: Opening WhatsApp, SMS, or your device share sheet prepares the message for you to send. It does not guarantee delivery unless you send it in that app.',
    smsProviderStatusNote:
      'Automatic background SMS gateway is not configured; please confirm sending inside WhatsApp or your SMS app.',
    notificationLogTitle: 'Notification Activity',
    endSessionBtn: 'End Emergency Session',
    endSessionConfirm: 'Are you sure you want to end this emergency session and stop any location sharing?',
    sessionEndedBanner: 'Emergency session ended and live location sharing stopped.',
    warningSignsTitle: 'Pregnancy & Postpartum Warning Signs',
    warningSignsInstruction:
      'Seek immediate professional medical help (call 112 / 108 or go to the nearest hospital) if you experience any of these warning signs:',
    warningSigns: [
      'Heavy vaginal bleeding (soaking a pad or passing clots)',
      'Severe abdominal or pelvic pain that does not ease',
      'Severe headache, blurred vision, or seeing flashing lights',
      'Difficulty breathing, chest pain, or rapid heartbeat',
      'Seizures, fainting, or loss of consciousness',
      'High fever, sudden face/hand swelling, or noticeably reduced baby movements',
    ],
    relationships: {
      'Husband / Partner': 'Husband / Partner',
      'Mother / Father': 'Mother / Father',
      'Family Member': 'Family Member',
      Friend: 'Friend',
      'Assigned ASHA Worker': 'Assigned ASHA Worker',
      'Healthcare Professional': 'Healthcare Professional',
      Other: 'Other',
    },
    contactCategories: {
      Family: 'Family',
      'ASHA Worker': 'ASHA Worker',
      Healthcare: 'Healthcare',
      Friend: 'Friend',
      Other: 'Other',
    },
    emergencyCategories: {
      heavy_bleeding: 'Heavy bleeding',
      severe_abdominal_pain: 'Severe abdominal pain',
      headache_vision: 'Severe headache / vision changes',
      breathing_difficulty: 'Breathing difficulty',
      seizures_unconscious: 'Seizures / fainting',
      labor_water_broke: 'Labor / water broke',
      general_emergency: 'General medical emergency',
    },
    notificationStatuses: {
      prepared: 'Prepared',
      shared: 'Shared (App Opened)',
      sent: 'Sent to Provider',
      delivery_confirmed: 'Delivery Confirmed',
      failed: 'Not Sent / Unconfigured',
    },
  },
  kn: {
    sosButtonText: 'ತುರ್ತು SOS',
    sosSubtitle: 'ತ್ವರಿತ ಸಹಾಯವಾಣಿ, GPS ಸ್ಥಳ ಮತ್ತು ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕ ಎಚ್ಚರಿಕೆ',
    sosActiveBadge: 'SOS ಸಕ್ರಿಯವಾಗಿದೆ',
    openEmergencyHub: 'ತುರ್ತು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',
    confirmTitle: 'ನಿಮಗೆ ತುರ್ತು ವೈದ್ಯಕೀಯ ಸಹಾಯ ಬೇಕೇ?',
    confirmSubtitle:
      'GPS ಗಾಗಿ ಕಾಯದೆ ಅಥವಾ ಯಾವುದೇ ಫಾರ್ಮ್ ತುಂಬದೆ ನೀವು ತಕ್ಷಣ ತುರ್ತು ಸೇವೆಗಳಿಗೆ ಕರೆ ಮಾಡಬಹುದು.',
    optionalCategoryLabel: 'ಐಚ್ಛಿಕ ತುರ್ತು ವಿಧ (ನೀವು ಇದನ್ನು ಬಿಡಬಹುದು)',
    activateSosBtn: 'ತುರ್ತು SOS ಸಕ್ರಿಯಗೊಳಿಸಿ',
    callHelplineBtn: 'ತುರ್ತು ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ (112)',
    callAmbulanceBtn: 'ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಿ (108)',
    cancelBtn: 'ರದ್ದುಮಾಡಿ',
    diallerNotice:
      'ಕರೆ ಬಟನ್ ಒತ್ತುವುದರಿಂದ ನಿಮ್ಮ ಫೋನ್ ಡಯಲರ್ ತೆರೆಯುತ್ತದೆ; ಕರೆಯನ್ನು ನೀವು ದೃಢೀಕರಿಸಬೇಕು. ಲಿಂಕ್ ತೆರೆಯುವುದರಿಂದ ಆಂಬ್ಯುಲೆನ್ಸ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಳುಹಿಸಲ್ಪಡುವುದಿಲ್ಲ.',
    emergencyNumbersTitle: 'ತುರ್ತು ದೂರವಾಣಿ ಸಂಖ್ಯೆಗಳು — ಭಾರತ',
    helpline112Title: '112 — ಏಕೀಕೃತ ತುರ್ತು ಸಹಾಯವಾಣಿ',
    helpline112Desc: 'ತುರ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಬೆಂಬಲ ವ್ಯವಸ್ಥೆ (ಪೊಲೀಸ್, ಅಗ್ನಿಶಾಮಕ, ವೈದ್ಯಕೀಯ)',
    ambulance108Title: '108 — ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆ',
    ambulance108Desc: 'ಸ್ಥಳೀಯ ಲಭ್ಯತೆಗೆ ಒಳಪಟ್ಟ ತುರ್ತು ವೈದ್ಯಕೀಯ ಆಂಬ್ಯುಲೆನ್ಸ್',
    gpsTitle: 'GPS ಸ್ಥಳ ಸೆರೆಹಿಡಿಯುವಿಕೆ',
    gpsRequesting: 'ನಿಮ್ಮ ಸಾಧನದ GPS ಸ್ಥಳವನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...',
    gpsCaptured: 'GPS ಸ್ಥಳವನ್ನು ಪಡೆಯಲಾಗಿದೆ',
    gpsPermissionDenied:
      'ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಈಗಲೂ 112, 108 ಅಥವಾ ನಿಮ್ಮ ಸಂಪರ್ಕಗಳಿಗೆ ತಕ್ಷಣ ಕರೆ ಮಾಡಬಹುದು, ಅಥವಾ ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಸ್ಥಳ ನವೀಕರಿಸಿ ಒತ್ತಿರಿ.',
    gpsUnavailable:
      'ನಿಮ್ಮ GPS ಸ್ಥಳ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ. ತುರ್ತು ಕರೆಗಳು ತಕ್ಷಣವೇ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತವೆ.',
    gpsTimeout:
      'ಸ್ಥಳ ಪಡೆಯಲು ಸಮಯ ಮೀರಿದೆ. ಕಿಟಕಿಯ ಹತ್ತಿರ ಹೋಗಿ ಅಥವಾ ಸ್ಥಳ ನವೀಕರಿಸಿ ಒತ್ತಿರಿ. GPS ಇಲ್ಲದೆಯೂ ತುರ್ತು ಕರೆ ಮಾಡಬಹುದು.',
    gpsUnsupported:
      'ಈ ಬ್ರೌಸರ್ GPS ಸ್ಥಳವನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. ನೇರವಾಗಿ ತುರ್ತು ಕರೆ ಬಟನ್‌ಗಳನ್ನು ಬಳಸಿ.',
    gpsLowAccuracyTitle: 'ಕಡಿಮೆ GPS ನಿಖರತೆ ಕಂಡುಬಂದಿದೆ',
    gpsLowAccuracyBody:
      'ನಿಮ್ಮ ಸಾಧನವು ನಿಖರವಾದ ಬಿಂದುವಿನ ಬದಲು ಅಂದಾಜು ವ್ಯಾಪ್ತಿಯನ್ನು ತೋರಿಸಿದೆ (ಒಳಾಂಗಣದಲ್ಲಿ ಸಾಮಾನ್ಯ). ಸಾಧ್ಯವಾದರೆ ಹತ್ತಿರದ ಗುರುತಿನ ಸ್ಥಳವನ್ನು ತಿಳಿಸಿ.',
    gpsExactDisclaimer:
      'ನಿರ್ದೇಶಾಂಕಗಳು ನಿಮ್ಮ ಸಾಧನದ ವರದಿಯಾದ ನಿಖರತೆ ವ್ಯಾಪ್ತಿಗೆ ಮಾತ್ರ ಸೀಮಿತವಾಗಿರುತ್ತವೆ.',
    gpsCoordinatesLabel: 'ನಿರ್ದೇಶಾಂಕಗಳು',
    gpsAccuracyLabel: 'ವರದಿಯಾದ ನಿಖರತೆ',
    gpsLastUpdatedLabel: 'ಕೊನೆಯ ಸ್ಥಳ ನವೀಕರಣ',
    gpsSessionIdLabel: 'ತುರ್ತು ಸೆಷನ್ ID',
    refreshLocationBtn: 'ಸ್ಥಳ ನವೀಕರಿಸಿ',
    openInNewTabBtn: 'GPS ಗಾಗಿ ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    iframeBlockedHint:
      'ಎಂಬೆಡೆಡ್ ಪೂರ್ವವೀಕ್ಷಣೆ ಫ್ರೇಮ್‌ಗಳು GPS ಪ್ರವೇಶವನ್ನು ನಿರ್ಬಂಧಿಸಬಹುದು. ಸಾಧನದ GPS ಅನುಮತಿಸಲು ಹೊಸ ಬ್ರೌಸರ್ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ, ಅಥವಾ ಕೆಳಗೆ ನಿಮ್ಮ ಹತ್ತಿರದ ವಿಳಾಸ/ಲ್ಯಾಂಡ್‌ಮಾರ್ಕ್ ನಮೂದಿಸಿ.',
    manualLocationTitle: 'ಹಸ್ತಚಾಲಿತ ಸ್ಥಳ / ಹತ್ತಿರದ ಗುರುತಿನ ಸ್ಥಳ',
    manualLocationSubtitle:
      'GPS ನಿರ್ಬಂಧಿಸಲ್ಪಟ್ಟಾಗ ಅಥವಾ ಒಳಾಂಗಣದಲ್ಲಿ ನಿಖರವಿಲ್ಲದಿದ್ದಾಗ ಇದನ್ನು ಬಳಸಿ. ಬಳಕೆದಾರರು ನಮೂದಿಸಿದ ಮಾಹಿತಿಯಾಗಿ ಸ್ಪಷ್ಟವಾಗಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
    manualAddressLabel: 'ಪ್ರದೇಶ, ಮನೆ / ಮಹಡಿ ಅಥವಾ ಹತ್ತಿರದ ಲ್ಯಾಂಡ್‌ಮಾರ್ಕ್',
    manualAddressPlaceholder: 'ಉದಾ. ಮನೆ 19, ಆಲದ ಮರದ ಬೀದಿ, ಕಲ್ಯಾಣಪುರ PHC ಹತ್ತಿರ',
    manualCoordsToggle: 'ಐಚ್ಛಿಕ ಅಕ್ಷಾಂಶ / ರೇಖಾಂಶ ಸೇರಿಸಿ',
    manualLatPlaceholder: 'ಅಕ್ಷಾಂಶ (ಉದಾ. 12.9716)',
    manualLonPlaceholder: 'ರೇಖಾಂಶ (ಉದಾ. 77.5946)',
    manualLocationActiveBadge: 'ಹಸ್ತಚಾಲಿತ ಸ್ಥಳವನ್ನು ಎಚ್ಚರಿಕೆಯಲ್ಲಿ ಸೇರಿಸಲಾಗಿದೆ',
    copyLinkBtn: 'ಸ್ಥಳದ ಲಿಂಕ್ ನಕಲಿಸಿ',
    copiedSuccess: 'ನಕಲಿಸಲಾಗಿದೆ',
    shareLocationBtn: 'ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ',
    openMapsLink: 'Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    liveLocationTitle: 'ಲೈವ್ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ',
    liveLocationToggleLabel: 'ಈ ತುರ್ತು ಸೆಷನ್ ಸಕ್ರಿಯವಾಗಿರುವಾಗ ಲೈವ್ GPS ನವೀಕರಣಗಳನ್ನು ಆನ್ ಮಾಡಿ',
    liveLocationActiveBadge: 'ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್ ಸಕ್ರಿಯ',
    liveLocationOffBadge: 'ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್ ಆಫ್',
    stopSharingBtn: 'ಹಂಚಿಕೆ ನಿಲ್ಲಿಸಿ',
    shareUpdatedLocationBtn: 'ನವೀಕರಿಸಿದ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ',
    liveLocationBrowserNotice:
      'ಬ್ರೌಸರ್ ಮಿತಿ: ಈ ಆ್ಯಪ್ ತೆರೆದಿರುವಾಗ ಮಾತ್ರ ಲೈವ್ ನವೀಕರಣಗಳು ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತವೆ ಮತ್ತು ಬ್ರೌಸರ್ ಮುಚ್ಚಿದಾಗ ಅಥವಾ ಹಂಚಿಕೆ ನಿಲ್ಲಿಸಿ ಒತ್ತಿದಾಗ ನಿಲ್ಲುತ್ತವೆ. ನೀವು ನವೀಕರಿಸಿದ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ ಒತ್ತಿದಾಗ ಮಾತ್ರ ಸ್ವೀಕರಿಸುವವರಿಗೆ ಹೊಸ ಸ್ಥಳ ಸಿಗುತ್ತದೆ.',
    contactsSectionTitle: 'ನನ್ನ ತುರ್ತು ಸಂಪರ್ಕಗಳು',
    contactsSectionSubtitle:
      'ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ಮಾತ್ರ ಸುರಕ್ಷಿತವಾಗಿ ಸಂಗ್ರಹಿಸಲಾದ ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕಗಳು. ತುರ್ತು ಸಮಯದಲ್ಲಿ ಯಾರಿಗೆ ತಿಳಿಸಬೇಕು ಎಂಬುದನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    addContactBtn: 'ತುರ್ತು ಸಂಪರ್ಕ ಸೇರಿಸಿ',
    editContactBtn: 'ತಿದ್ದುಪಡಿ',
    removeContactBtn: 'ತೆಗೆದುಹಾಕಿ',
    importAshaBtn: 'ನನ್ನ ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯನ್ನು ಸೇರಿಸಿ',
    importDoctorBtn: 'ನನ್ನ ವೈದ್ಯರನ್ನು ಸೇರಿಸಿ',
    noContactsTitle: 'ಇನ್ನೂ ಯಾವುದೇ ತುರ್ತು ಸಂಪರ್ಕಗಳನ್ನು ಉಳಿಸಿಲ್ಲ',
    noContactsBody:
      'ತುರ್ತು ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ GPS ಸ್ಥಳವನ್ನು ತ್ವರಿತವಾಗಿ ಹಂಚಿಕೊಳ್ಳಲು ನಿಮ್ಮ ಪತಿ/ಪಾಲುದಾರರು, ಪೋಷಕರು, ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ಅಥವಾ ವೈದ್ಯರನ್ನು ಸೇರಿಸಿ.',
    contactNameLabel: 'ಸಂಪರ್ಕದ ಹೆಸರು',
    relationshipLabel: 'ಸಂಬಂಧ',
    mobileNumberLabel: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
    mobileHint: '10-15 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ ಅಥವಾ ಅಂತಾರಾಷ್ಟ್ರೀಯ (+...), ಉದಾ. 112233445566',
    emailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ (ಐಚ್ಛಿಕ)',
    categoryLabel: 'ಸಂಪರ್ಕ ವರ್ಗ',
    primaryContactLabel: 'ಪ್ರಾಥಮಿಕ ತುರ್ತು ಸಂಪರ್ಕವಾಗಿ ಹೊಂದಿಸಿ',
    trustedContactLabel: 'ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕವಾಗಿ ಗುರುತಿಸಿ',
    notifyOnSosLabel: 'SOS ಸೂಚನೆಗಳಿಗೆ ಆಯ್ಕೆಮಾಡಿ',
    saveContactBtn: 'ಸಂಪರ್ಕ ಉಳಿಸಿ',
    cancelEditBtn: 'ರದ್ದುಮಾಡಿ',
    primaryBadge: 'ಪ್ರಾಥಮಿಕ',
    trustedBadge: 'ನಂಬಿಕಸ್ತ',
    sosRecipientBadge: 'SOS ಎಚ್ಚರಿಕೆ',
    invalidPhoneError:
      'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-15 ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ ಅಥವಾ + ನಿಂದ ಪ್ರಾರಂಭವಾಗುವ ಅಂತಾರಾಷ್ಟ್ರೀಯ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.',
    invalidEmailError: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ಖಾಲಿ ಬಿಡಿ.',
    nameRequiredError: 'ದಯವಿಟ್ಟು ಸಂಪರ್ಕದ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
    shareSectionTitle: 'ತುರ್ತು ಸ್ಥಳವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ',
    shareConfirmPrompt:
      'ಸ್ವೀಕರಿಸುವವರನ್ನು ದೃಢೀಕರಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಎಚ್ಚರಿಕೆ ಸಂದೇಶವನ್ನು ಹೇಗೆ ಹಂಚಿಕೊಳ್ಳಬೇಕೆಂದು ಆಯ್ಕೆಮಾಡಿ:',
    includeMyNameLabel: 'ತುರ್ತು ಎಚ್ಚರಿಕೆ ಸಂದೇಶದಲ್ಲಿ ನನ್ನ ಹೆಸರನ್ನು ಸೇರಿಸಿ',
    selectRecipientsLabel: 'ಸೂಚನೆ ಕಳುಹಿಸಲು ಆಯ್ಕೆಮಾಡಿದ ಸಂಪರ್ಕಗಳು',
    noRecipientsSelectedWarning:
      'ಮೇಲೆ ಕನಿಷ್ಠ ಒಂದು ಸಂಪರ್ಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ, ಅಥವಾ ಲಿಂಕ್ ನಕಲಿಸಿ / ಸ್ಥಳೀಯ ಹಂಚಿಕೆಯನ್ನು ಬಳಸಿ.',
    shareViaWhatsapp: 'WhatsApp ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ',
    shareViaSms: 'SMS ಮೂಲಕ ಹಂಚಿಕೊಳ್ಳಿ',
    shareViaNative: 'ಸಾಧನದ ಹಂಚಿಕೆ',
    copyAlertMessage: 'ಪೂರ್ಣ ಎಚ್ಚರಿಕೆ ನಕಲಿಸಿ',
    browserShareDisclaimer:
      'ಮುಖ್ಯ ಸೂಚನೆ: WhatsApp, SMS ಅಥವಾ ಸಾಧನ ಹಂಚಿಕೆ ತೆರೆಯುವುದರಿಂದ ಕಳುಹಿಸಲು ಸಂದೇಶ ಸಿದ್ಧವಾಗುತ್ತದೆ. ಆ ಆ್ಯಪ್‌ನಲ್ಲಿ ನೀವು ಕಳುಹಿಸುವವರೆಗೆ ತಲುಪುವಿಕೆ ಖಚಿತವಾಗುವುದಿಲ್ಲ.',
    smsProviderStatusNote:
      'ಸ್ವಯಂಚಾಲಿತ ಹಿನ್ನೆಲೆ SMS ಗೇಟ್‌ವೇ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ; ದಯವಿಟ್ಟು WhatsApp ಅಥವಾ SMS ಆ್ಯಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸುವುದನ್ನು ದೃಢೀಕರಿಸಿ.',
    notificationLogTitle: 'ಸೂಚನೆ ಚಟುವಟಿಕೆ',
    endSessionBtn: 'ತುರ್ತು ಸೆಷನ್ ಅಂತ್ಯಗೊಳಿಸಿ',
    endSessionConfirm: 'ಈ ತುರ್ತು ಸೆಷನ್ ಅನ್ನು ಅಂತ್ಯಗೊಳಿಸಿ ಸ್ಥಳ ಹಂಚಿಕೆಯನ್ನು ನಿಲ್ಲಿಸಲು ಖಚಿತವಾಗಿದ್ದೀರಾ?',
    sessionEndedBanner: 'ತುರ್ತು ಸೆಷನ್ ಅಂತ್ಯಗೊಂಡಿದೆ ಮತ್ತು ಲೈವ್ ಸ್ಥಳ ಹಂಚಿಕೆ ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
    warningSignsTitle: 'ಗರ್ಭಾವಸ್ಥೆ ಮತ್ತು ಪ್ರಸವಾನಂತರದ ಅಪಾಯದ ಲಕ್ಷಣಗಳು',
    warningSignsInstruction:
      'ಈ ಕೆಳಗಿನ ಯಾವುದೇ ಗಂಭೀರ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ವೃತ್ತಿಪರ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ (112 / 108 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ):',
    warningSigns: [
      'ತೀವ್ರ ಯೋನಿ ರಕ್ತಸ್ರಾವ',
      'ಕಡಿಮೆಯಾಗದ ತೀವ್ರ ಹೊಟ್ಟೆ ಅಥವಾ ಸೊಂಟದ ನೋವು',
      'ತೀವ್ರ ತಲೆನೋವು, ಮಸುಕಾದ ದೃಷ್ಟಿ ಅಥವಾ ಮಿಂಚುವ ದೀಪಗಳು ಕಾಣುವುದು',
      'ಉಸಿರಾಡಲು ಕಷ್ಟ, ಎದೆ ನೋವು ಅಥವಾ ವೇಗವಾದ ಹೃದಯ ಬಡಿತ',
      'ಸೆಳೆತ (ಫಿಟ್ಸ್) ಅಥವಾ ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು',
      'ಅಧಿಕ ಜ್ವರ, ಮುಖ/ಕೈಗಳಲ್ಲಿ ಹಠಾತ್ ಊತ ಅಥವಾ ಮಗುವಿನ ಚಲನೆ ಕಡಿಮೆಯಾಗುವುದು',
    ],
    relationships: {
      'Husband / Partner': 'ಪತಿ / ಪಾಲುದಾರರು',
      'Mother / Father': 'ತಾಯಿ / ತಂದೆ',
      'Family Member': 'ಕುಟುಂಬ ಸದಸ್ಯರು',
      Friend: 'ಸ್ನೇಹಿತರು',
      'Assigned ASHA Worker': 'ನಿಯೋಜಿತ ಆಶಾ ಕಾರ್ಯಕರ್ತೆ',
      'Healthcare Professional': 'ಆರೋಗ್ಯ ವೃತ್ತಿಪರರು',
      Other: 'ಇತರೆ',
    },
    contactCategories: {
      Family: 'ಕುಟುಂಬ',
      'ASHA Worker': 'ಆಶಾ ಕಾರ್ಯಕರ್ತೆ',
      Healthcare: 'ಆರೋಗ್ಯ ಸೇವೆ',
      Friend: 'ಸ್ನೇಹಿತರು',
      Other: 'ಇತರೆ',
    },
    emergencyCategories: {
      heavy_bleeding: 'ತೀವ್ರ ರಕ್ತಸ್ರಾವ',
      severe_abdominal_pain: 'ತೀವ್ರ ಹೊಟ್ಟೆ ನೋವು',
      headache_vision: 'ತೀವ್ರ ತಲೆನೋವು / ದೃಷ್ಟಿ ಬದಲಾವಣೆ',
      breathing_difficulty: 'ಉಸಿರಾಟದ ತೊಂದರೆ',
      seizures_unconscious: 'ಸೆಳೆತ / ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು',
      labor_water_broke: 'ಹೆರಿಗೆ ನೋವು / ನೀರು ಒಡೆಯುವುದು',
      general_emergency: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ ತುರ್ತು',
    },
    notificationStatuses: {
      prepared: 'ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ',
      shared: 'ಹಂಚಲಾಗಿದೆ (ಆ್ಯಪ್ ತೆರೆಯಲಾಗಿದೆ)',
      sent: 'ಪೂರೈಕೆದಾರರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ',
      delivery_confirmed: 'ತಲುಪುವಿಕೆ ದೃಢೀಕರಿಸಲಾಗಿದೆ',
      failed: 'ಕಳುಹಿಸಿಲ್ಲ / ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ',
    },
  },
  hi: {
    sosButtonText: 'आपातकालीन SOS',
    sosSubtitle: 'तुरंत हेल्पलाइन, GPS लोकेशन और विश्वसनीय संपर्क अलर्ट',
    sosActiveBadge: 'SOS सक्रिय है',
    openEmergencyHub: 'आपातकालीन डैशबोर्ड खोलें',
    confirmTitle: 'क्या आपको आपातकालीन चिकित्सा सहायता चाहिए?',
    confirmSubtitle:
      'आप GPS का इंतज़ार किए बिना या कोई फ़ॉर्म भरे बिना तुरंत आपातकालीन सेवाओं को कॉल कर सकती हैं।',
    optionalCategoryLabel: 'वैकल्पिक आपातकालीन प्रकार (आप इसे छोड़ सकती हैं)',
    activateSosBtn: 'आपातकालीन SOS सक्रिय करें',
    callHelplineBtn: 'आपातकालीन हेल्पलाइन पर कॉल करें (112)',
    callAmbulanceBtn: 'एम्बुलेंस को कॉल करें (108)',
    cancelBtn: 'रद्द करें',
    diallerNotice:
      'कॉल बटन दबाने से आपका फ़ोन डायलर खुलेगा जहाँ आपको कॉल की पुष्टि करनी होगी। लिंक खोलने से एम्बुलेंस अपने आप नहीं भेजी जाती।',
    emergencyNumbersTitle: 'आपातकालीन फ़ोन नंबर — भारत',
    helpline112Title: '112 — एकीकृत आपातकालीन हेल्पलाइन',
    helpline112Desc: 'आपातकालीन प्रतिक्रिया सहायता प्रणाली (पुलिस, अग्निशमन, चिकित्सा)',
    ambulance108Title: '108 — एम्बुलेंस सेवा',
    ambulance108Desc: 'स्थानीय उपलब्धता के अनुसार आपातकालीन चिकित्सा एम्बुलेंस',
    gpsTitle: 'GPS लोकेशन कैप्चर',
    gpsRequesting: 'आपके डिवाइस की GPS लोकेशन प्राप्त की जा रही है...',
    gpsCaptured: 'GPS लोकेशन कैप्चर हो गई',
    gpsPermissionDenied:
      'लोकेशन की अनुमति नहीं मिली। आप अभी भी 112, 108 या अपने संपर्कों को तुरंत कॉल कर सकती हैं, या ब्राउज़र सेटिंग्स में अनुमति देकर लोकेशन रिफ्रेश करें।',
    gpsUnavailable:
      'आपकी GPS लोकेशन अभी उपलब्ध नहीं है। आपातकालीन कॉल तुरंत काम करती है।',
    gpsTimeout:
      'लोकेशन प्राप्त करने में समय समाप्त हो गया। खिड़की के पास जाएं या लोकेशन रिफ्रेश करें। बिना GPS के भी आपातकालीन कॉल काम करती है।',
    gpsUnsupported:
      'यह ब्राउज़र GPS जियोलोकेशन का समर्थन नहीं करता। सीधे आपातकालीन कॉल बटन का उपयोग करें।',
    gpsLowAccuracyTitle: 'कम GPS सटीकता पाई गई',
    gpsLowAccuracyBody:
      'आपके डिवाइस ने सटीक बिंदु के बजाय अनुमानित क्षेत्र त्रिज्या बताई है (घर के अंदर सामान्य)। संभव हो तो पास का लैंडमार्क बताएं।',
    gpsExactDisclaimer:
      'निर्देशांक केवल आपके डिवाइस द्वारा बताई गई सटीकता त्रिज्या तक ही सटीक हैं।',
    gpsCoordinatesLabel: 'निर्देशांक',
    gpsAccuracyLabel: 'रिपोर्ट की गई सटीकता',
    gpsLastUpdatedLabel: 'अंतिम लोकेशन अपडेट',
    gpsSessionIdLabel: 'आपातकालीन सत्र ID',
    refreshLocationBtn: 'लोकेशन रिफ्रेश करें',
    openInNewTabBtn: 'GPS के लिए नए ब्राउज़र टैब में खोलें',
    iframeBlockedHint:
      'एम्बेडेड प्रीव्यू विंडो में ब्राउज़र GPS ब्लॉक हो सकता है। डिवाइस GPS की अनुमति देने के लिए नए टैब में खोलें, या नीचे अपना पता/लैंडमार्क दर्ज करें ताकि संपर्कों को आपकी लोकेशन मिल सके।',
    manualLocationTitle: 'मैन्युअल लोकेशन / नज़दीकी लैंडमार्क',
    manualLocationSubtitle:
      'जब GPS उपलब्ध न हो या घर के अंदर सटीक न हो, तब इसका उपयोग करें। यह उपयोगकर्ता द्वारा दर्ज लोकेशन के रूप में दिखेगा।',
    manualAddressLabel: 'क्षेत्र, मकान / मंज़िल, या नज़दीकी लैंडमार्क',
    manualAddressPlaceholder: 'उदा. मकान 19, बनयान लेन, कल्याणपुर PHC के पास',
    manualCoordsToggle: 'वैकल्पिक अक्षांश / देशांतर जोड़ें',
    manualLatPlaceholder: 'अक्षांश (उदा. 12.9716)',
    manualLonPlaceholder: 'देशांतर (उदा. 77.5946)',
    manualLocationActiveBadge: 'अलर्ट में मैन्युअल लोकेशन शामिल है',
    copyLinkBtn: 'लोकेशन लिंक कॉपी करें',
    copiedSuccess: 'कॉपी हो गया',
    shareLocationBtn: 'लोकेशन साझा करें',
    openMapsLink: 'Google Maps में खोलें',
    liveLocationTitle: 'लाइव लोकेशन साझा करें',
    liveLocationToggleLabel: 'इस आपातकालीन सत्र के सक्रिय रहने तक लाइव GPS अपडेट चालू करें',
    liveLocationActiveBadge: 'लाइव ट्रैकिंग सक्रिय',
    liveLocationOffBadge: 'लाइव ट्रैकिंग बंद',
    stopSharingBtn: 'साझा करना बंद करें',
    shareUpdatedLocationBtn: 'अपडेटेड लोकेशन साझा करें',
    liveLocationBrowserNotice:
      'ब्राउज़र सीमा: लाइव अपडेट केवल तब तक काम करते हैं जब तक यह ऐप खुला रहता है और ब्राउज़र बंद करने या बंद करें दबाने पर रुक जाते हैं। प्राप्तकर्ताओं को अपडेट तभी मिलेगा जब आप अपडेटेड लोकेशन साझा करें दबाएंगी।',
    contactsSectionTitle: 'मेरे आपातकालीन संपर्क',
    contactsSectionSubtitle:
      'केवल आपके खाते में सुरक्षित विश्वसनीय संपर्क। चुनें कि आपातकाल में किसे सूचित करना है।',
    addContactBtn: 'आपातकालीन संपर्क जोड़ें',
    editContactBtn: 'संपादित करें',
    removeContactBtn: 'हटाएं',
    importAshaBtn: 'मेरी आशा दीदी जोड़ें',
    importDoctorBtn: 'मेरे डॉक्टर जोड़ें',
    noContactsTitle: 'अभी कोई आपातकालीन संपर्क सहेजा नहीं गया',
    noContactsBody:
      'आपातकाल में अपनी GPS लोकेशन तुरंत साझा करने के लिए अपने पति/साथी, माता-पिता, आशा दीदी या डॉक्टर को जोड़ें।',
    contactNameLabel: 'संपर्क का नाम',
    relationshipLabel: 'रिश्ता',
    mobileNumberLabel: 'मोबाइल नंबर',
    mobileHint: '10-15 अंकों का फोन नंबर या अंतरराष्ट्रीय (+...), उदा. 112233445566',
    emailLabel: 'ईमेल पता (वैकल्पिक)',
    categoryLabel: 'संपर्क श्रेणी',
    primaryContactLabel: 'प्राथमिक आपातकालीन संपर्क के रूप में चुनें',
    trustedContactLabel: 'विश्वसनीय संपर्क के रूप में चिह्नित करें',
    notifyOnSosLabel: 'SOS सूचनाओं के लिए चुनें',
    saveContactBtn: 'संपर्क सहेजें',
    cancelEditBtn: 'रद्द करें',
    primaryBadge: 'प्राथमिक',
    trustedBadge: 'विश्वसनीय',
    sosRecipientBadge: 'SOS अलर्ट',
    invalidPhoneError:
      'कृपया मान्य 10-15 अंकों का फोन नंबर या + से शुरू होने वाला अंतरराष्ट्रीय नंबर दर्ज करें।',
    invalidEmailError: 'कृपया मान्य ईमेल पता दर्ज करें या खाली छोड़ दें।',
    nameRequiredError: 'कृपया संपर्क का नाम दर्ज करें।',
    shareSectionTitle: 'आपातकालीन लोकेशन साझा करें',
    shareConfirmPrompt:
      'प्राप्तकर्ताओं की पुष्टि करें और चुनें कि आप अपना अलर्ट संदेश कैसे साझा करना चाहती हैं:',
    includeMyNameLabel: 'आपातकालीन अलर्ट संदेश में मेरा नाम शामिल करें',
    selectRecipientsLabel: 'सूचना के लिए चुने गए संपर्क',
    noRecipientsSelectedWarning:
      'ऊपर कम से कम एक संपर्क चुनें, या किसी को भी भेजने के लिए लिंक कॉपी करें / डिवाइस शेयर का उपयोग करें।',
    shareViaWhatsapp: 'WhatsApp से साझा करें',
    shareViaSms: 'SMS से साझा करें',
    shareViaNative: 'डिवाइस से साझा करें',
    copyAlertMessage: 'पूरा अलर्ट कॉपी करें',
    browserShareDisclaimer:
      'महत्वपूर्ण: WhatsApp, SMS या डिवाइस शेयर खोलने से संदेश भेजने के लिए तैयार होता है। जब तक आप उस ऐप में भेजें नहीं दबातीं, डिलीवरी की गारंटी नहीं होती।',
    smsProviderStatusNote:
      'स्वचालित बैकग्राउंड SMS गेटवे कॉन्फ़िगर नहीं है; कृपया WhatsApp या SMS ऐप में भेजने की पुष्टि करें।',
    notificationLogTitle: 'सूचना गतिविधि',
    endSessionBtn: 'आपातकालीन सत्र समाप्त करें',
    endSessionConfirm: 'क्या आप इस आपातकालीन सत्र को समाप्त कर लोकेशन साझा करना बंद करना चाहती हैं?',
    sessionEndedBanner: 'आपातकालीन सत्र समाप्त हो गया और लाइव लोकेशन साझा करना बंद कर दिया गया।',
    warningSignsTitle: 'गर्भावस्था और प्रसवोत्तर चेतावनी संकेत',
    warningSignsInstruction:
      'यदि आपको इनमें से कोई भी गंभीर लक्षण महसूस हों तो तुरंत पेशेवर चिकित्सा सहायता लें (112 / 108 पर कॉल करें या नजदीकी अस्पताल जाएं):',
    warningSigns: [
      'अधिक योनि रक्तस्राव',
      'पेट या कमर में तेज दर्द जो कम न हो',
      'तेज सिरदर्द, धुंधला दिखना या आंखों के सामने चमक दिखना',
      'सांस लेने में कठिनाई, सीने में दर्द या तेज धड़कन',
      'दौरे पड़ना या बेहोशी आना',
      'तेज बुखार, चेहरे/हाथों में अचानक सूजन या शिशु की हलचल कम होना',
    ],
    relationships: {
      'Husband / Partner': 'पति / साथी',
      'Mother / Father': 'माता / पिता',
      'Family Member': 'परिवार के सदस्य',
      Friend: 'मित्र',
      'Assigned ASHA Worker': 'नियुक्त आशा कार्यकर्ता',
      'Healthcare Professional': 'स्वास्थ्य विशेषज्ञ',
      Other: 'अन्य',
    },
    contactCategories: {
      Family: 'परिवार',
      'ASHA Worker': 'आशा कार्यकर्ता',
      Healthcare: 'चिकित्सा सेवा',
      Friend: 'मित्र',
      Other: 'अन्य',
    },
    emergencyCategories: {
      heavy_bleeding: 'अधिक रक्तस्राव',
      severe_abdominal_pain: 'पेट में तेज दर्द',
      headache_vision: 'तेज सिरदर्द / दृष्टि में बदलाव',
      breathing_difficulty: 'सांस लेने में कठिनाई',
      seizures_unconscious: 'दौरे / बेहोशी',
      labor_water_broke: 'प्रसव पीड़ा / पानी छूटना',
      general_emergency: 'सामान्य चिकित्सा आपातकाल',
    },
    notificationStatuses: {
      prepared: 'तैयार',
      shared: 'साझा किया (ऐप खोला गया)',
      sent: 'प्रदाता को भेजा गया',
      delivery_confirmed: 'डिलीवरी पुष्ट',
      failed: 'नहीं भेजा गया / कॉन्फ़िगर नहीं',
    },
  },
};
