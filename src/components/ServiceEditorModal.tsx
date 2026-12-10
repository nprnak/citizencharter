import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, AlertCircle } from 'lucide-react';
import type {
  CategoryMeta,
  CharterService,
  FeeOption,
  ServiceCategory,
} from '../data/charterServices';
import { authFetch } from '../lib/firebase';

export interface EditableService extends CharterService {
  isPublished?: boolean;
}

interface ServiceEditorModalProps {
  isOpen: boolean;
  service: EditableService | null;
  categories: CategoryMeta[];
  nextAvailableSN: number;
  onClose: () => void;
  onSaved: () => void;
}

interface DocPair {
  ne: string;
  en: string;
}

export const ServiceEditorModal: React.FC<ServiceEditorModalProps> = ({
  isOpen,
  service,
  categories,
  nextAvailableSN,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(service);

  const [sn, setSn] = useState(String(nextAvailableSN));
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('vital-events');
  const [titleNe, setTitleNe] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [summaryNe, setSummaryNe] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [feeNe, setFeeNe] = useState('');
  const [feeEn, setFeeEn] = useState('');
  const [isFree, setIsFree] = useState(false);
  const [valuationRatePerThousand, setValuationRatePerThousand] = useState(false);
  const [timeNe, setTimeNe] = useState('सोहि दिन');
  const [timeEn, setTimeEn] = useState('Same day');
  const [officerNe, setOfficerNe] = useState('वडा अध्यक्ष');
  const [officerEn, setOfficerEn] = useState('Ward Chairperson');
  const [onlinePortalUrl, setOnlinePortalUrl] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [friendlyTipNe, setFriendlyTipNe] = useState('');
  const [friendlyTipEn, setFriendlyTipEn] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [documents, setDocuments] = useState<DocPair[]>([{ ne: '', en: '' }]);
  const [feeOptions, setFeeOptions] = useState<FeeOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (service) {
      setSn(String(service.sn));
      setSlug(service.slug);
      setCategory(service.category);
      setTitleNe(service.titleNe);
      setTitleEn(service.titleEn);
      setSummaryNe(service.summaryNe);
      setSummaryEn(service.summaryEn);
      setFeeNe(service.feeNe);
      setFeeEn(service.feeEn);
      setIsFree(Boolean(service.isFree));
      setValuationRatePerThousand(Boolean(service.valuationRatePerThousand));
      setTimeNe(service.timeNe);
      setTimeEn(service.timeEn);
      setOfficerNe(service.officerNe);
      setOfficerEn(service.officerEn);
      setOnlinePortalUrl(service.onlinePortalUrl || '');
      setKeywordsText((service.keywords || []).join(', '));
      setFriendlyTipNe(service.friendlyTipNe || '');
      setFriendlyTipEn(service.friendlyTipEn || '');
      setIsPublished(service.isPublished !== false);
      const count = Math.max(service.documentsNe.length, service.documentsEn.length);
      const pairs: DocPair[] = [];
      for (let i = 0; i < count; i++) {
        pairs.push({
          ne: service.documentsNe[i] || '',
          en: service.documentsEn[i] || '',
        });
      }
      setDocuments(pairs.length > 0 ? pairs : [{ ne: '', en: '' }]);
      setFeeOptions(service.feeOptions ? [...service.feeOptions] : []);
    } else {
      setSn(String(nextAvailableSN));
      setSlug('');
      setCategory('certificates-relations');
      setTitleNe('');
      setTitleEn('');
      setSummaryNe('');
      setSummaryEn('');
      setFeeNe('निःशुल्क');
      setFeeEn('Free');
      setIsFree(true);
      setValuationRatePerThousand(false);
      setTimeNe('सोहि दिन');
      setTimeEn('Same day');
      setOfficerNe('वडा अध्यक्ष');
      setOfficerEn('Ward Chairperson');
      setOnlinePortalUrl('');
      setKeywordsText('');
      setFriendlyTipNe('');
      setFriendlyTipEn('');
      setIsPublished(true);
      setDocuments([
        { ne: 'ब्यहोरा खुलेको निवेदन', en: 'Application letter stating details' },
        {
          ne: 'निवेदकको नागरिकता प्रमाणपत्रको प्रतिलिपि',
          en: 'Photocopy of applicant’s Citizenship Certificate',
        },
      ]);
      setFeeOptions([]);
    }
  }, [isOpen, service, nextAvailableSN]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      sn: Number(sn),
      slug:
        slug.trim() ||
        titleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') ||
        `service-${sn}`,
      category,
      titleNe: titleNe.trim(),
      titleEn: titleEn.trim(),
      summaryNe: summaryNe.trim() || titleNe.trim(),
      summaryEn: summaryEn.trim() || titleEn.trim(),
      feeNe: feeNe.trim(),
      feeEn: feeEn.trim(),
      isFree,
      valuationRatePerThousand,
      timeNe: timeNe.trim(),
      timeEn: timeEn.trim(),
      officerNe: officerNe.trim(),
      officerEn: officerEn.trim(),
      onlinePortalUrl: onlinePortalUrl.trim() || undefined,
      keywords: keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
      friendlyTipNe: friendlyTipNe.trim() || undefined,
      friendlyTipEn: friendlyTipEn.trim() || undefined,
      isPublished,
      documentsNe: documents.map((d) => d.ne.trim()).filter(Boolean),
      documentsEn: documents.map((d) => d.en.trim()).filter(Boolean),
      feeOptions: feeOptions.filter((f) => f.labelNe.trim() || f.labelEn.trim()),
    };

    try {
      const url = isEditing
        ? `/api/admin/services/${service!.sn}`
        : '/api/admin/services';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save service.');
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#FAF8F4] border border-stone-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-stone-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-stone-500">
              {isEditing ? `Editing S.N. ${service?.sn}` : 'New Citizen Charter Service'}
            </p>
            <h3 id="editor-modal-title" className="font-display text-xl font-semibold text-[#1C1917]">
              {isEditing ? service?.titleEn : 'Add Ward Service'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-[#1C1917] hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[#9B1C1C]/30 bg-[#9B1C1C]/5 text-sm text-[#9B1C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Serial Number (S.N.)
              </label>
              <input
                type="number"
                min={1}
                required
                value={sn}
                onChange={(e) => setSn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.labelEn} ({cat.labelNe})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Service Title (Nepali) *
              </label>
              <input
                type="text"
                required
                value={titleNe}
                onChange={(e) => setTitleNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Service Title (English) *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Summary (Nepali)
              </label>
              <textarea
                rows={2}
                value={summaryNe}
                onChange={(e) => setSummaryNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Summary (English)
              </label>
              <textarea
                rows={2}
                value={summaryEn}
                onChange={(e) => setSummaryEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
          </div>

          {/* Fee, Time, Officer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Fee Text (Nepali) *
              </label>
              <input
                type="text"
                required
                value={feeNe}
                onChange={(e) => setFeeNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Fee Text (English) *
              </label>
              <input
                type="text"
                required
                value={feeEn}
                onChange={(e) => setFeeEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Processing Time (Nepali) *
              </label>
              <input
                type="text"
                required
                value={timeNe}
                onChange={(e) => setTimeNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Processing Time (English) *
              </label>
              <input
                type="text"
                required
                value={timeEn}
                onChange={(e) => setTimeEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Responsible Officer (Nepali) *
              </label>
              <input
                type="text"
                required
                value={officerNe}
                onChange={(e) => setOfficerNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Responsible Officer (English) *
              </label>
              <input
                type="text"
                required
                value={officerEn}
                onChange={(e) => setOfficerEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-6 bg-white border border-stone-200 rounded-xl p-4">
            <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="accent-[#9B1C1C] w-4 h-4"
              />
              <span>Fee-exempt / Free option available</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={valuationRatePerThousand}
                onChange={(e) => setValuationRatePerThousand(e.target.checked)}
                className="accent-[#9B1C1C] w-4 h-4"
              />
              <span>Valuation fee (Rs. 1 per 1,000)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-[#9B1C1C] w-4 h-4"
              />
              <span>Published on Citizen Portal</span>
            </label>
          </div>

          {/* Required Documents */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#1C1917]">
                Required Documents ({documents.length})
              </h4>
              <button
                type="button"
                onClick={() => setDocuments((prev) => [...prev, { ne: '', en: '' }])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-[#1C1917] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Document</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {documents.map((doc, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-xl p-3"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={doc.ne}
                      onChange={(e) =>
                        setDocuments((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, ne: e.target.value } : item))
                        )
                      }
                      placeholder={`Document ${idx + 1} (Nepali)`}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-[#9B1C1C]"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      value={doc.en}
                      onChange={(e) =>
                        setDocuments((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, en: e.target.value } : item))
                        )
                      }
                      placeholder={`Document ${idx + 1} (English)`}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-[#9B1C1C]"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={documents.length <= 1}
                      onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove document"
                      className="p-1.5 text-stone-400 hover:text-[#9B1C1C] disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Tiered Fee Options */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#1C1917]">
                Fee Tiers (Optional — {feeOptions.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setFeeOptions((prev) => [
                    ...prev,
                    { labelNe: '', labelEn: '', amountNe: '', amountEn: '' },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-[#1C1917] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Fee Tier</span>
              </button>
            </div>
            {feeOptions.map((opt, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-xl p-3"
              >
                <input
                  type="text"
                  value={opt.labelNe}
                  onChange={(e) =>
                    setFeeOptions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, labelNe: e.target.value } : item))
                    )
                  }
                  placeholder="Condition (NE)"
                  className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={opt.labelEn}
                  onChange={(e) =>
                    setFeeOptions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, labelEn: e.target.value } : item))
                    )
                  }
                  placeholder="Condition (EN)"
                  className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={opt.amountNe}
                  onChange={(e) =>
                    setFeeOptions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, amountNe: e.target.value } : item))
                    )
                  }
                  placeholder="Amount (NE)"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={opt.amountEn}
                  onChange={(e) =>
                    setFeeOptions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, amountEn: e.target.value } : item))
                    )
                  }
                  placeholder="Amount (EN)"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setFeeOptions((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 p-1.5 text-stone-400 hover:text-[#9B1C1C] flex justify-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Portal URL, Keywords & Tips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Online Portal URL (Optional)
              </label>
              <input
                type="url"
                value={onlinePortalUrl}
                onChange={(e) => setOnlinePortalUrl(e.target.value)}
                placeholder="https://public.donidcr.gov.np"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Search Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="birth, janma, darta, token"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Friendly Citizen Tip (Nepali)
              </label>
              <input
                type="text"
                value={friendlyTipNe}
                onChange={(e) => setFriendlyTipNe(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Friendly Citizen Tip (English)
              </label>
              <input
                type="text"
                value={friendlyTipEn}
                onChange={(e) => setFriendlyTipEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#9B1C1C] hover:bg-[#7F1D1D] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
