import React from 'react';

interface HeaderProps {
  lang: 'en' | 'ne';
  view: 'portal' | 'admin';
  onNavigateView: (view: 'portal' | 'admin', sectionId?: string) => void;
  onAskClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  view,
  onNavigateView,
  onAskClick,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateView('portal', 'top');
          }}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B1C1C] rounded"
        >
          {lang === 'ne' ? 'नागरिक बडापत्र' : 'Nagarik Badapatra'}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          <a
            href="#services"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('portal', 'services');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'सेवाहरू' : 'Services'}
          </a>
          <a
            href="#assistant"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('portal', 'assistant');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'सहयोगी' : 'Ask Assistant'}
          </a>
          <a
            href="#calculator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('portal', 'calculator');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'शुल्क गणना' : 'Fee Estimator'}
          </a>
          <button
            type="button"
            onClick={() => onNavigateView('admin')}
            className={`hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
              view === 'admin' ? 'text-[#9B1C1C] underline' : ''
            }`}
          >
            {lang === 'ne' ? 'व्यवस्थापन (CMS)' : 'Admin CMS'}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateView('admin')}
            className={`md:hidden text-xs font-medium whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
              view === 'admin'
                ? 'border-[#9B1C1C] text-[#9B1C1C] bg-[#9B1C1C]/5'
                : 'border-stone-300 text-stone-700 bg-white hover:border-stone-400'
            }`}
          >
            {lang === 'ne' ? 'CMS' : 'CMS Login'}
          </button>
          <button
            type="button"
            onClick={onAskClick}
            className="px-4 py-2 text-sm font-medium text-white bg-[#9B1C1C] hover:bg-[#7F1D1D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9B1C1C]"
          >
            {lang === 'ne' ? 'प्रश्न सोध्नुहोस्' : 'Ask Question'}
          </button>
        </div>
      </div>
    </header>
  );
};
