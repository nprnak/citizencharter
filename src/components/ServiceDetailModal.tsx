import React, { useState, useEffect } from 'react';
import {
  X,
  CheckSquare,
  Square,
  Printer,
  ExternalLink,
  Clock,
  UserCheck,
  Banknote,
  RotateCcw,
  Info,
} from 'lucide-react';
import { CharterService, CATEGORIES } from '../data/charterServices';

interface ServiceDetailModalProps {
  service: CharterService | null;
  lang: 'en' | 'ne';
  onClose: () => void;
}

export const ServiceDetailModal: React.FC<ServiceDetailModalProps> = ({
  service,
  lang,
  onClose,
}) => {
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});
  const [selectedFeeIndex, setSelectedFeeIndex] = useState<number>(0);
  const [valuationAmount, setValuationAmount] = useState<string>('5000000');

  useEffect(() => {
    if (!service) return;
    try {
      const saved = localStorage.getItem(`charter_checklist_sn_${service.sn}`);
      setCheckedDocs(saved ? JSON.parse(saved) : {});
    } catch {
      setCheckedDocs({});
    }
    setSelectedFeeIndex(0);
  }, [service]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (service) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [service, onClose]);

  if (!service) return null;

  const docs = lang === 'ne' ? service.documentsNe : service.documentsEn;
  const secondaryDocs = lang === 'ne' ? service.documentsEn : service.documentsNe;
  const categoryMeta = CATEGORIES.find((c) => c.id === service.category);

  const toggleDoc = (idx: number) => {
    const next = { ...checkedDocs, [idx]: !checkedDocs[idx] };
    setCheckedDocs(next);
    try {
      localStorage.setItem(`charter_checklist_sn_${service.sn}`, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const resetChecklist = () => {
    setCheckedDocs({});
    try {
      localStorage.removeItem(`charter_checklist_sn_${service.sn}`);
    } catch {
      // ignore
    }
  };

  const readyCount = docs.filter((_, idx) => Boolean(checkedDocs[idx])).length;
  const parsedValuation = Number(valuationAmount.replace(/[^0-9.]/g, '')) || 0;
  const estimatedValuationFee = Math.ceil(parsedValuation / 1000);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-stone-950/50 backdrop-blur-[2px] transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-full bg-[#FAF8F4] text-[#1C1917] border-l border-stone-200 overflow-y-auto shadow-2xl flex flex-col">
        {/* Sticky Drawer Header */}
        <div className="sticky top-0 z-10 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200 px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-mono tabular-nums">
              <span>S.N. {String(service.sn).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">
                {lang === 'ne' ? categoryMeta?.labelNe : categoryMeta?.labelEn}
              </span>
            </div>
            <h2
              id="service-modal-title"
              className="font-display text-2xl font-semibold text-[#1C1917] mt-1 leading-snug"
            >
              {lang === 'ne' ? service.titleNe : service.titleEn}
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              {lang === 'ne' ? service.titleEn : service.titleNe}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close details'}
            className="no-print p-2.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:text-[#1C1917] hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-8 flex-1">
          {/* Plain-language Summary */}
          <p className="text-base text-stone-700 leading-relaxed">
            {lang === 'ne' ? service.summaryNe : service.summaryEn}
          </p>

          {/* 3-Column Operational Facts (hairline grid, tabular nums, zero nested card clutter) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
                <Banknote className="w-4 h-4 text-[#9B1C1C]" />
                <span>{lang === 'ne' ? 'सेवा शुल्क तथा दस्तुर' : 'Official Fee'}</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#1C1917] tabular-nums leading-snug">
                {lang === 'ne' ? service.feeNe : service.feeEn}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
                <Clock className="w-4 h-4 text-[#9B1C1C]" />
                <span>{lang === 'ne' ? 'लाग्ने समय' : 'Processing Time'}</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#1C1917] tabular-nums leading-snug">
                {lang === 'ne' ? service.timeNe : service.timeEn}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
                <UserCheck className="w-4 h-4 text-[#9B1C1C]" />
                <span>{lang === 'ne' ? 'जिम्मेवार व्यक्ति' : 'Responsible Officer'}</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#1C1917] leading-snug">
                {lang === 'ne' ? service.officerNe : service.officerEn}
              </p>
            </div>
          </div>

          {/* Interactive Fee Selector if applicable */}
          {service.feeOptions && service.feeOptions.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#1C1917]">
                  {lang === 'ne'
                    ? 'तपाईंको अवस्था अनुसार शुल्क हेर्नुहोस्'
                    : 'Calculate Your Applicable Fee'}
                </h3>
                <span className="text-sm font-mono font-semibold text-[#9B1C1C] tabular-nums">
                  {lang === 'ne'
                    ? service.feeOptions[selectedFeeIndex]?.amountNe
                    : service.feeOptions[selectedFeeIndex]?.amountEn}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {service.feeOptions.map((opt, i) => {
                  const active = i === selectedFeeIndex;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedFeeIndex(i)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#9B1C1C]/5 border-[#9B1C1C] text-[#1C1917] font-medium'
                          : 'bg-[#FAF8F4] border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{lang === 'ne' ? opt.labelNe : opt.labelEn}</span>
                        <span className="font-mono text-xs tabular-nums text-[#9B1C1C] shrink-0">
                          {lang === 'ne' ? opt.amountNe : opt.amountEn}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Property Valuation Calculator for S.N. 29 */}
          {service.valuationRatePerThousand && (
            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="modal-valuation-input"
                  className="text-sm font-semibold text-[#1C1917]"
                >
                  {lang === 'ne'
                    ? 'अनुमानित घरजग्गा मूल्याङ्कन रकम (रु.)'
                    : 'Estimated Property Value (NPR)'}
                </label>
                <span className="text-sm font-mono font-semibold text-[#9B1C1C] tabular-nums">
                  {lang === 'ne'
                    ? `अनुमानित शुल्क: रु. ${estimatedValuationFee.toLocaleString()}`
                    : `Estimated Fee: Rs. ${estimatedValuationFee.toLocaleString()}`}
                </span>
              </div>
              <input
                id="modal-valuation-input"
                type="number"
                min={0}
                step={1000}
                value={valuationAmount}
                onChange={(e) => setValuationAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-[#FAF8F4] font-mono text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
              <p className="text-xs text-stone-500">
                {lang === 'ne'
                  ? 'बडापत्र अनुसार प्रति रु. १,००० मा रु. १ (०.१%) दस्तुर लाग्छ।'
                  : 'Calculated at Rs. 1 per Rs. 1,000 (0.1%) of the assessed valuation.'}
              </p>
            </div>
          )}

          {/* Helpful Tip & Online Portal Link */}
          {(service.friendlyTipNe || service.onlinePortalUrl) && (
            <div className="bg-[#F3EFE6] border border-stone-200 rounded-xl p-4 space-y-3">
              {(service.friendlyTipNe || service.friendlyTipEn) && (
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-[#9B1C1C] shrink-0 mt-0.5" />
                  <p className="text-sm text-stone-800 leading-relaxed">
                    {lang === 'ne' ? service.friendlyTipNe : service.friendlyTipEn}
                  </p>
                </div>
              )}
              {service.onlinePortalUrl && (
                <div className="pt-1">
                  <a
                    href={service.onlinePortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'ne'
                        ? 'अनलाइन फाराम पोर्टल (public.donidcr.gov.np)'
                        : 'Open Online Token Portal (public.donidcr.gov.np)'}
                    </span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Interactive Document Checklist */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                  {lang === 'ne' ? 'आवश्यक कागजातहरूको सूची' : 'Required Documents Checklist'}
                </h3>
                <p className="text-xs text-stone-500 tabular-nums mt-0.5">
                  {lang === 'ne'
                    ? `${readyCount} / ${docs.length} कागजात तयार गरियो`
                    : `${readyCount} of ${docs.length} documents checked off`}
                </p>
              </div>
              <div className="no-print flex items-center gap-2">
                {readyCount > 0 && (
                  <button
                    type="button"
                    onClick={resetChecklist}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-600 hover:text-[#1C1917] border border-stone-200 bg-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ne' ? 'रिसेट' : 'Reset'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1C1917] border border-stone-200 bg-white hover:bg-stone-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ne' ? 'प्रिन्ट गर्नुहोस्' : 'Print Checklist'}</span>
                </button>
              </div>
            </div>

            <ul className="divide-y divide-stone-200 border border-stone-200 rounded-xl bg-white">
              {docs.map((doc, idx) => {
                const isChecked = Boolean(checkedDocs[idx]);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleDoc(idx)}
                      className="w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-stone-50 transition-colors cursor-pointer"
                    >
                      <span className="mt-0.5 shrink-0 text-[#9B1C1C]">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5 text-stone-400" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span
                          className={`block text-sm leading-relaxed ${
                            isChecked ? 'line-through text-stone-400' : 'text-[#1C1917] font-medium'
                          }`}
                        >
                          <span className="font-mono text-xs text-stone-400 mr-2 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {doc}
                        </span>
                        <span className="block text-xs text-stone-500 mt-0.5">
                          {secondaryDocs[idx]}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
