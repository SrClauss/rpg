import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Swords,
  ShieldCheck,
  Map,
  Brain,
  Wand2,
  Users,
  User,
  Sparkles,
  ArrowRight,
  Play,
  Check,
  KeyRound,
  ChevronDown,
  MessageSquare,
  BookOpen,
  Compass,
  Coins,
  Globe,
  Calculator,
} from 'lucide-react';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import { useBillingStore } from '../stores/useBillingStore';
import type { Locale } from '../i18n/translations';

interface ShowcaseToken {
  src: string;
  name: string;
  role: Record<Locale, string>;
  ring: string;
}

const SIMULATOR_TOKENS: ShowcaseToken[] = [
  {
    src: '/assets/tokens/lotes/lote_01_tokens/human_female_paladin.webp',
    name: 'Valeria',
    role: { pt: 'Paladina', en: 'Paladin', es: 'Paladina' },
    ring: 'border-amber-400',
  },
  {
    src: '/assets/tokens/lotes/lote_05_tokens/mountain_dwarf_male_fighter_plate_armor.webp',
    name: 'Thorek',
    role: { pt: 'Guerreiro Anão', en: 'Dwarf Fighter', es: 'Guerrero Enano' },
    ring: 'border-sky-400',
  },
  {
    src: '/assets/tokens/lotes/lote_01_tokens/human_male_wizard.webp',
    name: 'Aldric',
    role: { pt: 'Mago', en: 'Wizard', es: 'Mago' },
    ring: 'border-indigo-400',
  },
];

export const LandingPage: React.FC = () => {
  const { locale, setLocale, jt } = useJourneyI18n();
  const { packs, subscriptions } = useBillingStore();
  const navigate = useNavigate();

  const [headerRoomCode, setHeaderRoomCode] = useState('');
  const [heroRoomCode, setHeroRoomCode] = useState('');
  const [navJoinOpen, setNavJoinOpen] = useState(false);
  const [journeyStep, setJourneyStep] = useState<0 | 1 | 2 | 3>(0);
  const [playStyle, setPlayStyle] = useState<'roleplay' | 'tactical'>('tactical');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!navJoinOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavJoinOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNavJoinOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [navJoinOpen]);

  const submitRoomCode = (rawCode: string) => {
    const cleaned = rawCode.trim().toUpperCase();
    if (!cleaned) return;
    setNavJoinOpen(false);
    navigate(`/join/${encodeURIComponent(cleaned)}`);
  };

  // Dynamic prices from useBillingStore catalog with safe fallback
  const lowestPackPrice =
    packs.length > 0
      ? `$${(Math.min(...packs.map((p) => p.price_usd_cents)) / 100).toFixed(2)}`
      : '$4.99';
  const proSub = subscriptions[0];
  const proPriceLabel = proSub
    ? `$${(proSub.price_usd_cents / 100).toFixed(2)}${locale === 'en' ? '/mo' : locale === 'es' ? '/mes' : '/mês'}`
    : jt('planProPrice');

  const journeySteps = [
    {
      label: jt('journeyStep1Label'),
      title: jt('journeyStep1Title'),
      desc: jt('journeyStep1Desc'),
      icon: Swords,
    },
    {
      label: jt('journeyStep2Label'),
      title: jt('journeyStep2Title'),
      desc: jt('journeyStep2Desc'),
      icon: Compass,
    },
    {
      label: jt('journeyStep3Label'),
      title: jt('journeyStep3Title'),
      desc: jt('journeyStep3Desc'),
      icon: MessageSquare,
    },
    {
      label: jt('journeyStep4Label'),
      title: jt('journeyStep4Title'),
      desc: jt('journeyStep4Desc'),
      icon: BookOpen,
    },
  ];

  const faqs = [
    { q: jt('faq1Q'), a: jt('faq1A') },
    { q: jt('faq2Q'), a: jt('faq2A') },
    { q: jt('faq3Q'), a: jt('faq3A') },
    { q: jt('faq4Q'), a: jt('faq4A') },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500/30">
      {/* Section 1 — Sticky Header */}
      <header className="sticky top-0 z-40 bg-slate-950/92 backdrop-blur-md border-b border-amber-900/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-amber-300 font-display font-bold text-base sm:text-lg tracking-wider shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
          >
            <Swords className="w-5 h-5 text-sky-400 shrink-0" />
            <span>{jt('brandName')}</span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-sm text-slate-200">
            <a href="#pains" className="hover:text-amber-300 transition-colors">{jt('navHowItWorks')}</a>
            <a href="#journey" className="hover:text-amber-300 transition-colors">{jt('navFeatures')}</a>
            <a href="#pricing" className="hover:text-amber-300 transition-colors">{jt('navPricing')}</a>
            <a href="#faq" className="hover:text-amber-300 transition-colors">{jt('navFaq')}</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-800">
              {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  aria-pressed={locale === loc}
                  onClick={() => setLocale(loc)}
                  className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                    locale === loc
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {/* Join Room Popover (Desktop/Tablet) */}
            <div ref={popoverRef} className="relative hidden md:block">
              <button
                type="button"
                aria-expanded={navJoinOpen}
                onClick={() => setNavJoinOpen((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 text-xs font-semibold border border-slate-700 cursor-pointer whitespace-nowrap transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                <span>{jt('navJoinRoom')}</span>
                <ChevronDown className={`w-3 h-3 text-slate-300 transition-transform ${navJoinOpen ? 'rotate-180' : ''}`} />
              </button>
              {navJoinOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitRoomCode(headerRoomCode);
                  }}
                  className="absolute right-0 mt-2 w-64 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl flex gap-2 z-50"
                >
                  <input
                    id="header-room-code"
                    name="headerRoomCode"
                    type="text"
                    aria-label={jt('roomCodePlaceholder')}
                    value={headerRoomCode}
                    onChange={(e) => setHeaderRoomCode(e.target.value.toUpperCase())}
                    maxLength={8}
                    placeholder={jt('roomCodePlaceholder')}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 uppercase tracking-widest focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    {jt('joinBtn')}
                  </button>
                </form>
              )}
            </div>

            <Link
              to="/login"
              className="px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-white whitespace-nowrap transition-colors"
            >
              {jt('navSignIn')}
            </Link>

            <Link
              to="/register"
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold whitespace-nowrap shadow-lg shadow-amber-950/50 transition-colors"
            >
              {jt('navStartFree')}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Section 2 — Dark Fantasy Hero */}
        <section className="relative overflow-hidden border-b border-amber-900/25">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(245,158,11,0.13),_transparent_50%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative">
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/70 border border-amber-600/50 text-amber-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{jt('heroBadge')}</span>
              </span>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
                {jt('heroTitle')}
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
                {jt('heroSubtitle')}
              </p>

              {/* Primary & Demo CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-sm sm:text-base shadow-xl shadow-amber-950/60 transition-all"
                >
                  <span>{jt('heroCtaPrimary')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/demo"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 font-semibold text-sm sm:text-base border border-slate-700 transition-all"
                >
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>{jt('heroCtaDemo')}</span>
                </Link>
              </div>
              <p className="text-xs text-slate-300">{jt('heroCtaPrimarySub')}</p>

              {/* Inline Room Code Entry */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitRoomCode(heroRoomCode);
                }}
                className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2.5"
              >
                <label htmlFor="hero-room-code" className="text-xs text-slate-300">
                  {jt('heroJoinPrompt')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="hero-room-code"
                    name="heroRoomCode"
                    type="text"
                    value={heroRoomCode}
                    onChange={(e) => setHeroRoomCode(e.target.value.toUpperCase())}
                    maxLength={8}
                    placeholder={jt('roomCodePlaceholder')}
                    className="w-36 sm:w-40 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 uppercase tracking-widest focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {jt('joinBtn')}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Atmospheric Tactical Tabletop Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-slate-900 border border-amber-700/40 shadow-2xl shadow-black/70 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 gap-2">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="font-mono text-[11px] text-amber-300/90 truncate">
                    loreia.fun/app/campaign/crypt-01
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-bold shrink-0">
                    60 FPS
                  </span>
                </div>

                {/* Dungeon Stone Grid + SVG A* Detour Path + Real Cropped Tokens */}
                <div className="p-4 sm:p-5 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/20 space-y-4">
                  <div className="relative h-64 sm:h-72 rounded-xl border border-slate-700/80 bg-[radial-gradient(circle_at_30%_70%,rgba(56,189,248,0.12),transparent_45%),radial-gradient(circle_at_80%_20%,rgba(244,63,94,0.12),transparent_40%),linear-gradient(to_right,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:100%_100%,100%_100%,32px_32px,32px_32px] overflow-hidden">
                    {/* SVG A* Curved Detour Path around the Stone Pillar */}
                    <svg
                      viewBox="0 0 400 240"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 78 182 Q 125 65 205 62 T 316 66"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                        strokeDasharray="6 5"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                      <circle cx="316" cy="66" r="5" fill="#38bdf8" opacity="0.9" />
                    </svg>

                    {/* Detour Ruler Badge — safely anchored top-left, zero collision on 390px */}
                    <div className="absolute left-3 top-3 px-2.5 py-1 rounded-full bg-slate-950/90 border border-sky-500/60 text-[10px] sm:text-[11px] text-sky-200 font-mono shadow-md">
                      {jt('heroDetourLabel')}
                    </div>

                    {/* Stone Pillar Obstacle */}
                    <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 px-3 py-2.5 rounded-lg bg-gradient-to-b from-stone-700 to-stone-900 border border-amber-600/50 shadow-xl text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200 whitespace-nowrap">
                        {jt('heroObstacleLabel')}
                      </span>
                    </div>

                    {/* Hero Token 1 (Paladin) */}
                    <div className="absolute left-4 sm:left-8 bottom-4 flex flex-col items-center">
                      <img
                        src="/assets/tokens/lotes/lote_01_tokens/human_female_paladin.webp"
                        alt="Valeria"
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-emerald-400 shadow-lg shadow-emerald-500/20 bg-slate-950"
                      />
                      <span className="mt-1 px-2 py-0.5 rounded bg-slate-950/95 text-[10px] text-emerald-300 font-mono border border-slate-700 whitespace-nowrap">
                        {jt('heroStatHp')} 38/38 · {jt('heroStatAc')} 18
                      </span>
                    </div>

                    {/* Hero Token 2 (Wizard) */}
                    <div className="hidden sm:flex absolute left-32 bottom-16 flex-col items-center">
                      <img
                        src="/assets/tokens/lotes/lote_01_tokens/human_male_wizard.webp"
                        alt="Aldric"
                        className="w-11 h-11 rounded-full object-cover border-2 border-sky-400 shadow-lg shadow-sky-500/20 bg-slate-950"
                      />
                      <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-950/95 text-[10px] text-sky-200 font-mono border border-slate-700 whitespace-nowrap">
                        {jt('heroStatHp')} 24/24 · {jt('heroStatAc')} 14
                      </span>
                    </div>

                    {/* Enemy Token (Drow Warlock) */}
                    <div className="absolute right-4 sm:right-8 top-4 flex flex-col items-center">
                      <img
                        src="/assets/tokens/lotes/lote_05_tokens/drow_female_warlock_leather_armor.webp"
                        alt="Vespera"
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-rose-400 shadow-lg shadow-rose-500/25 bg-slate-950"
                      />
                      <span className="mt-1 px-2 py-0.5 rounded bg-slate-950/95 text-[10px] text-rose-300 font-mono border border-slate-700 whitespace-nowrap">
                        {jt('heroDrowLabel')}
                      </span>
                    </div>
                  </div>

                  {/* Três Vias Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-sky-950/60 border border-sky-700/60 text-sky-100">
                      <div className="font-bold text-sky-300 mb-0.5">{jt('heroPathTacticalTitle')}</div>
                      <div className="text-slate-200 truncate">{jt('heroPathTacticalDesc')}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-purple-950/60 border border-purple-700/60 text-purple-100">
                      <div className="font-bold text-purple-300 mb-0.5">{jt('heroPathNarrativeTitle')}</div>
                      <div className="text-slate-200 truncate">{jt('heroPathNarrativeDesc')}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-100">
                      <div className="font-bold text-amber-300 mb-0.5">{jt('heroPathWildcardTitle')}</div>
                      <div className="text-slate-200 truncate">{jt('heroPathWildcardDesc')}</div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-300 gap-2">
                  <span className="truncate">{jt('heroPreviewCaption')}</span>
                  <Link to="/demo" className="text-amber-300 hover:text-amber-200 font-semibold shrink-0 whitespace-nowrap">
                    {jt('heroCtaDemo')} →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3 — The 3 Real Pains Killing Tabletop RPGs */}
        <section id="pains" className="scroll-mt-20 bg-slate-900/45 border-b border-slate-800/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight">
                {jt('problemTitle')}
              </h2>
              <p className="mt-3 text-slate-300 text-sm sm:text-base">{jt('problemSubtitle')}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-950/90 border border-rose-800/50 space-y-3 shadow-lg">
                <div className="w-11 h-11 rounded-xl bg-rose-950/70 border border-rose-700/60 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-rose-400" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">{jt('problem1Title')}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{jt('problem1Desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-950/90 border border-amber-700/50 space-y-3 shadow-lg">
                <div className="w-11 h-11 rounded-xl bg-amber-950/70 border border-amber-600/60 flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-amber-400" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">{jt('problem2Title')}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{jt('problem2Desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-gradient-to-br from-sky-950/60 via-slate-950 to-emerald-950/40 border border-sky-600/60 space-y-3 shadow-lg">
                <div className="w-11 h-11 rounded-xl bg-sky-950/80 border border-sky-500/60 flex items-center justify-center">
                  <Globe className="w-5 h-5 text-sky-300" />
                </div>
                <h3 className="font-display text-lg font-bold text-sky-200">{jt('problem3Title')}</h3>
                <p className="text-sm text-slate-200 leading-relaxed">{jt('problem3Desc')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4 — Interactive Journey Simulation (Balanced Height) */}
        <section id="journey" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{jt('journeyTitle')}</h2>
            <p className="mt-2 text-slate-300">{jt('journeySubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Step Tabs */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              {journeySteps.map((step, idx) => {
                const active = journeyStep === idx;
                const Icon = step.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setJourneyStep(idx as 0 | 1 | 2 | 3)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                      active
                        ? 'bg-gradient-to-r from-amber-950/40 to-sky-950/50 border-amber-500/70 shadow-lg shadow-amber-950/30'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl border shrink-0 ${
                        active
                          ? 'bg-amber-950/70 border-amber-500/60 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">{step.label}</div>
                      <h3 className="font-bold text-white text-base mt-0.5">{step.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{step.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive Simulation Stage — full height match, rich visual content */}
            <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between gap-6 shadow-xl">
              {journeyStep === 0 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPlayStyle('roleplay')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        playStyle === 'roleplay'
                          ? 'bg-purple-600 border-purple-400 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {jt('journeyModeRoleplayLabel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayStyle('tactical')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        playStyle === 'tactical'
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {jt('journeyModeTacticalLabel')}
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-lg font-bold text-white">
                        {playStyle === 'roleplay' ? jt('journeyModeRoleplayLabel') : jt('journeyModeTacticalLabel')}
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[11px] font-semibold text-amber-300">
                        SRD 5.1
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {playStyle === 'roleplay' ? jt('journeyModeRoleplaySummary') : jt('journeyModeTacticalSummary')}
                    </p>
                    <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 pt-1">
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{playStyle === 'roleplay' ? jt('journeyModeRoleplayBullet1') : jt('journeyModeTacticalBullet1')}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{playStyle === 'roleplay' ? jt('journeyModeRoleplayBullet2') : jt('journeyModeTacticalBullet2')}</span>
                      </li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {SIMULATOR_TOKENS.map((tok) => (
                      <div key={tok.src} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
                        <img src={tok.src} alt={tok.name} className={`w-10 h-10 rounded-full object-cover border ${tok.ring} shrink-0`} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{tok.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{tok.role[locale]}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {journeyStep === 1 && (
                <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">{jt('journeyStep2Label')}</span>
                    <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-200 border border-purple-700 text-[10px] font-semibold">SRD 5.1</span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-white">{jt('journeyStep2Title')}</h4>
                  <p className="text-sm text-slate-200 leading-relaxed">{jt('journeyStep2Desc')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">
                      <strong className="text-sky-300 block mb-1">{jt('journeyWorldName1')}</strong>
                      {jt('journeyWorldCard1')}
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">
                      <strong className="text-rose-300 block mb-1">{jt('journeyWorldName2')}</strong>
                      {jt('journeyWorldCard2')}
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">
                      <strong className="text-emerald-300 block mb-1">{jt('journeyWorldName3')}</strong>
                      {jt('journeyWorldCard3')}
                    </div>
                  </div>
                </div>
              )}

              {journeyStep === 2 && (
                <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">{jt('journeyStep3Label')}</span>
                    <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-200 border border-emerald-700 text-[10px] font-bold">
                      {jt('zeroTokens')}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-white">{jt('journeyStep3Title')}</h4>
                  <p className="text-sm text-slate-200 leading-relaxed">{jt('journeyStep3Desc')}</p>
                  <div className="space-y-3 rounded-xl bg-slate-900 border border-slate-800 p-4 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src="/assets/tokens/lotes/lote_01_tokens/human_female_paladin.webp"
                        alt="Valeria"
                        className="w-8 h-8 rounded-full border border-amber-400 shrink-0"
                      />
                      <div className="text-slate-200">
                        <strong className="text-sky-300">Valeria:</strong> {jt('journeyChatLine1')}{' '}
                        <span className="text-emerald-300 font-bold font-mono">19</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <img
                        src="/assets/tokens/lotes/lote_05_tokens/mountain_dwarf_male_fighter_plate_armor.webp"
                        alt="Thorek"
                        className="w-8 h-8 rounded-full border border-sky-400 shrink-0"
                      />
                      <div className="text-slate-200">
                        <strong className="text-amber-300">Thorek:</strong> {jt('journeyChatLine2')}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {journeyStep === 3 && (
                <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-300">{jt('journeyStep4Label')}</span>
                    <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-700 text-[10px] font-bold">
                      {jt('journeyActBadge')}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-white">{jt('journeyStep4Title')}</h4>
                  <p className="text-sm text-slate-200 leading-relaxed">{jt('journeyStep4Desc')}</p>
                  <div className="space-y-3 pt-1">
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full w-2/3 bg-gradient-to-r from-sky-500 via-amber-400 to-emerald-400 rounded-full" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">{jt('journeyAct1')}</div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-amber-700/60 text-amber-200 font-semibold">{jt('journeyAct2')}</div>
                      <div className="p-3 rounded-xl bg-sky-950/60 border border-sky-600/70 text-sky-200 font-bold">{jt('journeyAct3')}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <Link
                  to="/demo"
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-300 hover:text-sky-200"
                >
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>{jt('heroCtaDemo')}</span>
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
                >
                  <span>{jt('heroCtaPrimary')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5 — 4 Pillars */}
        <section id="pillars" className="scroll-mt-20 bg-slate-900/40 border-y border-slate-800/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-10">
              {jt('pillarsTitle')}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { icon: ShieldCheck, color: 'text-emerald-400', title: jt('pillar1Title'), desc: jt('pillar1Desc') },
                { icon: Map, color: 'text-sky-400', title: jt('pillar2Title'), desc: jt('pillar2Desc') },
                { icon: Brain, color: 'text-purple-400', title: jt('pillar3Title'), desc: jt('pillar3Desc') },
                { icon: Wand2, color: 'text-amber-400', title: jt('pillar4Title'), desc: jt('pillar4Desc') },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex gap-4 items-start"
                >
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
                    <item.icon className={`w-6 h-6 ${item.color}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1.5">{item.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7 — Personas */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            {jt('personasTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: User, title: jt('persona1Title'), desc: jt('persona1Desc') },
              { icon: Users, title: jt('persona2Title'), desc: jt('persona2Desc') },
              { icon: Sparkles, title: jt('persona3Title'), desc: jt('persona3Desc') },
            ].map((p, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <p.icon className="w-6 h-6 text-amber-400" />
                <h3 className="text-lg font-bold text-white">{p.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 8 — Token Transparency & Dynamic Pricing */}
        <section id="pricing" className="scroll-mt-20 bg-slate-900/40 border-y border-slate-800/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{jt('pricingTitle')}</h2>
              <div className="max-w-3xl mx-auto p-4 rounded-xl bg-emerald-950/50 border border-emerald-700/60 text-sm text-emerald-100">
                {jt('pricingZeroBanner')}
              </div>
            </div>

            {/* Token Transparency Table — Mobile-proof badges */}
            <div className="max-w-4xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-lg">
              <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center gap-2 text-sm font-bold text-white">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{jt('transparencyTitle')}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-950/60 text-slate-300 border-b border-slate-800">
                    <tr>
                      <th className="px-4 sm:px-5 py-3 font-semibold">{jt('transparencyColAction')}</th>
                      <th className="px-4 sm:px-5 py-3 font-semibold whitespace-nowrap">{jt('transparencyColCost')}</th>
                      <th className="px-4 sm:px-5 py-3 font-semibold">{jt('transparencyColDetail')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    <tr>
                      <td className="px-4 sm:px-5 py-3 font-medium">{jt('transRow1Action')}</td>
                      <td className="px-4 sm:px-5 py-3">
                        <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold text-xs">
                          {jt('zeroTokens')}
                        </span>
                      </td>
                      <td className="px-4 sm:px-5 py-3 text-slate-300">{jt('transRow1Detail')}</td>
                    </tr>
                    <tr>
                      <td className="px-4 sm:px-5 py-3 font-medium">{jt('transRow2Action')}</td>
                      <td className="px-4 sm:px-5 py-3">
                        <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold text-xs">
                          {jt('zeroTokens')}
                        </span>
                      </td>
                      <td className="px-4 sm:px-5 py-3 text-slate-300">{jt('transRow2Detail')}</td>
                    </tr>
                    <tr>
                      <td className="px-4 sm:px-5 py-3 font-medium">{jt('transRow3Action')}</td>
                      <td className="px-4 sm:px-5 py-3">
                        <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold text-xs">
                          {jt('zeroTokens')}
                        </span>
                      </td>
                      <td className="px-4 sm:px-5 py-3 text-slate-300">{jt('transRow3Detail')}</td>
                    </tr>
                    <tr>
                      <td className="px-4 sm:px-5 py-3 font-medium">{jt('transRow4Action')}</td>
                      <td className="px-4 sm:px-5 py-3">
                        <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-700 font-bold text-xs">
                          {jt('transRow4Cost')}
                        </span>
                      </td>
                      <td className="px-4 sm:px-5 py-3 text-slate-300">{jt('transRow4Detail')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Plans — Distinct CTAs & Dynamic Catalog Pricing */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Free */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">{jt('planFreeName')}</h3>
                  <div className="text-3xl font-extrabold text-sky-400 mt-2 mb-5">{jt('planFreePrice')}</div>
                  <ul className="space-y-2.5 text-sm text-slate-200">
                    {[jt('planFreeFeat1'), jt('planFreeFeat2'), jt('planFreeFeat3'), jt('planFreeFeat4')].map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className="mt-6 block text-center py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition-colors"
                >
                  {jt('navStartFree')}
                </Link>
              </div>

              {/* Packs */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-amber-600/60 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-amber-300">{jt('planPacksName')}</h3>
                  <div className="text-3xl font-extrabold text-white mt-2 mb-5">
                    {locale === 'en' ? `From ${lowestPackPrice}` : locale === 'es' ? `Desde ${lowestPackPrice}` : `A partir de ${lowestPackPrice}`}
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-200">
                    {[jt('planPacksFeat1'), jt('planPacksFeat2'), jt('planPacksFeat3'), jt('planPacksFeat4')].map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register?next=/app/billing"
                  className="mt-6 block text-center py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition-colors"
                >
                  {jt('planPacksCta')}
                </Link>
              </div>

              {/* Pro */}
              <div className="relative p-6 rounded-2xl bg-gradient-to-b from-purple-950/70 to-slate-900 border border-purple-500/70 flex flex-col justify-between shadow-xl shadow-purple-950/30">
                <span className="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-purple-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow">
                  {jt('planProPopularBadge')}
                </span>
                <div>
                  <h3 className="text-lg font-bold text-purple-200">{jt('planProName')}</h3>
                  <div className="text-3xl font-extrabold text-white mt-2 mb-5">{proPriceLabel}</div>
                  <ul className="space-y-2.5 text-sm text-slate-100">
                    {[jt('planProFeat1'), jt('planProFeat2'), jt('planProFeat3'), jt('planProFeat4')].map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register?next=/app/billing"
                  className="mt-6 block text-center py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-colors"
                >
                  {jt('planProCta')}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 9 — Interactive FAQ Accordion & Final CTA */}
        <section id="faq" className="scroll-mt-20 max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center">{jt('faqTitle')}</h2>
          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={idx} className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-bold text-white hover:bg-slate-800/50 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-300 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div id={panelId} className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-12 p-8 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-sky-950/60 border border-amber-600/40 text-center space-y-4">
            <h3 className="font-display text-2xl font-extrabold text-white">{jt('finalCtaTitle')}</h3>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition-colors"
            >
              <span>{jt('finalCtaBtn')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 py-8 px-4 text-center text-xs text-slate-400 space-y-2">
        <div className="font-display font-bold text-amber-300 tracking-wider">{jt('brandName')} · loreia.fun</div>
        <p className="max-w-2xl mx-auto">{jt('footerSrdNotice')}</p>
      </footer>
    </div>
  );
};
