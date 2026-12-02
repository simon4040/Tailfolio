"use client";

/** Counts in-app page views so "Back" knows whether history.back() stays inside Tailfolio. */
let views = 0;
export const noteView = () => {
  views += 1;
};
export const hasInAppHistory = () => views > 1;
