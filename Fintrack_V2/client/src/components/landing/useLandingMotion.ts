'use client';

import { type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/** Lenis smooth scroll + GSAP scroll motion for the landing page. Everything is skipped under reduced motion. */
export function useLandingMotion(scope: RefObject<HTMLDivElement | null>) {
  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync.
      const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.09 });
      const raf = (time: number) => lenis.raf(time * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      const ease = 'expo.out';

      // ── Hero intro (waits for the app's 0.6s page loader) ──
      const h1 = SplitText.create('.fl-h1', { type: 'words' });
      gsap.timeline({ delay: 0.65, defaults: { ease, duration: 1.2 } })
        .from('.fl-pill-link', { y: 16, autoAlpha: 0, duration: 0.9 })
        .from(h1.words, { yPercent: 70, autoAlpha: 0, rotate: 2, stagger: 0.05 }, '<0.1')
        .from('.js-hero-fade', { y: 20, autoAlpha: 0, stagger: 0.08 }, '<0.35')
        .from('.js-hero-card', { y: 48, scale: 0.96, autoAlpha: 0, duration: 1.4 }, 0.2)
        .from('.js-ring circle', { attr: { 'stroke-dasharray': `0 ${2 * Math.PI * 54}` }, stagger: 0.07, duration: 1 }, 0.7)
        .from('.js-pillar', { x: -12, autoAlpha: 0, stagger: 0.05, duration: 0.8 }, 0.8)
        .from('.js-float-a', { y: -24, x: 24, autoAlpha: 0 }, 1.1)
        .from('.js-float-b', { y: 24, x: -24, autoAlpha: 0 }, 1.2)
        .from('.js-source', { y: 10, autoAlpha: 0, stagger: 0.04, duration: 0.8 }, 1.1);

      // Hero parallax: the card and floating notes drift apart as you leave the hero.
      const heroScroll = { trigger: '#top', start: 'top top', end: 'bottom top', scrub: 1 };
      gsap.to('.js-hero-card', { yPercent: -6, ease: 'none', scrollTrigger: heroScroll });
      // yPercent, not y: the intro already tweens y on these, and the two must not fight.
      gsap.to('.js-float-a', { yPercent: -70, ease: 'none', scrollTrigger: heroScroll });
      gsap.to('.js-float-b', { yPercent: 50, ease: 'none', scrollTrigger: heroScroll });

      // ── Section headings: words rise in once ──
      gsap.utils.toArray<HTMLElement>('.fl-h2').forEach((el) => {
        const split = SplitText.create(el, { type: 'words' });
        gsap.from(split.words, {
          yPercent: 60, autoAlpha: 0, stagger: 0.04, duration: 1, ease,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });

      // ── Cards and cells rise in batches ──
      gsap.set('.js-rise', { autoAlpha: 0, y: 36 });
      ScrollTrigger.batch('.js-rise', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1, ease, overwrite: true, clearProps: 'transform' }), // let CSS hover lift take over
      });

      // ── Counters ──
      gsap.utils.toArray<HTMLElement>('.js-count').forEach((el) => {
        gsap.from(el, {
          textContent: 0, snap: { textContent: 1 }, duration: 1.6, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        });
      });

      // ── Bars fill / grow ──
      gsap.utils.toArray<HTMLElement>('.fl-bar > div').forEach((el) => {
        gsap.from(el, { width: 0, duration: 1.4, ease, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      gsap.from('.fl-chart-col > div', {
        scaleY: 0, transformOrigin: '50% 100%', stagger: 0.05, duration: 1.1, ease,
        scrollTrigger: { trigger: '.fl-chart', start: 'top 80%', once: true },
      });

      // ── Closing panel opens up as it arrives ──
      gsap.from('.js-cta', {
        scale: 0.94, borderRadius: 56, ease: 'none',
        scrollTrigger: { trigger: '.js-cta', start: 'top bottom', end: 'top 35%', scrub: 1 },
      });

      // Web fonts change line widths; re-measure once they are in.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      };
    });
  }, { scope });
}
