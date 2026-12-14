import React, { useEffect, useState } from 'react';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const INTRO_SESSION_KEY = 'veyra_intro_seen';
const INTRO_VIDEO_URL =
  'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-winding-road-in-the-mountains-42802-large.mp4';
const INTRO_POSTER_URL =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1920&q=85';

export const IntroSplash: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (navigator.webdriver) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return !sessionStorage.getItem(INTRO_SESSION_KEY);
  });

  const dismiss = () => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      dismiss();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="veyra-intro-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: 'easeInOut' } }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#20231F] text-[#FAF9F6]"
          aria-label="VEYRA introduction"
        >
          {/* Animated Video Intro Background with Scenic Fallback */}
          <img
            src={INTRO_POSTER_URL}
            alt=""
            aria-hidden="true"
            className="animate-veyra-ken-burns absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <video
            autoPlay
            muted
            loop
            playsInline
            poster={INTRO_POSTER_URL}
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-65"
          >
            <source src={INTRO_VIDEO_URL} type="video/mp4" />
          </video>

          {/* Atmospheric dark olive-charcoal gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#20231F]/70 via-[#20231F]/50 to-[#20231F]/85" />

          {/* Center Brand & Logo Reveal */}
          <div className="relative z-10 flex max-w-xl flex-col items-center px-6 text-center">
            <motion.div
              initial={{ scale: 0.78, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-[#20231F]/80 shadow-2xl backdrop-blur-sm"
            >
              <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#C8D5B9]" />
              <Compass className="h-9 w-9 text-[#C8D5B9]" />
            </motion.div>

            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="mt-6"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#C8D5B9]">
                <Sparkles className="h-3 w-3" />
                Intelligent Travel Companion
              </span>

              <h1 className="mt-4 font-serif text-5xl font-semibold tracking-tight text-white sm:text-6xl">
                VEYRA
              </h1>
              <p className="mt-3 text-base text-[#FAF9F6]/85 sm:text-lg">
                Your Journey, Thoughtfully Planned.
              </p>
            </motion.div>

            {/* Progress bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="mt-8 w-56"
            >
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.8, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-[#C8D5B9]"
                />
              </div>
            </motion.div>

            <button
              type="button"
              onClick={dismiss}
              className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium text-[#FAF9F6] backdrop-blur-xs transition-colors hover:bg-white/20 cursor-pointer"
            >
              Skip Intro
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
