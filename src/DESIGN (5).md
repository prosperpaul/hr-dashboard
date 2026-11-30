---
name: Studio People Ops
colors:
  surface: '#f9f9f7'
  surface-dim: '#dadad8'
  surface-bright: '#f9f9f7'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f4f2'
  surface-container: '#eeeeec'
  surface-container-high: '#e8e8e6'
  surface-container-highest: '#e2e3e1'
  on-surface: '#1a1c1b'
  on-surface-variant: '#45464e'
  inverse-surface: '#2f3130'
  inverse-on-surface: '#f1f1ef'
  outline: '#76767f'
  outline-variant: '#c6c6cf'
  surface-tint: '#535d80'
  primary: '#00020d'
  on-primary: '#ffffff'
  primary-container: '#101b3a'
  on-primary-container: '#7983a8'
  inverse-primary: '#bbc5ed'
  secondary: '#745b00'
  on-secondary: '#ffffff'
  secondary-container: '#fdcc22'
  on-secondary-container: '#6e5700'
  tertiary: '#000201'
  on-tertiary: '#ffffff'
  tertiary-container: '#002211'
  on-tertiary-container: '#53916d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#bbc5ed'
  on-primary-fixed: '#0f1a39'
  on-primary-fixed-variant: '#3b4667'
  secondary-fixed: '#ffe08b'
  secondary-fixed-dim: '#f0c110'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#584400'
  tertiary-fixed: '#aff1c7'
  tertiary-fixed-dim: '#94d5ac'
  on-tertiary-fixed: '#002111'
  on-tertiary-fixed-variant: '#0c5132'
  background: '#f9f9f7'
  on-background: '#1a1c1b'
  surface-variant: '#e2e3e1'
typography:
  headline-xl:
    fontFamily: Bricolage Grotesque
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 38px
  headline-xl-mobile:
    fontFamily: Bricolage Grotesque
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 32px
  headline-lg:
    fontFamily: Bricolage Grotesque
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
  headline-md:
    fontFamily: Bricolage Grotesque
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system delivers an editorial, human studio atmosphere engineered specifically for modern mobile HR operations. Eschewing sterile, generic enterprise tropes, it establishes a calm, confident, and warm environment through rich ink contrasts, tactile paper-toned foundations, and purposeful typographic character. 

The aesthetic is grounded and tactile: crisp hairline borders define structure, ungraduated flat surfaces layer naturally, and friendly pill geometries soften administrative rigor into approachable daily routines. Designed primarily for iOS and Android thumb-zone ergonomics, interactions evoke the quiet authority of high-end editorial publishing while maintaining strict mobile operational efficiency.

## Colors

The palette balances deep nautical ink with warm, tactile neutrals and artisanal accents, avoiding sterile pure whites or harsh blacks.

### Roles and Application
- **Primary Navy Ink (`#101B3A`):** The primary visual anchor. Used for primary typography, icons, high-emphasis headers, dark hero summary bands, and dominant interactive components.
- **Accent Butter (`#F5C518`) & Tint (`#FFF4C7`):** The catalytic accent. Applied sparingly to critical call-to-actions, active state chips, pending approval counters, and badge highlights.
- **Surfaces & Backgrounds:**
  - Canvas Background: `#F7F7F5` (warm parchment base).
  - Raised Surfaces / Cards: `#FFFFFF`.
  - Sunken / Inset Well: `#EFEFEA` (search inputs, track troughs, sunken modules).
  - Structural Hairlines: `#E4E3DD` (1px non-distracting containment borders).
- **Muted Ink (`#5C6478`):** Used for secondary descriptors, metadata, inactive tab items, and timestamp stamps.
- **Editorial Tints (Strictly paired with `#101B3A` ink typography):**
  - Peach (`#F9D9C8`): Onboarding, profile updates, welcoming states.
  - Sky (`#CFE3F5`): Time off, leaves, scheduled events.
  - Rose (`#F6D3DA`): Performance reviews, feedback cycles.
  - Sand (`#EADFC8`): Documentation, tenure milestones, policies.
  - Lilac-Grey (`#DDDAEA`): Benefits, payroll notes, compensation tiers.
- **Feedback & Semantics:**
  - Positive / Success: Sage (`#3E7C59`).
  - Critical / Destructive: Negative Brick (`#B3412F`).

## Typography

Typography establishes an editorial atmosphere. Headlines set in **Bricolage Grotesque** provide confident, slightly eccentric humanist character suited for people-focused metrics and milestones. Body copy and UI labels use **Plus Jakarta Sans**, offering optical clarity and a friendly, contemporary geometry optimized for compact mobile viewports.

### Rules of Usage
- **Numerics & Key Metrics:** Numeric dashboard metrics (e.g., headcount, PTO balances, payroll figures) utilize `headline-xl` or `headline-lg` in Bricolage Grotesque.
- **Editorial Contrast:** Never pair Bricolage Grotesque with other display faces. Keep body copy crisp and neutral using Plus Jakarta Sans at weights 400 and 600.
- **Legibility Guardrails:** Text set against any of the Editorial Tints (Peach, Sky, Rose, Sand, Lilac-grey) or Butter must strictly use `#101B3A` to guarantee WCAG AAA contrast on mobile displays under direct sunlight.

## Layout & Spacing

The layout is built for native mobile ergonomics with a thumb-driven layout system.

### Principles
- **Base Grid:** A fluid 4-column layout on mobile viewports (<600px) with `1rem` (16px) outer canvas margins and `1rem` column gutters.
- **Vertical Rhythm:** Driven by a 4px/8px modular scale. Spacing within stacked card groups uses `space-md` (12px), while distinct functional sections separate by `space-xl` (24px).
- **Thumb Reach Zone:** Primary operational triggers, bottom sheets, navigation bars, and approval banners reside within the lower 40% of the viewport.
- **Target Boundaries:** All interactive components strictly enforce a minimum tap target footprint of 48x48px, even when the visible indicator is smaller (e.g., standalone icons or inline radio selectors).

## Elevation & Depth

This system avoids synthetic drop shadows and artificial blurred elevations. Depth is achieved entirely through physical planar layering, structural hairline frames, and tone stacking.

### The Planar Hierarchy
1. **Canvas Layer (`#F7F7F5`):** The root floor supporting all content.
2. **Sunken Recesses (`#EFEFEA`):** Filter fields, input containers, progress bar wells, and inactive background segments.
3. **Primary Surface Cards (`#FFFFFF`):** Main interactive entities bounded by a crisp 1px solid hairline (`#E4E3DD`). No drop shadows.
4. **Hero Dark Bands (`#101B3A`):** High-contrast focus panels (e.g., company-wide announcements, critical action hubs) layered directly on canvas with zero elevation blur.
5. **Overlays & Floating Sheets:** Modals and bottom sheets utilize `#FFFFFF` surfaces with a 1px `#E4E3DD` stroke, set over an ink-dimmed backdrop (`rgba(16, 27, 58, 0.4)`).

## Shapes

The shape system employs an intentional pairing of architectural containment and tactile soft controls.

- **Sheets & Cards (12px):** Standard content cards, bottom drawer sheets, and notification containers use a fixed 12px corner radius (`rounded-lg` token scale).
- **Interactive Controls (Full Pill / 9999px):** All buttons, status chips, search pills, floating action buttons, and avatar frames are strictly full-pill (`rounded-full`).
- **Inner Nested Insets:** Inner wells and embedded modules inside 12px cards scale down to 6px or 8px radii to maintain concentric geometric balance.

## Components

### Buttons
- **Primary Pill:** Background `#101B3A`, text `#FFFFFF`, font `label-lg`. Height 48px, minimum width 48px, fully rounded (9999px). Zero shadow.
- **Accent Butter Pill:** Background `#F5C518`, text `#101B3A`, font `label-lg`. Used for high-priority single actions (e.g., "Approve Request").
- **Secondary / Subtle:** Background `#FFFFFF`, border 1px solid `#E4E3DD`, text `#101B3A`. Active tap feedback: sunken background `#EFEFEA`.
- **Destructive Pill:** Background `#B3412F`, text `#FFFFFF`.

### Chips & Badges
- **Status Badges:** Height 28px, padding 0 12px, full pill.
  - Active / Completed: Sage Tint (`#E7F2EB`) with `#3E7C59` text.
  - Pending Action: Butter Tint (`#FFF4C7`) with `#101B3A` text.
  - Urgent: Brick Tint (`#F8E7E5`) with `#B3412F` text.
- **Category Filter Chips:** 36px height, full pill. Inactive: `#FFFFFF` border 1px `#E4E3DD`, text `#5C6478`. Selected: `#101B3A` with `#FFFFFF` text.

### Cards & Grouped Lists
- **Structure:** Surface `#FFFFFF`, 12px corner radius, 1px solid `#E4E3DD` border. Padding `space-lg` (16px).
- **Editorial Category Cards:** Solid fill in one of the editorial pastels (Peach, Sky, Rose, Sand, Lilac-grey) with navy `#101B3A` headlines and body text. Border matches a 10% darkened stroke of the respective tint.
- **Lists within Cards:** Separated by 1px horizontal hairlines in `#E4E3DD`. Tap target height per item is 52px minimum.

### Input Fields
- **Container:** 48px height, 12px or full-pill border radius. Background `#EFEFEA` (sunken).
- **Border:** 1px solid transparent in default state; transitions to 1.5px solid `#101B3A` on focus.
- **Text:** Input text `#101B3A`, placeholder `#5C6478`.

### Checkboxes & Radios
- **Touch Target:** Minimum 48x48px wrapper.
- **Visuals:** 22px diameter. Radios are full circles; checkboxes have a 4px corner radius. Border is 1.5px `#5C6478`.
- **Selected State:** Fill `#101B3A` with white checkmark or center pip.

### Bottom Navigation & Action Sheets
- **Bottom Navigation Bar:** Background `#FFFFFF`, top hairline 1px `#E4E3DD`. Height 64px + safe area inset. Inactive items use `#5C6478`, active item uses `#101B3A` accompanied by an accent butter indicator dot (4px).
- **Action Sheets:** Anchored to bottom, top corners rounded at 16px, background `#FFFFFF`, drag handle centered (36x4px in `#E4E3DD`).