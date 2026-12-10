import React from 'react';

interface HeaderProps {
  lang: 'en' | 'ne';
  onAskClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ lang, onAskClick }) => {
  return (
    <header className="no-print sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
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
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'सेवाहरू' : 'Services'}
          </a>
          <a
            href="#assistant"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'सहयोगी' : 'Ask Assistant'}
          </a>
          <a
            href="#calculator"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'शुल्क गणना' : 'Fee Estimator'}
          </a>
          <a
            href="/assets/aistudio/___-_________a2c1737e.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            {lang === 'ne' ? 'सक्कल बडापत्र' : 'Official PDF'}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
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
