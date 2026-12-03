"use client";

import { useEffect } from "react";

const REVEAL_SELECTOR = "[data-reveal]";

export function MotionObserver() {
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }

    const root = document.documentElement;
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.12 }
    );

    function observe(element: Element) {
      if (observed.has(element) || element.classList.contains("is-visible")) {
        return;
      }

      observed.add(element);
      observer.observe(element);
    }

    document.querySelectorAll(REVEAL_SELECTOR).forEach(observe);
    root.classList.add("motion-ready");

    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches(REVEAL_SELECTOR)) observe(node);
          node.querySelectorAll(REVEAL_SELECTOR).forEach(observe);
        });
      });
    });

    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      root.classList.remove("motion-ready");
    };
  }, []);

  return null;
}
