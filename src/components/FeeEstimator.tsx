import React, { useState } from 'react';
import { Calculator, ArrowUpRight } from 'lucide-react';
import { CHARTER_SERVICES, CharterService } from '../data/charterServices';

interface FeeEstimatorProps {
  lang: 'en' | 'ne';
  services?: CharterService[];
  onSelectService: (service: CharterService) => void;
}

type EstimatorTab = 'char-killa' | 'valuation' | 'vital' | 'utilities' | 'residence';

export const FeeEstimator: React.FC<FeeEstimatorProps> = ({
  lang,
  services = CHARTER_SERVICES,
  onSelectService,
}) => {
  const [tab, setTab] = useState<EstimatorTab>('char-killa');
  const [charKillaIdx, setCharKillaIdx] = useState(0);
  const [valuationValue, setValuationValue] = useState('5000000');
  const [vitalDays, setVitalDays] = useState<'within' | 'after' | 'migrate-out'>('within');
  const [utilityType, setUtilityType] = useState<'elec-pass' | 'elec-nopass' | 'water-pass' | 'water-nopass'>('elec-pass');
  const [residenceType, setResidenceType] = useState<'student' | 'nepali' | 'foreigner'>('student');

  const openSN = (sn: number) => {
    const found = services.find((s) => s.sn === sn) || CHARTER_SERVICES.find((s) => s.sn === sn);
    if (found) onSelectService(found);
  };

  const charKillaOptions = [
    { labelNe: '१ आना सम्म', labelEn: 'Up to 1 Aana', fee: 500 },
    { labelNe: '१ आना देखि २ आना २ पैसा सम्म', labelEn: '1 Aana to 2 Aana 2 Paisa', fee: 1000 },
    { labelNe: '२ आना २ पैसा देखि ५ आना सम्म', labelEn: '2 Aana 2 Paisa to 5 Aana', fee: 2000 },
    { labelNe: '५ आना देखि १ रोपनी सम्म', labelEn: '5 Aana to 1 Ropani', fee: 5000 },
    { labelNe: '१ रोपनी देखि माथि', labelEn: 'Above 1 Ropani', fee: 10000 },
  ];

  const numericValuation = Number(valuationValue.replace(/[^0-9.]/g, '')) || 0;
  const valuationFee = Math.ceil(numericValuation / 1000);

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="no-print max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-stone-200"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#9B1C1C]">
            <Calculator className="w-4 h-4" />
            <span>{lang === 'ne' ? 'द्रुत शुल्क अनुमानक' : 'Quick Fee Estimator'}</span>
          </div>
          <h2
            id="calculator-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 text-balance"
          >
            {lang === 'ne'
              ? 'सेवा अनुसार लाग्ने दस्तुर पहिले नै हिसाब गर्नुहोस्'
              : 'Estimate variable ward fees before you visit'}
          </h2>
        </div>

        {/* Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-xl border border-stone-200">
          {[
            { id: 'char-killa', ne: 'चार किल्ला', en: 'Char Killa' },
            { id: 'valuation', ne: 'मूल्याङ्कन', en: 'Valuation' },
            { id: 'vital', ne: 'घटना दर्ता', en: 'Vital Events' },
            { id: 'utilities', ne: 'बत्ती र धारा', en: 'Utilities' },
            { id: 'residence', ne: 'अस्थायी बसोबास', en: 'Residence' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as EstimatorTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-stone-600 hover:text-[#1C1917]'
              }`}
            >
              {lang === 'ne' ? item.ne : item.en}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-6">
        {tab === 'char-killa' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">
                {lang === 'ne'
                  ? 'जग्गाको क्षेत्रफल छान्नुहोस् (क्र.सं. ६३ — चार किल्ला प्रमाणित):'
                  : 'Select land parcel area (S.N. 63 — Four Boundaries Verification):'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {charKillaOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCharKillaIdx(idx)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                      charKillaIdx === idx
                        ? 'border-[#9B1C1C] bg-[#9B1C1C]/5 text-[#1C1917] font-medium'
                        : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {lang === 'ne' ? opt.labelNe : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 bg-[#FAF8F4] border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs text-stone-500">
                  {lang === 'ne' ? 'लाग्ने दस्तुर' : 'Official Fee'}
                </span>
                <p className="font-mono text-3xl font-semibold text-[#9B1C1C] tabular-nums mt-1">
                  Rs. {charKillaOptions[charKillaIdx].fee.toLocaleString()}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {lang === 'ne' ? 'समय: सोहि दिन / स्थलगत २ दिन' : 'Time: Same day (2 days w/ site visit)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSN(63)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ne' ? 'कागजात सूची हेर्नुहोस्' : 'View Required Documents'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'valuation' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <label htmlFor="est-valuation-input" className="block text-sm font-medium text-[#1C1917]">
                {lang === 'ne'
                  ? 'घरजग्गाको अनुमानित कुल मूल्याङ्कन रकम लेख्नुहोस् (क्र.सं. २९):'
                  : 'Enter estimated house & land valuation in NPR (S.N. 29):'}
              </label>
              <input
                id="est-valuation-input"
                type="number"
                min={0}
                step={50000}
                value={valuationValue}
                onChange={(e) => setValuationValue(e.target.value)}
                className="w-full max-w-md px-4 py-3 rounded-xl border border-stone-300 bg-[#FAF8F4] font-mono text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
              <p className="text-xs text-stone-500">
                {lang === 'ne'
                  ? 'दर: प्रति हजार रु. १ (अर्थात् कुल मूल्यको ०.१%)'
                  : 'Official Charter Rate: Rs. 1 per Rs. 1,000 of assessed value (0.1%).'}
              </p>
            </div>
            <div className="lg:col-span-4 bg-[#FAF8F4] border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs text-stone-500">
                  {lang === 'ne' ? 'लाग्ने दस्तुर' : 'Calculated Fee'}
                </span>
                <p className="font-mono text-3xl font-semibold text-[#9B1C1C] tabular-nums mt-1">
                  Rs. {valuationFee.toLocaleString()}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {lang === 'ne' ? 'समय: सोहि दिन (वडा अध्यक्ष)' : 'Time: Same day (Ward Chairperson)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSN(29)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ne' ? 'कागजात सूची हेर्नुहोस्' : 'View Required Documents'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'vital' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">
                {lang === 'ne'
                  ? 'जन्म, विवाह, मृत्यु, सम्बन्धविच्छेद वा बसाइँसराइ दर्ता समय छान्नुहोस् (क्र.सं. १–५):'
                  : 'Select registration timing for Birth, Marriage, Divorce, Death, or Migration (S.N. 1–5):'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'within', ne: 'घटना घटेको ३५ दिन भित्र', en: 'Within 35 days of event' },
                  { id: 'after', ne: '३५ दिन नाघेपछि', en: 'After 35 days' },
                  { id: 'migrate-out', ne: 'बसाइँसराइ गरी जाने', en: 'Migrating OUT of ward' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVitalDays(opt.id as 'within' | 'after' | 'migrate-out')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                      vitalDays === opt.id
                        ? 'border-[#9B1C1C] bg-[#9B1C1C]/5 text-[#1C1917] font-medium'
                        : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {lang === 'ne' ? opt.ne : opt.en}
                  </button>
                ))}
              </div>
              <p className="text-xs text-stone-500">
                {lang === 'ne'
                  ? 'सबै पञ्जिकरण सेवामा पहिले public.donidcr.gov.np बाट अनलाइन टोकन लिनुपर्छ।'
                  : 'All vital registrations require an online token from public.donidcr.gov.np beforehand.'}
              </p>
            </div>
            <div className="lg:col-span-4 bg-[#FAF8F4] border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs text-stone-500">
                  {lang === 'ne' ? 'लाग्ने दस्तुर' : 'Official Fee'}
                </span>
                <p className="font-mono text-3xl font-semibold text-[#9B1C1C] tabular-nums mt-1">
                  {vitalDays === 'within'
                    ? lang === 'ne'
                      ? 'निःशुल्क'
                      : 'Free (Rs. 0)'
                    : 'Rs. 50'}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {lang === 'ne' ? 'अधिकारी: स्थानीय पञ्जिकाधिकारी (वडा सचिव)' : 'Officer: Local Registrar (Ward Secretary)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSN(vitalDays === 'migrate-out' ? 3 : 1)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ne' ? 'कागजात सूची हेर्नुहोस्' : 'View Required Documents'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'utilities' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">
                {lang === 'ne'
                  ? 'जडान प्रकार र नक्सा पास अवस्था छान्नुहोस् (क्र.सं. ३० र ३१):'
                  : 'Select connection type and building map status (S.N. 30 & 31):'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { id: 'elec-pass', ne: 'विद्युत जडान (नक्सा पास भएको)', en: 'Electricity (With Naksa Pass)' },
                  { id: 'elec-nopass', ne: 'विद्युत जडान (नक्सा पास नभएको)', en: 'Electricity (Without Naksa Pass)' },
                  { id: 'water-pass', ne: 'धारा जडान (नक्सा पास भएको)', en: 'Water Tap (With Naksa Pass)' },
                  { id: 'water-nopass', ne: 'धारा जडान (नक्सा पास नभएको)', en: 'Water Tap (Without Naksa Pass)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setUtilityType(
                        opt.id as 'elec-pass' | 'elec-nopass' | 'water-pass' | 'water-nopass'
                      )
                    }
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                      utilityType === opt.id
                        ? 'border-[#9B1C1C] bg-[#9B1C1C]/5 text-[#1C1917] font-medium'
                        : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {lang === 'ne' ? opt.ne : opt.en}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 bg-[#FAF8F4] border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs text-stone-500">
                  {lang === 'ne' ? 'लाग्ने दस्तुर' : 'Official Fee'}
                </span>
                <p className="font-mono text-3xl font-semibold text-[#9B1C1C] tabular-nums mt-1">
                  {utilityType === 'elec-nopass'
                    ? 'Rs. 10,000'
                    : utilityType === 'water-nopass'
                    ? 'Rs. 5,000'
                    : 'Rs. 1,000'}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {lang === 'ne' ? 'समय: सोही दिन / सर्जमिन ५ दिन' : 'Time: Same day (5 days w/ inquiry)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSN(utilityType.startsWith('elec') ? 30 : 31)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ne' ? 'कागजात सूची हेर्नुहोस्' : 'View Required Documents'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'residence' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">
                {lang === 'ne'
                  ? 'अस्थायी बसोबास सिफारिसका लागि आवेदकको वर्ग छान्नुहोस् (क्र.सं. १२):'
                  : 'Select applicant category for Temporary Residence Recommendation (S.N. 12):'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'student', ne: 'विद्यार्थी', en: 'Student' },
                  { id: 'nepali', ne: 'स्वदेशी नागरिक', en: 'Nepali Citizen' },
                  { id: 'foreigner', ne: 'विदेशी नागरिक', en: 'Foreign National' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setResidenceType(opt.id as 'student' | 'nepali' | 'foreigner')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                      residenceType === opt.id
                        ? 'border-[#9B1C1C] bg-[#9B1C1C]/5 text-[#1C1917] font-medium'
                        : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {lang === 'ne' ? opt.ne : opt.en}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 bg-[#FAF8F4] border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-xs text-stone-500">
                  {lang === 'ne' ? 'लाग्ने दस्तुर' : 'Official Fee'}
                </span>
                <p className="font-mono text-3xl font-semibold text-[#9B1C1C] tabular-nums mt-1">
                  {residenceType === 'student'
                    ? 'Rs. 500'
                    : residenceType === 'nepali'
                    ? 'Rs. 2,000'
                    : 'Rs. 10,000'}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {lang === 'ne' ? 'समय: सोहि दिन (घरधनीको सनाखत सहित)' : 'Time: Same day (with homeowner verification)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSN(12)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ne' ? 'कागजात सूची हेर्नुहोस्' : 'View Required Documents'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
