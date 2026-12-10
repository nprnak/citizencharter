import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Search,
  X,
  ArrowRight,
  ExternalLink,
  FileText,
  CheckCircle2,
  Landmark,
  Settings,
} from 'lucide-react';
import {
  CHARTER_SERVICES,
  CATEGORIES,
  CharterService,
  CategoryMeta,
  ServiceCategory,
} from './data/charterServices';
import { Header } from './components/Header';
import { AskAssistant } from './components/AskAssistant';
import { FeeEstimator } from './components/FeeEstimator';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { AdminCms } from './components/AdminCms';

const HERO_IMAGE_PATH = '/src/assets/images/kathmandu_civic_hall_1796917897743.jpg';

function isCmsRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return /^\/(cms|admin|login)\/?$/.test(path) || hash === '#cms' || hash === '#admin';
}

export default function App() {
  const [lang, setLang] = useState<'en' | 'ne'>('en');
  const [view, setView] = useState<'portal' | 'admin'>(() =>
    isCmsRoute() ? 'admin' : 'portal'
  );
  const [services, setServices] = useState<CharterService[]>(CHARTER_SERVICES);
  const [categories, setCategories] = useState<CategoryMeta[]>(CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ServiceCategory | 'all'>('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [selectedService, setSelectedService] = useState<CharterService | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const assistantInputRef = useRef<HTMLInputElement | null>(null);
  const servicesSectionRef = useRef<HTMLElement | null>(null);

  const fetchLiveCharter = useCallback(async () => {
    try {
      const res = await fetch('/api/services');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.services)) {
        setServices(data.services);
      }
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
    } catch {
      // Keep initial dataset on transient network hiccup
    }
  }, []);

  useEffect(() => {
    fetchLiveCharter();
  }, [fetchLiveCharter]);

  useEffect(() => {
    const onPopState = () => {
      setView(isCmsRoute() ? 'admin' : 'portal');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const freeCount = useMemo(
    () => services.filter((s) => s.isFree).length,
    [services]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((service) => {
      if (activeCategory !== 'all' && service.category !== activeCategory) {
        return false;
      }
      if (freeOnly && !service.isFree) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        String(service.sn),
        service.titleNe,
        service.titleEn,
        service.summaryNe,
        service.summaryEn,
        service.feeNe,
        service.feeEn,
        service.officerNe,
        service.officerEn,
        ...service.documentsNe,
        ...service.documentsEn,
        ...service.keywords,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [services, searchQuery, activeCategory, freeOnly]);

  const handleNavigateView = (nextView: 'portal' | 'admin', sectionId?: string) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      const targetUrl = nextView === 'admin' ? '/cms' : sectionId && sectionId !== 'top' ? `/#${sectionId}` : '/';
      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
    }
    if (nextView === 'portal' && sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAskNavClick = () => {
    setView('portal');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/#assistant');
    }
    setTimeout(() => {
      const el = document.getElementById('assistant');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => {
        assistantInputRef.current?.focus();
      }, 280);
    }, 60);
  };

  const quickShortcuts = [
    { sn: 1, en: 'Birth Registration', ne: 'जन्म दर्ता' },
    { sn: 14, en: 'Citizenship Rec', ne: 'नागरिकता सिफारिस' },
    { sn: 18, en: 'Ghar Kayam', ne: 'घर कायम' },
    { sn: 63, en: 'Char Killa', ne: 'चार किल्ला' },
    { sn: 30, en: 'Electricity Meter', ne: 'विद्युत जडान' },
    { sn: 39, en: 'Business Reg', ne: 'व्यवसाय दर्ता' },
  ];

  const openServiceBySN = (sn: number) => {
    const found = services.find((s) => s.sn === sn);
    if (found) setSelectedService(found);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1917]">
      <Header
        lang={lang}
        view={view}
        onNavigateView={handleNavigateView}
        onAskClick={handleAskNavClick}
      />

      <main className="flex-1">
        {view === 'admin' ? (
          <AdminCms
            lang={lang}
            onBackToPortal={() => handleNavigateView('portal', 'top')}
            onDataMutated={fetchLiveCharter}
          />
        ) : (
          <>
            {/* Hero Split */}
            <section className="no-print max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Copy & Instant Search */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <p className="text-xs font-medium text-stone-500">
                        {lang === 'ne'
                          ? 'काठमाडौँ महानगरपालिका · वडा कार्यालय नागरिक बडापत्र'
                          : 'Kathmandu Metropolitan City · Ward Office Citizen Charter'}
                      </p>

                      {/* Bilingual Switch */}
                      <div
                        role="group"
                        aria-label="Language switch"
                        className="inline-flex items-center p-1 bg-[#EFECE5] rounded-lg border border-stone-200"
                      >
                        <button
                          type="button"
                          onClick={() => setLang('en')}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            lang === 'en'
                              ? 'bg-white text-[#1C1917] shadow-sm'
                              : 'text-stone-600 hover:text-[#1C1917]'
                          }`}
                        >
                          English
                        </button>
                        <button
                          type="button"
                          onClick={() => setLang('ne')}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            lang === 'ne'
                              ? 'bg-white text-[#1C1917] shadow-sm'
                              : 'text-stone-600 hover:text-[#1C1917]'
                          }`}
                        >
                          नेपाली
                        </button>
                      </div>
                    </div>

                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#1C1917] leading-[1.15] text-balance">
                      {lang === 'ne'
                        ? 'वडा कार्यालयका सेवा, कागजात र शुल्क तुरुन्तै थाहा पाउनुहोस्।'
                        : 'Find ward documents, fees, and timelines in seconds.'}
                    </h1>

                    <p className="text-base text-stone-600 leading-relaxed max-w-2xl">
                      {lang === 'ne'
                        ? `काठमाडौँ महानगरपालिकाको वडा कार्यालयबाट प्रवाह हुने ${services.length} वटै सेवाहरूको आधिकारिक विवरण, आवश्यक कागजात र लाग्ने समय सरल रूपमा हेर्नुहोस्।`
                        : `Browse all ${services.length} official Kathmandu Metropolitan City Ward Office services—complete with bilingual document checklists, exact fee calculators, and instant helpdesk answers.`}
                    </p>
                  </div>

                  {/* Instant Search Input */}
                  <div className="space-y-3">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        servicesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="relative"
                    >
                      <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label={
                          lang === 'ne' ? 'सेवा वा कागजात खोज्नुहोस्' : 'Search services or documents'
                        }
                        placeholder={
                          lang === 'ne'
                            ? 'सेवा खोज्नुहोस् (जस्तै: जन्म दर्ता, चार किल्ला, नागरिकता, कर...)'
                            : 'Search services (e.g. birth, ghar kayam, lalpurja, nagarikta, tax...)'
                        }
                        className="w-full pl-12 pr-12 py-3.5 bg-white border border-stone-300 rounded-xl text-sm sm:text-base text-[#1C1917] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label={lang === 'ne' ? 'खोज मेटाउनुहोस्' : 'Clear search'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-[#1C1917] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </form>

                    {/* Quick-Jump Shortcuts */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-stone-500 mr-1">
                        {lang === 'ne' ? 'लोकप्रिय सेवा:' : 'Quick access:'}
                      </span>
                      {quickShortcuts.map((item) => (
                        <button
                          key={item.sn}
                          type="button"
                          onClick={() => openServiceBySN(item.sn)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 bg-white text-stone-700 hover:border-[#9B1C1C] hover:text-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {lang === 'ne' ? item.ne : item.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Architectural Media Panel */}
                <div className="lg:col-span-5 flex">
                  <div className="relative w-full min-h-[260px] lg:min-h-full rounded-2xl overflow-hidden border border-stone-200 bg-[#EFECE5]">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_IMAGE_PATH}
                        alt="Kathmandu Metropolitan City heritage brick and timber civic courtyard"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EFE6] to-[#E5DFD2]">
                        <Landmark className="w-12 h-12 text-[#9B1C1C] mb-3" />
                        <p className="font-display text-lg font-semibold text-[#1C1917]">
                          {lang === 'ne' ? 'काठमाडौँ महानगरपालिका' : 'Kathmandu Metropolitan City'}
                        </p>
                        <p className="text-xs text-stone-600 mt-1">
                          {lang === 'ne' ? 'नागरिक बडापत्र सेवा केन्द्र' : 'Ward Citizen Charter Portal'}
                        </p>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 text-white">
                      <p className="text-xs text-stone-200 font-mono tabular-nums">
                        {lang === 'ne' ? 'वडा कार्यालय सेवा विवरण · क्र.सं. १–६३' : 'Ward Office Service Desk · S.N. 01–63'}
                      </p>
                      <p className="text-sm font-medium mt-0.5">
                        {lang === 'ne'
                          ? 'नागरिकमैत्री छिटो र पारदर्शी वडा सेवा'
                          : 'Fast, transparent citizen service guidelines'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-Column Operational Utility Strip */}
              <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y lg:divide-y-0 divide-x divide-stone-200">
                <div className="p-4">
                  <p className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                    {services.length}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {lang === 'ne' ? 'कुल वडा सेवाहरू (क्र.सं. १–६३)' : 'Official Ward Services (S.N. 1–63)'}
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                    {freeCount}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {lang === 'ne' ? 'निःशुल्क / ३५ दिने छुट सेवाहरू' : 'Free or 35-Day Fee-Exempt Services'}
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-xl font-semibold text-[#1C1917]">
                    {lang === 'ne' ? 'सोहि दिन' : 'Same Day'}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {lang === 'ne' ? 'अधिकांश प्रमाणित र सिफारिस सेवा' : 'Standard turnaround (3–5d w/ field visit)'}
                  </p>
                </div>
                <div className="p-4">
                  <a
                    href="https://public.donidcr.gov.np"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 font-mono text-sm sm:text-base font-semibold text-[#9B1C1C] hover:underline underline-offset-4"
                  >
                    <span>public.donidcr.gov.np</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <p className="text-xs text-stone-500 mt-1">
                    {lang === 'ne' ? 'पञ्जिकरण अनलाइन टोकन पोर्टल' : 'Online Vital Registration Token'}
                  </p>
                </div>
              </div>
            </section>

            {/* Friendly Gemini Q&A Helpdesk */}
            <AskAssistant
              lang={lang}
              inputRef={assistantInputRef}
              onSelectService={(svc) => setSelectedService(svc)}
            />

            {/* Complete Service Directory */}
            <section
              id="services"
              ref={servicesSectionRef}
              aria-labelledby="directory-heading"
              className="no-print max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-stone-200 space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#9B1C1C]">
                    {lang === 'ne' ? 'सम्पूर्ण सेवा निर्देशिका' : 'Complete Service Directory'}
                  </p>
                  <h2
                    id="directory-heading"
                    className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1"
                  >
                    {lang === 'ne'
                      ? 'वडा कार्यालयबाट प्रवाह हुने सेवाहरू'
                      : 'All Kathmandu Ward Office Services'}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFreeOnly((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      freeOnly
                        ? 'bg-[#9B1C1C] border-[#9B1C1C] text-white'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ne' ? 'निःशुल्क सेवा मात्र' : 'Free Services Only'}
                    </span>
                  </button>
                  <span className="text-xs text-stone-500 font-mono tabular-nums">
                    {lang === 'ne'
                      ? `${filteredServices.length} सेवा देखाइएको`
                      : `Showing ${filteredServices.length} of ${services.length}`}
                  </span>
                </div>
              </div>

              {/* Category Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFECE5] rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-stone-600 hover:text-[#1C1917]'
                  }`}
                >
                  {lang === 'ne' ? `सबै सेवा (${services.length})` : `All Services (${services.length})`}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat.id
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-stone-600 hover:text-[#1C1917]'
                    }`}
                  >
                    {lang === 'ne' ? cat.labelNe : cat.labelEn}
                  </button>
                ))}
              </div>

              {/* Service Grid or Empty State */}
              {filteredServices.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
                  <p className="font-display text-lg font-semibold text-[#1C1917]">
                    {lang === 'ne'
                      ? 'तपाईंको खोजसँग मिल्ने सेवा फेला परेन'
                      : 'No matching ward services found'}
                  </p>
                  <p className="text-sm text-stone-500 max-w-md mx-auto">
                    {lang === 'ne'
                      ? 'अर्को शब्द राखेर खोज्नुहोस् वा माथिको नागरिक सहायता कक्षमा आफ्नो प्रश्न सोध्नुहोस्।'
                      : 'Try another keyword (like "birth", "tax", "lalpurja", or "citizenship"), or ask our Citizen Helpdesk above.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setFreeOnly(false);
                    }}
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-white hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    {lang === 'ne' ? 'सबै फिल्टर हटाउनुहोस्' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredServices.map((service) => {
                    const cat = categories.find((c) => c.id === service.category);
                    return (
                      <article
                        key={service.sn}
                        className="bg-white border border-stone-200 hover:border-stone-400 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-2">
                          {/* Unboxed Metadata Line (Zero Pill Discipline) */}
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-mono tabular-nums">
                            <span>S.N. {String(service.sn).padStart(2, '0')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">
                              {lang === 'ne' ? cat?.labelNe : cat?.labelEn}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">
                              {lang === 'ne' ? service.timeNe : service.timeEn}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display text-lg font-semibold text-[#1C1917] leading-snug">
                              {lang === 'ne' ? service.titleNe : service.titleEn}
                            </h3>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {lang === 'ne' ? service.titleEn : service.titleNe}
                            </p>
                          </div>

                          <p className="text-sm text-stone-600 leading-relaxed line-clamp-2">
                            {lang === 'ne' ? service.summaryNe : service.summaryEn}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#9B1C1C] truncate tabular-nums">
                              {lang === 'ne' ? service.feeNe : service.feeEn}
                            </p>
                            <p className="text-xs text-stone-500 truncate mt-0.5">
                              {lang === 'ne' ? service.officerNe : service.officerEn}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedService(service)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 bg-[#FAF8F4] text-[#1C1917] hover:bg-[#9B1C1C] hover:border-[#9B1C1C] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>{lang === 'ne' ? 'कागजात र विवरण' : 'Checklist'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Dedicated Fee Estimator Workbench */}
            <FeeEstimator
              lang={lang}
              services={services}
              onSelectService={(svc) => setSelectedService(svc)}
            />
          </>
        )}
      </main>

      {/* Clean Institutional Footer */}
      <footer className="no-print border-t border-stone-200 bg-[#F3EFE6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-600">
          <div className="space-y-1">
            <p className="font-semibold text-[#1C1917]">
              {lang === 'ne'
                ? 'काठमाडौँ महानगरपालिका — वडा कार्यालय नागरिक बडापत्र'
                : 'Kathmandu Metropolitan City — Ward Office Citizen Charter'}
            </p>
            <p>
              {lang === 'ne'
                ? 'क्र.सं. १ देखि ६३ सम्मका सेवाहरूको आधिकारिक बडापत्रमा आधारित (क्र.सं. ५९ मूल दस्तावेजमा नभएको)।'
                : 'Compiled directly from the official 63-page Kathmandu Ward Citizen Charter (S.N. 1–63; S.N. 59 is omitted in the source document).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigateView('admin')}
              className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#9B1C1C] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{lang === 'ne' ? 'CMS व्यवस्थापन' : 'Ward Admin CMS'}</span>
            </button>
            <a
              href="/assets/aistudio/___-_________a2c1737e.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#9B1C1C] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{lang === 'ne' ? 'सक्कल बडापत्र PDF' : 'View Source PDF'}</span>
            </a>
            <a
              href="https://public.donidcr.gov.np"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#9B1C1C] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <span>public.donidcr.gov.np</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </footer>

      {/* Interactive Service Detail & Document Checklist Drawer */}
      <ServiceDetailModal
        service={selectedService}
        lang={lang}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
}
