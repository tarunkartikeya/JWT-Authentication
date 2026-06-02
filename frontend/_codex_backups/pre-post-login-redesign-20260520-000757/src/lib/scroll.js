import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance;

export function initSmoothScroll() {
  if (lenisInstance || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return lenisInstance;
  }

  lenisInstance = new Lenis({
    duration: 1.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });

  lenisInstance.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenisInstance?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return lenisInstance;
}

export function scrollTo(target) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target);
    return;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export { lenisInstance };
