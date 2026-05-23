/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArchaeologyArtifact, StyleTokenPackage, DocumentContent } from './types';

export const ARCHAEOLOGY_ARTIFACTS: ArchaeologyArtifact[] = [
  {
    id: 'bauhaus-1923',
    name: 'Staatliches Bauhaus Manifest',
    origin: 'Weimar, Germany',
    estimatedDate: 'July 1923',
    degradationInfo: 'Significant paper yellowing, coarse print grain, letterpress bleed, dynamic asymmetrical layout.',
    sampleText: 'Das Endziel aller bildnerischen Tätigkeit ist der Bau! ... Künstler sind Handwerker.',
    imageUrl: 'bauhaus_manifest', // Key for styling / matching
    styleResult: {
      name: 'Bauhaus 1923 Protocol',
      era: 'Modernism - Early Expressionist Bauhaus',
      description: 'Asymmetric grid, constructivist geometric rules, high contrast primary offsets with letterpress bleeding effects.',
      colorSystem: {
        background: '#FAF6EF', // Warm cream paper
        text: '#111317', // Letterpress dark charcoal
        accent: '#D12D1B', // German standard orange-red
        secondary: '#E09F14', // Warm Bauhaus yellow
        muted: '#EAE1CE', // Soft aging paper accent shadow
        border: '#111317',
      },
      typography: {
        primaryFont: 'font-sans',
        headingFont: 'font-display',
        baseSize: '15px',
        scaleRatio: 1.333, // Perfect Fourth
        lineHeight: 1.45,
        letterSpacing: '-0.02em',
        fontWeightHeading: 'font-extrabold',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '40px',
        paddingY: '48px',
        gap: '24px',
        marginSection: '56px',
        paragraphSpacing: '16px',
      },
      structuralRules: {
        borderWidth: '2px',
        borderRadius: '0px', // Strict geometric edges
        boxShadow: '4px 4px 0px #111317', // Industrial flat shadow
        headerLayout: 'editorial',
        uppercaseHeadings: true,
        gridColumns: 2,
        dividerStyle: 'solid',
      }
    },
    boundingBoxes: [
      { id: 'bh-h1', x: 8, y: 12, width: 84, height: 10, type: 'heading', label: 'Primary Heading (Constructivist)', value: 'Asymmetric 32px grotesque, tracking -0.03em', confidence: 0.98 },
      { id: 'bh-g1', x: 8, y: 24, width: 40, height: 50, type: 'grid-line', label: 'Left Grid Boundary', value: 'X-Offset: 8% (Strict mathematical margin)', confidence: 0.94 },
      { id: 'bh-p1', x: 50, y: 24, width: 42, height: 35, type: 'paragraph', label: 'Asymmetric Body text', value: '15px slab-infused, line-height 1.4, justified', confidence: 0.91 },
      { id: 'bh-c1', x: 8, y: 78, width: 20, height: 10, type: 'palette', label: 'Red Accent Token', value: 'Hex: #D12D1B (Iron oxide pigment representation)', confidence: 0.99 },
      { id: 'bh-c2', x: 30, y: 78, width: 20, height: 10, type: 'palette', label: 'Yellow Frame Token', value: 'Hex: #E09F14 (Traditional Cadmium Yellow pigment)', confidence: 0.97 },
      { id: 'bh-l1', x: 8, y: 8, width: 14, height: 4, type: 'logo', label: 'Weimar Seal Identifier', value: 'Minimal geometric stamp block', confidence: 0.89 },
    ]
  },
  {
    id: 'swiss-1965',
    name: 'Helvetica Typographic Standards',
    origin: 'Basel / Zurich, Switzerland',
    estimatedDate: 'March 1965',
    degradationInfo: 'Low-contrast lithographic plate transfer, fine hairline rule degradation, extremely strict modular grid.',
    sampleText: 'Helvetica ist die universelle Schrift für alle funktionalen Beschriftungsaufgaben.',
    imageUrl: 'swiss_modernism',
    styleResult: {
      name: 'Swiss Standard 1965',
      era: 'The International Typographic Style',
      description: 'Highly objective, rational, layout centered on mathematical proportion, low grid variation, and clean rules.',
      colorSystem: {
        background: '#FAF9F6', // Off-white alabaster
        text: '#0F172A', // Slate dark charcoal
        accent: '#2563EB', // Ultramarine blue
        secondary: '#64748B', // Neutral slate gray
        muted: '#F1F5F9', // Light cool grey separation lines
        border: '#E2E8F0',
      },
      typography: {
        primaryFont: 'font-sans',
        headingFont: 'font-sans',
        baseSize: '16px',
        scaleRatio: 1.25, // Major Third
        lineHeight: 1.5,
        letterSpacing: '-0.015em',
        fontWeightHeading: 'font-bold',
        fontWeightBody: 'font-light',
      },
      spacingScale: {
        paddingX: '48px',
        paddingY: '48px',
        gap: '32px',
        marginSection: '64px',
        paragraphSpacing: '20px',
      },
      structuralRules: {
        borderWidth: '1px',
        borderRadius: '2px', // Invisible rounded edges
        boxShadow: 'none', // Objectivism rejects drop shadows
        headerLayout: 'grid-sidebar',
        uppercaseHeadings: false,
        gridColumns: 3,
        dividerStyle: 'solid',
      }
    },
    boundingBoxes: [
      { id: 'sw-h1', x: 10, y: 10, width: 80, height: 8, type: 'heading', label: 'Objective Grid Header', value: 'Helvetica bold 36pt, kerning pair tight', confidence: 0.99 },
      { id: 'sw-cols', x: 10, y: 22, width: 80, height: 60, type: 'grid-line', label: '3-Column Swiss Grid', value: 'Gutter: 32px, Column Width: 240px equivalent', confidence: 0.96 },
      { id: 'sw-p1', x: 10, y: 24, width: 24, height: 45, type: 'paragraph', label: 'Column 1 Content', value: '14px clean grotesque, leading: 21pt, align-left', confidence: 0.93 },
      { id: 'sw-p2', x: 38, y: 24, width: 24, height: 45, type: 'paragraph', label: 'Column 2 Content', value: '14px clean grotesque, leading: 21pt, align-left', confidence: 0.94 },
      { id: 'sw-p3', x: 66, y: 24, width: 24, height: 45, type: 'paragraph', label: 'Column 3 (Caption Block)', value: '11px light italic description tag', confidence: 0.91 },
      { id: 'sw-palette', x: 10, y: 88, width: 14, height: 4, type: 'palette', label: 'Ultramarine Index', value: 'Pantone 286C representation (#2563EB)', confidence: 0.98 },
    ]
  },
  {
    id: 'nasa-1976',
    name: 'NASA Graphics Standards System',
    origin: 'New York / Washington D.C.',
    estimatedDate: 'January 1976',
    degradationInfo: 'Slightly faded technical binders, high-intensity aerospace safety colors, strict horizontal tabular grid markers.',
    sampleText: 'The National Aeronautics and Space Administration visual identity is a unified system of communications.',
    imageUrl: 'nasa_guidelines',
    styleResult: {
      name: 'NASA Worm 1976 Protocol',
      era: 'Late Technical Modernism',
      description: 'Precise technical document style utilizing signature aerospace orange-red accents, technical rules, and monospace markers.',
      colorSystem: {
        background: '#121316', // Deep technical workspace black
        text: '#E2E8F0', // White/Slate light gray text
        accent: '#FF4525', // Famous aerospace high-viz orange-red
        secondary: '#94A3B8', // Engineering gray
        muted: '#1E293B', // Secondary backing bay
        border: '#334155',
      },
      typography: {
        primaryFont: 'font-mono',
        headingFont: 'font-display',
        baseSize: '14px',
        scaleRatio: 1.414, // Augmented Fourth / Technical Scale
        lineHeight: 1.6,
        letterSpacing: '0.01em',
        fontWeightHeading: 'font-semibold',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '36px',
        paddingY: '40px',
        gap: '24px',
        marginSection: '48px',
        paragraphSpacing: '14px',
      },
      structuralRules: {
        borderWidth: '1px',
        borderRadius: '0px',
        boxShadow: 'none',
        headerLayout: 'left',
        uppercaseHeadings: true,
        gridColumns: 2,
        dividerStyle: 'dashed',
      }
    },
    boundingBoxes: [
      { id: 'ns-l1', x: 8, y: 10, width: 18, height: 6, type: 'logo', label: 'NASA Worm Logotype', value: 'Continuous-line custom grotesque red identifier', confidence: 0.99 },
      { id: 'ns-h1', x: 8, y: 20, width: 84, height: 8, type: 'heading', label: 'Engineering Section Title', value: 'Space Grotesk 28pt bold, red warning accent', confidence: 0.95 },
      { id: 'ns-t1', x: 8, y: 32, width: 84, height: 45, type: 'paragraph', label: 'Monospace System Specification', value: '14px monospace alignment grid, strict margins', confidence: 0.97 },
      { id: 'ns-border', x: 8, y: 18, width: 84, height: 2, type: 'grid-line', label: 'Section Separation Rule', value: '1px boundary line spacing #FF4525', confidence: 0.93 },
    ]
  },
  {
    id: 'editorial-1898',
    name: 'Academic Monograph on Mechanics',
    origin: 'Cambridge University Press',
    estimatedDate: 'September 1898',
    degradationInfo: 'Faded leatherette print bleeding, extensive parchment speckling, deep black ink bleed, generous classical margins.',
    sampleText: 'SECTION II. On the General Principles of Dynamics and Rotational Momentum in Vacuum Cylinder Apparati.',
    imageUrl: 'academic_monograph',
    styleResult: {
      name: 'Classical Monograph 1898',
      era: 'Late Victorian Scientific Publishing',
      description: 'Generous negative spacing, classic central column format, high display contrast, and aged parchment background tones.',
      colorSystem: {
        background: '#FAF3E6', // Very aged warm parchment
        text: '#1C1917', // Faded iron gall black ink
        accent: '#78350F', // Rich dark sepia ink
        secondary: '#451A03', // Deep wood mahogany accent
        muted: '#E6DCBF', // Faded parchment margins
        border: '#D97706',
      },
      typography: {
        primaryFont: 'font-sans', // Fallback to sans for modern rendering, styled gracefully
        headingFont: 'font-display',
        baseSize: '16px',
        scaleRatio: 1.5, // Augmented Third / Classical Proportion
        lineHeight: 1.65,
        letterSpacing: '0.02em',
        fontWeightHeading: 'font-normal',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '64px',
        paddingY: '72px',
        gap: '24px',
        marginSection: '80px',
        paragraphSpacing: '24px',
      },
      structuralRules: {
        borderWidth: '1px',
        borderRadius: '0px',
        boxShadow: 'none',
        headerLayout: 'centered',
        uppercaseHeadings: true,
        gridColumns: 1,
        dividerStyle: 'double',
      }
    },
    boundingBoxes: [
      { id: 'ed-h2', x: 25, y: 15, width: 50, height: 6, type: 'heading', label: 'Centered Scientific Chapter Track', value: 'Garamond Romains 18pt uppercase centered', confidence: 0.96 },
      { id: 'ed-p1', x: 20, y: 25, width: 60, height: 50, type: 'paragraph', label: 'Centered Classical Text Block', value: '16px editorial column, drop-cap starting rule', confidence: 0.94 },
      { id: 'ed-line', x: 40, y: 22, width: 20, height: 2, type: 'grid-line', label: 'Mechanical Separation Rule', value: 'Centered double boundary rule 2pt Sepia', confidence: 0.90 },
    ]
  }
];

export const RAW_DOCUMENTS: DocumentContent[] = [
  {
    id: 'doc-resume',
    title: 'Executive Resume & Profile',
    category: 'Corporate / Brand Alignment',
    markdown: `---
DOCUMENT_METADATA:
  owner: "Eleanor Vance"
  role: "Principal Systems Architect"
  department: "R&D Infrastructure"
---

# Eleanor Vance
## Principal Systems Architect — Brand Strategy & Cloud Infrastructure

A multi-disciplinary lead systems engineer with 14+ years of expertise designing deterministic cloud services, highly secure distributed consensus grids, and modular compiler architectures. Passionate about unifying visual standard integrity with computational platform robustness.

---

### Core Areas of Expertise

* **Distributed Compute Engine Design**: Scaling Rust-based virtualization kernels to handle millions of real-time transactions under extreme security paradigms.
* **Format-Content Decoupling Engines**: Pioneer of compiler designs that isolate visual layouts from structural Markdown/AST representations (the "Dox Proto").
* **Continuous Integration Pipelines**: Zero-downtime, safe deployments targeting bare-metal high-density server arrays.

---

### Professional Chronology

#### Principal Platform Engineer — SynthLabs Inc.
*2022 — Present | New York, NY*
* Initiated and deployed the corporate StyleToken distribution grid, reducing website design re-compilation wait-times from 40 minutes to less than 1.2 seconds.
* Led a task force of 12 system programmers to migrate custom internal rendering libraries to full-stack microservices, eliminating critical font-aliasing degradation.

#### Senior Compiler Engineer — Zenith Graphix
*2016 — 2022 | San Francisco, CA*
* Designed and built the industry-standard Markdown parsers responsible for separating styles from markdown assets, facilitating live multi-format outputs.
* Audited and reconstructed vintage printing manuals to digital StyleToken packages.
`
  },
  {
    id: 'doc-report',
    title: 'Spaceflight Operations Report',
    category: 'Technical Specifications',
    markdown: `---
SYSTEM_METADATA:
  flight_ref: "DOX-ORION-4"
  status: "NOMINAL"
  telemetry_freq: "434.12 MHz"
---

# Operations Status Report: Orion Payload-4
## Mission Control Systems Engineering Team — telemetry logging and status briefing.

This technical log outlines the final pre-injection orbital configurations, fuel compression coefficients, and telemetry sync checkpoints for the payload deployment platform. All subsystems are currently reporting nominal power grid levels.

### I. Subsystem Power & Thermal Index

* **Thermal Dissipation Grid**: Reporting 312K base level. Margin of safety exceeds +42K. Secondary helium ventilation channels are primed and aligned.
* **Optical Tracking Arrays**: Self-calibrated to high-viz reference guides. Lens alignment deviation holds stable at <0.02 milliarcseconds.
* **Propulsion Matrix Ignition Coefficients**:
  * Main Thrusters: A=1.424 / B=1.498 (Nominal Thrust Window)
  * Vectoring Retros: A=0.992 / B=1.012

### II. Dynamic Payload Integration Guidelines

Standard operating procedure requires total decoupling of document telemetry logs from terminal viewports (Format-Content Decoupling). StyleToken packages are cached in persistent non-volatile RAM to facilitate offline display renderings.
`
  },
  {
    id: 'doc-poetry',
    title: 'The Modernist Metropole',
    category: 'Creative / Editorial',
    markdown: `# The Modernist Metropole
## Or, a Study in Kinetic Architecture & Mechanical Noise

The city is a blueprint that refuses to settle.
A continuous letterpress of concrete and steel,
Stamping columns of neon onto wet asphalt,
Folding the skyline like an unprinted page.

---

### Cantos of the Concrete Grid

1. **The Grid (04:00 AM)**
   The typography of streetlamps:
   A strict, sans-serif leading of light.
   Between the rows, the silence is a gutter,
   Waiting for the first morning delivery of sound.

2. **The Speed (12:00 PM)**
   Red cadmium banners slashing the gray facades,
   Ink-wet newspapers flying through underground vents.
   Every body is a character in a massive, unedited column,
   Spaced precisely to prevent an structural collision.

3. **The Recess (10:00 PM)**
   The shadows extend in solid black blocks.
   A geometric alignment of wood pulp, dust, and ink.
   The layout holds.
   We sleep inside the margin.
`
  }
];

export const MOCK_REFINEMENT_LOGS: Record<string, string[]> = {
  'bauhaus-1923': [
    'Applying absolute box shadow Rule "4px 4px 0px #111317" on container frames.',
    'Upper-cased all headings to adhere to constructivist Weimar guidelines.',
    'Constrained grid gaps to strict 24px and forced typography layout to asymmetrical alignment.',
    'Set background tone to warm cream (#FAF6EF) and neutralized system default border elements.',
    'Secured zero-retention formatting pipeline: visual assets are compiled on transient buffers.'
  ],
  'swiss-1965': [
    'Forced content to an objective 3-column modular grid with uniform gutter tracking.',
    'Overrode display heading uppercase flags; swiss standards require natural case hierarchy.',
    'Aligned paragraph margins to the left grid boundary block (X-offset: 10%).',
    'Set margins and paddings dynamically based on Major Third typography scale factor (1.25).',
    'Stripped all decorative drop-shadows and container borders to eliminate technical larping.'
  ],
  'nasa-1976': [
    'Rendered all heading labels with custom Aerospace Red accents (#FF4525).',
    'Applied mono-spaced layout guidelines: set standard body fonts to monospace family.',
    'Enabled dashed technical divider borders and left-justify alignment index rules.',
    'Integrated telemetry labels inside paragraph meta sections.'
  ],
  'editorial-1898': [
    'Aligned headings to strict central-axis layout with Roman uppercase styling.',
    'Set paragraph indent rules for primary text blocks (Spacing coefficient: 24px).',
    'Activated warm paper background rendering (#FAF3E6) with Sepia highlight accents.',
    'Employed classical layout spacing: expanded paddingY to 72px for generous negative space.'
  ]
};
