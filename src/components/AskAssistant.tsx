import React, { useState, useRef } from 'react';
import { Send, ArrowRight, AlertCircle, MessageSquareText, Lightbulb } from 'lucide-react';
import { CharterService } from '../data/charterServices';

interface AskAssistantProps {
  lang: 'en' | 'ne';
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectService: (service: CharterService) => void;
}

interface AssistantResult {
  answer: string;
  followUpTip: string;
  matchedServices: CharterService[];
}

const SAMPLE_QUESTIONS_EN = [
  'What documents do I need for newborn birth registration?',
  'How much is Char Killa fee for 4 Aana of land?',
  'I lost my citizenship card, how do I get a copy?',
  'What is needed for a new electricity meter recommendation?',
];

const SAMPLE_QUESTIONS_NE = [
  'जन्म दर्ता गर्न के के कागजात चाहिन्छ र कति शुल्क लाग्छ?',
  'घर कायम सिफारिस गर्न कति शुल्क र समय लाग्छ?',
  'अविवाहित प्रमाणित पत्र बनाउने प्रक्रिया के हो?',
  'बिजुली मिटर जडान सिफारिसको शुल्क कति हो?',
];

export const AskAssistant: React.FC<AskAssistantProps> = ({
  lang,
  inputRef,
  onSelectService,
}) => {
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveRef = inputRef || localInputRef;

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantResult | null>(null);

  const submitQuestion = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    setQuestion(trimmed);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, lang }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not process your question.');
      }

      setResult({
        answer: data.answer || '',
        followUpTip: data.followUpTip || '',
        matchedServices: Array.isArray(data.matchedServices) ? data.matchedServices : [],
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the helpdesk right now. Please try keyword search below.'
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const samples = lang === 'ne' ? SAMPLE_QUESTIONS_NE : SAMPLE_QUESTIONS_EN;

  return (
    <section
      id="assistant"
      aria-labelledby="assistant-heading"
      className="no-print max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-stone-200"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left intro column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#9B1C1C]">
            <MessageSquareText className="w-4 h-4" />
            <span>
              {lang === 'ne' ? 'नागरिक सहायता कक्ष' : 'Citizen Helpdesk'}
            </span>
          </div>
          <h2
            id="assistant-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight text-balance"
          >
            {lang === 'ne'
              ? 'तपाईंको प्रश्न सोध्नुहोस्, तुरुन्त जवाफ पाउनुहोस्'
              : 'Ask any question in plain Nepali or English'}
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            {lang === 'ne'
              ? 'कुन सेवा लिने वा के कागजात लैजाने भन्ने अन्योल भएमा सिधै आफ्नो प्रश्न लेख्नुहोस्। बडापत्रको आधिकारिक विवरणका आधारमा सरल जवाफ पाउनुहुनेछ।'
              : 'Not sure which ward form applies to your situation? Describe what you need in English, Nepali, or Romanized Nepali and get the exact fee, timeline, and document list.'}
          </p>
        </div>

        {/* Right interactive Q&A panel */}
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(question);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="citizen-question-input" className="sr-only">
              {lang === 'ne' ? 'आफ्नो प्रश्न लेख्नुहोस्' : 'Ask your question'}
            </label>
            <input
              ref={effectiveRef}
              id="citizen-question-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                lang === 'ne'
                  ? 'उदाहरण: मलाई घर कायम सिफारिस गर्न के के कागजात चाहिन्छ?'
                  : 'e.g. How much is Char Killa fee for 4 Aana? or "janma darta kasari garne?"'
              }
              className="flex-1 min-w-0 px-4 py-3 text-sm bg-[#FAF8F4] border border-stone-300 rounded-xl text-[#1C1917] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#9B1C1C] hover:bg-[#7F1D1D] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{loading ? (lang === 'ne' ? 'खोज्दैछ...' : 'Checking...') : (lang === 'ne' ? 'जवाफ हेर्नुहोस्' : 'Get Answer')}</span>
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Sample quick questions */}
          <div className="space-y-2">
            <p className="text-xs text-stone-500">
              {lang === 'ne' ? 'प्रायः सोधिने प्रश्नहरू:' : 'Common citizen questions:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {samples.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => submitQuestion(sample)}
                  className="text-left text-xs px-3 py-2 rounded-lg border border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-400 hover:text-[#1C1917] transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading && (
            <div className="pt-4 border-t border-stone-200 space-y-3 animate-pulse">
              <div className="h-4 bg-stone-200 rounded w-3/4" />
              <div className="h-4 bg-stone-200 rounded w-full" />
              <div className="h-4 bg-stone-200 rounded w-5/6" />
            </div>
          )}

          {/* Error state */}
          {error && !loading && (
            <div
              role="alert"
              className="pt-4 border-t border-stone-200 flex items-start gap-3 text-sm text-[#9B1C1C]"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {/* Answer state */}
          {result && !loading && (
            <div className="pt-5 border-t border-stone-200 space-y-5">
              <div className="text-sm sm:text-base text-[#1C1917] leading-relaxed whitespace-pre-line">
                {result.answer}
              </div>

              {result.followUpTip && (
                <div className="flex items-start gap-3 bg-[#F3EFE6] border border-stone-200 rounded-xl p-3.5 text-sm text-stone-800">
                  <Lightbulb className="w-4 h-4 text-[#9B1C1C] shrink-0 mt-0.5" />
                  <span>{result.followUpTip}</span>
                </div>
              )}

              {result.matchedServices.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-stone-500">
                    {lang === 'ne'
                      ? 'सम्बन्धित बडापत्र सेवाहरू (कागजात सूची हेर्न क्लिक गर्नुहोस्):'
                      : 'Referenced Charter Services (click to open document checklist):'}
                  </p>
                  <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl bg-[#FAF8F4]">
                    {result.matchedServices.map((svc) => (
                      <button
                        key={svc.sn}
                        type="button"
                        onClick={() => onSelectService(svc)}
                        className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 hover:bg-stone-100 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-stone-500 font-mono tabular-nums">
                            <span>S.N. {String(svc.sn).padStart(2, '0')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">
                              {lang === 'ne' ? svc.timeNe : svc.timeEn}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans font-medium text-[#9B1C1C]">
                              {lang === 'ne' ? svc.feeNe : svc.feeEn}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#1C1917] mt-0.5 truncate">
                            {lang === 'ne' ? svc.titleNe : svc.titleEn}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9B1C1C] whitespace-nowrap shrink-0">
                          <span>{lang === 'ne' ? 'सूची हेर्नुहोस्' : 'Checklist'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
