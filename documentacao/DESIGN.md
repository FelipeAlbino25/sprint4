---
name: Multi Courts
colors:
  surface: '#f9faf6'
  surface-dim: '#d9dad7'
  surface-bright: '#f9faf6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f0'
  surface-container: '#edeeea'
  surface-container-high: '#e7e9e5'
  surface-container-highest: '#e2e3df'
  on-surface: '#1a1c1a'
  on-surface-variant: '#404a3a'
  inverse-surface: '#2e312f'
  inverse-on-surface: '#f0f1ed'
  outline: '#707a68'
  outline-variant: '#bfcab5'
  surface-tint: '#246d00'
  primary: '#246d00'
  primary-deep: '#143d00'
  on-primary: '#ffffff'
  primary-container: '#7ed957'
  on-primary-container: '#1d5d00'
  inverse-primary: '#81dc5a'
  secondary: '#6c5e1b'
  on-secondary: '#ffffff'
  secondary-container: '#f3e08f'
  on-secondary-container: '#70621f'
  tertiary: '#436836'
  on-tertiary: '#ffffff'
  tertiary-container: '#a5cf94'
  on-tertiary-container: '#35592a'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#9cf973'
  primary-fixed-dim: '#81dc5a'
  on-primary-fixed: '#062100'
  on-primary-fixed-variant: '#195200'
  secondary-fixed: '#f6e291'
  secondary-fixed-dim: '#d9c678'
  on-secondary-fixed: '#211b00'
  on-secondary-fixed-variant: '#534602'
  tertiary-fixed: '#c3efb1'
  tertiary-fixed-dim: '#a8d296'
  on-tertiary-fixed: '#022100'
  on-tertiary-fixed-variant: '#2b4f21'
  background: '#f9faf6'
  on-background: '#1a1c1a'
  surface-variant: '#e2e3df'
typography:
  display-lg:
    fontFamily: Lexend
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Lexend
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Lexend
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  headline-md:
    fontFamily: Lexend
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  gutter: 16px
  margin-mobile: 20px
  margin-desktop: 64px
  container-max: 1280px
---

## Brand & Style

The brand personality is energetic, high-performance, and rooted in the vitality of outdoor sports. This design system bridges the gap between professional athletic excellence and accessible community play. It evokes the feeling of a sun-drenched morning on a fresh court—optimistic, clear, and focused.

The visual style is **Athletic Editorial**. It utilizes high-impact typography and a vibrant "solar" palette to create a sense of momentum. Unlike traditional dark-themed sports apps, this system prioritizes brightness and "open air" whitespace to mirror the physical environments of tennis, padel, and multi-sport complexes. The aesthetic is clean and professional, using structured layouts to convey reliability while maintaining a rhythmic, dynamic energy through its color application.

## Colors

The palette is inspired by the intersection of nature and sports infrastructure. 

*   **Primary (Court Green):** Used for primary actions, success states, and brand-heavy elements. It represents the turf and vitality.
*   **Primary Deep:** A darker shade of Court Green reserved for large structural surfaces like the sidebar, where the brighter primary would be overwhelming.
*   **Secondary (Solar Yellow):** Used for highlights, promotional banners, and interactive accents. It provides a warm, energetic contrast.
*   **Tertiary (Deep Turf):** A high-contrast dark green used for text and heavy structural elements to maintain readability without reverting to flat blacks.
*   **Surface:** The background is a crisp, slightly warm neutral that prevents eye strain while maintaining a high-performance, clean look.

## Typography

The typography strategy focuses on clarity and athletic rhythm. 

**Lexend** is employed for all headings. Its geometric, highly legible structure communicates efficiency and modern performance. For large displays, tight letter spacing and heavy weights should be used to create an editorial feel.

**Plus Jakarta Sans** handles all body copy and UI labels. Its slightly wider apertures and friendly character balance the rigor of the headlines, ensuring the interface feels approachable and easy to navigate during high-activity scenarios. 

Text hierarchy is enforced through weight variance rather than just size, ensuring that even at smaller scales on mobile devices, the information remains scan-ready.

## Layout & Spacing

The layout philosophy follows a **Fluid Grid** model based on an 8px square rhythm. 

Content should be organized into a 12-column grid for desktop and a 4-column grid for mobile. Large "safe areas" and generous margins are critical to this design system; they represent the physical space of an athletic court. Avoid cramped layouts; let elements breathe to convey a premium, professional experience.

Vertical spacing should scale in multiples of 8px. Use larger gaps (48px+) between distinct sections to maintain the editorial flow, while using tighter spacing (8px-16px) for grouped interactive components like form fields and list items.

## Elevation & Depth

To maintain the "solar" and "open air" feel, depth is created primarily through **Tonal Layers** and **Ambient Shadows** rather than heavy borders or dark overlays.

*   **Surface-0:** The main page background.
*   **Surface-1:** Elevated cards and containers, using a pure white background to pop against the neutral page background.
*   **Shadows:** Use very soft, highly diffused shadows with a slight green tint (`rgba(13, 26, 7, 0.05)`) to suggest elevation without making the UI feel "heavy."

Interactive elements like buttons should utilize a subtle "lift" effect on hover, increasing shadow spread and slightly shifting the background color to a more saturated version of the primary green.

## Shapes

The shape language is **Rounded**, reflecting the geometry of sports equipment (tennis balls, racket handles). 

The 0.5rem (8px) base radius provides a modern, friendly touch that softens the "hard performance" edges. Larger containers like image carousels or feature cards should use `rounded-xl` (24px) to create a distinct, modern-lifestyle silhouette. Buttons should maintain the standard 8px radius to feel sturdy and clickable.

## Components

### Buttons
Primary buttons use the Court Green background with the Deep Turf text for maximum legibility. Secondary buttons use an outlined style with the Primary Green border or a solid Solar Yellow background for high-priority calls to action like "Book Now."

### Cards
Cards are the primary organizational unit. They should feature a white background, the standard roundedness, and a subtle shadow. For athletic "Feature Cards," use a top-border accent in Solar Yellow to draw the eye.

### Input Fields
Inputs should be clean with a 1px border in a mid-tone neutral. On focus, the border shifts to Primary Green with a soft outer glow. Labels use the `label-md` typography style in the Deep Turf color.

### Chips & Tags
Chips are used for court types (e.g., "Clay," "Grass," "Indoor"). These should use a light tint of the Primary Green with dark green text, or Solar Yellow for "Available" statuses.

### Lists
Lists use generous vertical padding (16px) and subtle dividers. Icons within lists should be housed in small, rounded-square containers with a 10% opacity Primary Green background to maintain the brand anchor.