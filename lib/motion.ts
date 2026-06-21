import type { Variants, Transition } from "framer-motion";

export const exhaleEase: Transition["ease"] = [0.22, 0.61, 0.36, 1];

/** A gentle rise + fade — the house entrance. */
export const fadeRise: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: exhaleEase },
  },
};

/** Stagger children. Use staggerChildren ~0.6s for the Committee theater. */
export const staggerContainer = (stagger = 0.12, delay = 0): Variants => ({
  hidden: {},
  show: {
    transition: { staggerChildren: stagger, delayChildren: delay },
  },
});

/** The tab-close: a soft exhale — scale down, fade, collapse height. */
export const exhaleOut: Variants = {
  exit: {
    opacity: 0,
    scale: 0.96,
    height: 0,
    marginBottom: 0,
    transition: { duration: 0.6, ease: exhaleEase },
  },
};
