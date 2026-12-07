import React from "react";
import { AbsoluteFill } from "remotion";

/**
 * Safe area of the 1080x1920 video (owner 2026-12-07: "المسافة الآمنة ... الفيديو متاكل منه في كل الفقرات و في كل المنصات").
 * TikTok, Reels, Facebook and Shorts cover the top (tabs, search), the bottom (name, caption, music)
 * and one side (like / comment / share buttons: right in English, left in Arabic), so text and boxes stay inside:
 *   top 230 px, bottom 400 px, 100 px on each side.
 */
export const SAFE = { top: 230, bottom: 400, side: 100 } as const;
export const SAFE_WIDTH = 1080 - SAFE.side * 2;

/** Red bands over the covered parts, only when the props ask for it (to check a layout; never in real videos). */
export const SafeZoneGuide: React.FC<{ show?: boolean }> = ({ show }) => {
  if (!show) return null;
  const band = "rgba(255,0,0,0.35)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: SAFE.top, background: band }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: SAFE.bottom, background: band }} />
      <div style={{ position: "absolute", top: SAFE.top, bottom: SAFE.bottom, left: 0, width: SAFE.side, background: band }} />
      <div style={{ position: "absolute", top: SAFE.top, bottom: SAFE.bottom, right: 0, width: SAFE.side, background: band }} />
    </AbsoluteFill>
  );
};
