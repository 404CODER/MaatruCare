import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Mail,
  Phone,
  PhoneCall,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AppLanguage, AshaWorker, DoctorProfile } from '@/shared/types/unified';
import { useEmergency } from '../EmergencyContext';
import { EMERGENCY_COPY } from '../i18n';
import type {
  EmergencyContact,
  EmergencyContactCategory,
  EmergencyContactInput,
  EmergencyRelationship,
} from '../types';
import {
  RELATIONSHIP_OPTIONS,
  toTelHref,
  validateAndFormatPhone,
  validateOptionalEmail,
} from '../utils/emergencyHelpers';

interface EmergencyContactsSectionProps {
  language: AppLanguage;
  linkedAsha?: AshaWorker | null;
  linkedDoctor?: DoctorProfile | null;
}

const CONTACT_CATEGORIES: EmergencyContactCategory[] = [
  'Family',
  'ASHA Worker',
  'Healthcare',
  'Friend',
  'Other',
];

function inferCategoryFromRelationship(rel: EmergencyRelationship): EmergencyContactCategory {
  if (rel === 'Assigned ASHA Worker') return 'ASHA Worker';
  if (rel === 'Healthcare Professional') return 'Healthcare';
  if (rel === 'Friend') return 'Friend';
  if (rel === 'Other') return 'Other';
  return 'Family';
}

export const EmergencyContactsSection: React.FC<EmergencyContactsSectionProps> = ({
  language,
  linkedAsha,
  linkedDoctor,
}) => {
  const {
    contacts,
    contactsLoading,
    addContact,
    editContact,
    removeContact,
  } = useEmergency();
  const copy = EMERGENCY_COPY[language];

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [relationship, setRelationship] = useState<EmergencyRelationship>('Husband / Partner');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [contactCategory, setContactCategory] = useState<EmergencyContactCategory>('Family');
  const [isPrimary, setIsPrimary] = useState(false);
  const [isTrusted, setIsTrusted] = useState(true);
  const [notifyOnSos, setNotifyOnSos] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setContactName('');
    setRelationship('Husband / Partner');
    setMobileNumber('');
    setEmail('');
    setContactCategory('Family');
    setIsPrimary(contacts.length === 0);
    setIsTrusted(true);
    setNotifyOnSos(true);
    setFormError(null);
    setIsFormOpen(false);
  };

  const openNewForm = () => {
    setEditingId(null);
    setContactName('');
    setRelationship('Husband / Partner');
    setMobileNumber('');
    setEmail('');
    setContactCategory('Family');
    setIsPrimary(contacts.length === 0);
    setIsTrusted(true);
    setNotifyOnSos(true);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (c: EmergencyContact) => {
    setEditingId(c.id);
    setContactName(c.contactName);
    setRelationship(c.relationship);
    setMobileNumber(c.mobileNumber);
    setEmail(c.email ?? '');
    setContactCategory(c.contactCategory);
    setIsPrimary(c.isPrimary);
    setIsTrusted(c.isTrusted);
    setNotifyOnSos(c.notifyOnSos);
    setFormError(null);
    setIsFormOpen(true);
  };

  const prefillFromProfile = (
    name: string,
    phone: string,
    rel: EmergencyRelationship,
  ) => {
    setEditingId(null);
    setContactName(name);
    setRelationship(rel);
    setMobileNumber(phone);
    setEmail('');
    setContactCategory(inferCategoryFromRelationship(rel));
    setIsPrimary(contacts.length === 0);
    setIsTrusted(true);
    setNotifyOnSos(true);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleRelationshipChange = (nextRel: EmergencyRelationship) => {
    setRelationship(nextRel);
    setContactCategory(inferCategoryFromRelationship(nextRel));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = contactName.trim();
    if (!trimmedName) {
      setFormError(copy.nameRequiredError);
      return;
    }

    const formattedPhone = validateAndFormatPhone(mobileNumber);
    if (!formattedPhone) {
      setFormError(copy.invalidPhoneError);
      return;
    }

    if (!validateOptionalEmail(email)) {
      setFormError(copy.invalidEmailError);
      return;
    }

    const payload: EmergencyContactInput = {
      contactName: trimmedName,
      relationship,
      mobileNumber: formattedPhone,
      email: email.trim() || null,
      contactCategory,
      isPrimary,
      isTrusted,
      notifyOnSos,
    };

    setSaving(true);
    try {
      if (editingId) {
        await editContact(editingId, payload);
      } else {
        await addContact(payload);
      }
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save contact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await removeContact(id);
      if (editingId === id) {
        resetForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleNotify = async (contact: EmergencyContact) => {
    await editContact(contact.id, { notifyOnSos: !contact.notifyOnSos });
  };

  const handleSetPrimary = async (contact: EmergencyContact) => {
    await editContact(contact.id, { isPrimary: true, isTrusted: true });
  };

  const ashaAlreadyAdded =
    Boolean(linkedAsha?.phone) &&
    contacts.some(
      (c) =>
        validateAndFormatPhone(c.mobileNumber) ===
        validateAndFormatPhone(linkedAsha!.phone),
    );

  const doctorAlreadyAdded =
    Boolean(linkedDoctor?.phone) &&
    contacts.some(
      (c) =>
        validateAndFormatPhone(c.mobileNumber) ===
        validateAndFormatPhone(linkedDoctor!.phone),
    );

  return (
    <section
      id="my-emergency-contacts"
      aria-labelledby="my-emergency-contacts-heading"
      className="mhc-card p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="my-emergency-contacts-heading"
              className="text-lg sm:text-xl font-extrabold text-[var(--color-text-primary)]"
            >
              {copy.contactsSectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
              {copy.contactsSectionSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="mhc-btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{copy.addContactBtn}</span>
        </button>
      </div>

      {/* Optional Quick-Add from Linked ASHA / Doctor */}
      {((linkedAsha?.name && linkedAsha?.phone && !ashaAlreadyAdded) ||
        (linkedDoctor?.name && linkedDoctor?.phone && !doctorAlreadyAdded)) && (
        <div className="flex flex-wrap items-center gap-2 p-3 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
          {linkedAsha?.name && linkedAsha?.phone && !ashaAlreadyAdded && (
            <button
              type="button"
              onClick={() =>
                prefillFromProfile(
                  linkedAsha.name,
                  linkedAsha.phone,
                  'Assigned ASHA Worker',
                )
              }
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-berry-200)] bg-white hover:bg-[var(--color-bg-brand-subtle)] text-xs font-bold text-[var(--color-text-brand)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {copy.importAshaBtn} ({linkedAsha.name})
              </span>
            </button>
          )}
          {linkedDoctor?.name && linkedDoctor?.phone && !doctorAlreadyAdded && (
            <button
              type="button"
              onClick={() =>
                prefillFromProfile(
                  linkedDoctor.name,
                  linkedDoctor.phone,
                  'Healthcare Professional',
                )
              }
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-berry-200)] bg-white hover:bg-[var(--color-bg-brand-subtle)] text-xs font-bold text-[var(--color-text-brand)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {copy.importDoctorBtn} ({linkedDoctor.name})
              </span>
            </button>
          )}
        </div>
      )}

      {/* Add / Edit Contact Form */}
      {isFormOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-4 sm:p-5 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-berry-200)] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                {copy.contactNameLabel} *
              </span>
              <input
                type="text"
                required
                maxLength={100}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="mhc-input w-full min-h-[44px] px-3.5 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                {copy.relationshipLabel} *
              </span>
              <select
                value={relationship}
                onChange={(e) =>
                  handleRelationshipChange(e.target.value as EmergencyRelationship)
                }
                className="mhc-input w-full min-h-[44px] px-3.5 py-2 text-sm"
              >
                {RELATIONSHIP_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {copy.relationships[rel]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                {copy.mobileNumberLabel} *
              </span>
              <input
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="e.g. 112233445566"
                className="mhc-input w-full min-h-[44px] px-3.5 py-2 text-sm tabular-nums"
              />
              <span className="block text-[11px] text-[var(--color-text-tertiary)] mt-1">
                {copy.mobileHint}
              </span>
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                {copy.emailLabel}
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@example.com"
                className="mhc-input w-full min-h-[44px] px-3.5 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                {copy.categoryLabel}
              </span>
              <select
                value={contactCategory}
                onChange={(e) =>
                  setContactCategory(e.target.value as EmergencyContactCategory)
                }
                className="mhc-input w-full min-h-[44px] px-3.5 py-2 text-sm"
              >
                {CONTACT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {copy.contactCategories[cat]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="w-4 h-4 accent-[#902C4E]"
              />
              <span>{copy.primaryContactLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isTrusted}
                onChange={(e) => setIsTrusted(e.target.checked)}
                className="w-4 h-4 accent-[#902C4E]"
              />
              <span>{copy.trustedContactLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={notifyOnSos}
                onChange={(e) => setNotifyOnSos(e.target.checked)}
                className="w-4 h-4 accent-[#902C4E]"
              />
              <span>{copy.notifyOnSosLabel}</span>
            </label>
          </div>

          {formError && (
            <div
              role="alert"
              className="nurture-alert-error px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#912018]"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="mhc-btn-primary min-h-[44px] px-5 py-2 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{copy.saveContactBtn}</span>
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="mhc-btn-secondary min-h-[44px] px-4 py-2 text-sm cursor-pointer"
            >
              {copy.cancelEditBtn}
            </button>
          </div>
        </form>
      )}

      {/* Contacts List */}
      {contactsLoading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-[var(--color-text-secondary)]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--color-text-brand)]" aria-hidden="true" />
          <span>Loading contacts...</span>
        </div>
      ) : contacts.length === 0 ? (
        <div className="p-6 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-dashed border-[var(--color-border-subtle)] text-center space-y-2">
          <p className="text-sm font-bold text-[var(--color-text-primary)]">
            {copy.noContactsTitle}
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
            {copy.noContactsBody}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {contacts.map((contact) => (
            <article
              key={contact.id}
              className={`p-4 rounded-[var(--radius-lg)] border transition-colors ${
                contact.isPrimary
                  ? 'bg-[#FBF2F5] border-[var(--color-berry-300)]'
                  : 'bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-base font-extrabold text-[var(--color-text-primary)] truncate">
                      {contact.contactName}
                    </h3>
                    {contact.isPrimary && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--color-berry-600)] text-white text-[10px] font-bold inline-flex items-center gap-1">
                        <Star className="w-3 h-3" aria-hidden="true" />
                        {copy.primaryBadge}
                      </span>
                    )}
                    {contact.isTrusted && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E8F5EE] text-[#16603B] border border-[#A6D9BC] text-[10px] font-bold inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        {copy.trustedBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-text-secondary)] mt-0.5">
                    {copy.relationships[contact.relationship] ?? contact.relationship} ·{' '}
                    {copy.contactCategories[contact.contactCategory] ?? contact.contactCategory}
                  </p>
                </div>

                <a
                  href={toTelHref(contact.mobileNumber)}
                  aria-label={`Call ${contact.contactName}`}
                  className="min-h-[40px] min-w-[40px] px-3 rounded-[var(--radius-md)] bg-[#E8F5EE] hover:bg-[#D2ECDD] text-[#16603B] border border-[#A6D9BC] inline-flex items-center justify-center gap-1.5 text-xs font-bold shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Call</span>
                </a>
              </div>

              <div className="mt-3 space-y-1 text-xs text-[var(--color-text-secondary)]">
                <div className="flex items-center gap-2 font-semibold text-[var(--color-text-primary)] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[var(--color-text-tertiary)] shrink-0" aria-hidden="true" />
                  <span>{contact.mobileNumber}</span>
                </div>
                {contact.email && (
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-[var(--color-text-tertiary)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{contact.email}</span>
                  </div>
                )}
              </div>

              <div className="mt-3.5 pt-3 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleNotify(contact)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    contact.notifyOnSos
                      ? 'bg-[#FDECEA] border-[#F4B4AE] text-[#912018]'
                      : 'bg-white border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.sosRecipientBadge}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {!contact.isPrimary && (
                    <button
                      type="button"
                      onClick={() => void handleSetPrimary(contact)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--color-border-subtle)] bg-white hover:border-[var(--color-border-brand)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-brand)] cursor-pointer"
                    >
                      {copy.primaryBadge}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditForm(contact)}
                    aria-label={`${copy.editContactBtn} ${contact.contactName}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--color-border-subtle)] bg-white hover:border-[var(--color-border-brand)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.editContactBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === contact.id}
                    onClick={() => void handleDelete(contact.id)}
                    aria-label={`${copy.removeContactBtn} ${contact.contactName}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#F4B4AE] bg-white hover:bg-[#FDECEA] text-xs font-semibold text-[#B42318] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {deletingId === contact.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copy.removeContactBtn}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
