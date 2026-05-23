import { DoxTemplate } from './types';

export const PREBUILT_TEMPLATES: DoxTemplate[] = [
  {
    id: 'tpl-business-report',
    name: 'Enterprise Performance Report',
    category: 'business_report',
    categoryLabel: 'Business Report',
    description: 'Corporate-ready layout optimized for high density text, corporate metrics, and clean executive summaries. Featuring deep slate tones, crisp structures, and structured alignment rules.',
    tokens: {
      id: 'template-business-report',
      name: 'Corporate Slate Report',
      era: 'Modern Corporate Standard',
      description: 'High clarity structural layout for business plans, executive reports and status logs.',
      colorSystem: {
        background: '#F8FAFC',
        text: '#0F172A',
        accent: '#0284C7',
        secondary: '#475569',
        muted: '#E2E8F0',
        border: '#CBD5E1',
      },
      typography: {
        primaryFont: 'font-sans',
        headingFont: 'font-sans',
        baseSize: '15px',
        scaleRatio: 1.333,
        lineHeight: 1.5,
        letterSpacing: '-0.015em',
        fontWeightHeading: 'font-bold',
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
        borderRadius: '4px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
        headerLayout: 'grid-sidebar',
        uppercaseHeadings: false,
        gridColumns: 1,
        dividerStyle: 'solid',
      }
    },
    sampleMarkdown: `---
REPORT_METADATA:
  org: "Apex Dynamics Corp"
  fiscal_year: "FY26"
  quarter: "Q3"
  status: "APPROVED"
---

# Q3 Regional Financial & Strategy Review
## Prepared by Executive Management Team for shareholders and partners.

This executive briefing summarizes our strategic positioning, product performance, and logistical margins for the third quarter of this fiscal year. Our regional operations have shown a strong upward trajectory following systemic format refinements.

---

### Key Financial Indicators & Insights

* **Total Consolidated Revenue**: $12.4M reported (an increase of 14.2% year-over-year). Growth is heavily driven by the new decoupled enterprise publishing suite.
* **Operational Profit Margin**: Maintained at high-performance 28.5% level with stable logistical tracking indexes.
* **Customer Retention Rate**: Holds nominal at 94.6% as digital integrations lower customer hand-off times in Figma and Adobe creative ecosystems.

---

### Strategic Direction for Next Semester

We will focus our regional expansion efforts on format-content decoupling. Providing streamlined toolkits for design extraction is paramount. By deploying unified StyleTokens across multi-tenant frameworks, we eliminate branding discrepancy overheads and minimize designer transfer frictions. All pipelines remain on schedule.
`
  },
  {
    id: 'tpl-marketing-brochure',
    name: 'Avant-Garde Brand Brochure',
    category: 'marketing_brochure',
    categoryLabel: 'Marketing Brochure',
    description: 'Asymmetric high-energy layout with vibrant coral accents, creative typography scaling, and editorial headers designed to capture direct consumer attention.',
    tokens: {
      id: 'template-marketing-brochure',
      name: 'Creative Vanguard',
      era: 'Modern Post-Digital Vanguard',
      description: 'High-intensity modern look utilizing vibrant primary colors and dynamic typographic structure.',
      colorSystem: {
        background: '#FFFDF9',
        text: '#1C1917',
        accent: '#FF5D43',
        secondary: '#0F766E',
        muted: '#FFF1F2',
        border: '#1C1917',
      },
      typography: {
        primaryFont: 'font-sans',
        headingFont: 'font-display',
        baseSize: '16px',
        scaleRatio: 1.5,
        lineHeight: 1.4,
        letterSpacing: '-0.025em',
        fontWeightHeading: 'font-extrabold',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '48px',
        paddingY: '48px',
        gap: '32px',
        marginSection: '64px',
        paragraphSpacing: '18px',
      },
      structuralRules: {
        borderWidth: '2px',
        borderRadius: '0px',
        boxShadow: '4px 4px 0px #1C1917',
        headerLayout: 'editorial',
        uppercaseHeadings: true,
        gridColumns: 2,
        dividerStyle: 'dashed',
      }
    },
    sampleMarkdown: `---
BRAND_PROMPT:
  campaign: "Vanguard 2026"
  creative_direction: "Brutalist Editorial"
  tone: "Bold & Expressive"
---

# The Visual Liberation Manifesto
## Form follows tokens. The decoupling of aesthetics from linear grids has begun.

This brochure introduces the Dox Creative Engine—an innovative, formatless architecture designed to inject life back into high-performance web communication spaces. We reject the generic and embrace deliberate design pairings.

---

### The Vanguard Formula

* **Absolute Expressive Freedom**: Designing with vibrant high-vibe palettes that shatter standard web template conventions.
* **Robust Multi-Platform Synchronization**: Seamlessly apply your custom StyleTokens directly to Figma or InDesign vectors with standard live API pathways. No manual redlining required.
* **Pure Decoupled Composition**: Isolate your underlying markdown structures, permitting visual designs to become flexible, universal entities.

---

### Join the Digital Renaissance

Aesthetic integrity should not be a manual afterthought. Write in pure Markdown, compile with beautiful StyleToken protocols, and let structural layouts align dynamically across every user viewport. The future is functional, brutalist, and beautiful.
`
  },
  {
    id: 'tpl-invoice',
    name: 'Tabular Service Invoice',
    category: 'invoice',
    categoryLabel: 'Invoice',
    description: 'Highly-ordered layout built for financial metrics, tabulations, itemized accounts, and neat receipt slips. Featuring compact cell padding and high contrast structural guides.',
    tokens: {
      id: 'template-invoice',
      name: 'Tabular Utility',
      era: 'Modern Financial & Grid Standards',
      description: 'Compact tabular structure for financial briefs, receipt registers, and accounting tables.',
      colorSystem: {
        background: '#FFFFFF',
        text: '#1E293B',
        accent: '#2563EB',
        secondary: '#64748B',
        muted: '#F8FAFC',
        border: '#E2E8F0',
      },
      typography: {
        primaryFont: 'font-mono',
        headingFont: 'font-sans',
        baseSize: '13px',
        scaleRatio: 1.25,
        lineHeight: 1.5,
        letterSpacing: '0.01em',
        fontWeightHeading: 'font-semibold',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '24px',
        paddingY: '28px',
        gap: '16px',
        marginSection: '32px',
        paragraphSpacing: '10px',
      },
      structuralRules: {
        borderWidth: '1px',
        borderRadius: '2px',
        boxShadow: 'none',
        headerLayout: 'left',
        uppercaseHeadings: true,
        gridColumns: 1,
        dividerStyle: 'solid',
      }
    },
    sampleMarkdown: `---
INVOICE_METADATA:
  invoice_num: "INV-2026-6082"
  issued_date: "May 23, 2026"
  due_date: "June 23, 2026"
  biller: "Systémique Labs LLC"
  client: "Aerospace Systems Corp"
---

# STATEMENT OF PROFESSIONAL ACCOUNT & INVOICE
## Itemized bill of professional consulting services and computational formatting pipelines.

The following ledger details the technical audit, style extraction, and formatting synchronization operations executed over the previous billing cycle. Account balances are reflected in USD.

---

### Billing Ledger & Reconciled Line Items

* **Dox Schema Mapping Workshop (8 hrs @ $150/hr)**: Complete auditing of vintage brand archives and translation to digital StyleTokens format. $1,200.00
* **API Transfer Integration Pipeline (1 qty)**: Provision of continuous webhook handlers syncing local style schemas with remote Figma components. $950.00
* **Document Decoupling Audits & Consultations (3 hrs @ $150/hr)**: Structural markdown formatting review. $450.00

---

### Settlement Methods & Terms

Total outstanding balance of **$2,600.00** must be settled within 30 days of issue. Wire transfer packets may be transceived directly to the routing numbers outlined in the safe systems registry. Late payments attract compound indexing fees.
`
  },
  {
    id: 'tpl-academic-paper',
    name: 'Scientific Academic Monograph',
    category: 'academic_paper',
    categoryLabel: 'Academic Paper',
    description: 'Generous margins, central editorial columns, and classic sepia tones based on traditional Cambridge and Oxford monograph typesets.',
    tokens: {
      id: 'template-academic-paper',
      name: 'Classical Monograph',
      era: 'Late Victorian Scientific Publishing',
      description: 'Standard centered column with majestic borders and deep academic serif vibes.',
      colorSystem: {
        background: '#FAF3E6',
        text: '#1C1917',
        accent: '#78350F',
        secondary: '#451A03',
        muted: '#E6DCBF',
        border: '#D97706',
      },
      typography: {
        primaryFont: 'font-sans',
        headingFont: 'font-display',
        baseSize: '15px',
        scaleRatio: 1.414,
        lineHeight: 1.6,
        letterSpacing: '0.02em',
        fontWeightHeading: 'font-normal',
        fontWeightBody: 'font-normal',
      },
      spacingScale: {
        paddingX: '48px',
        paddingY: '56px',
        gap: '24px',
        marginSection: '60px',
        paragraphSpacing: '22px',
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
    sampleMarkdown: `---
ACADEMIC_METADATA:
  journal: "Procedures of Mathematical Graphic Systems"
  volume: "XVIII"
  part: "IV"
  subject: "Decoupling Paradigms"
---

# ON THE DUALITY OF FORM AND STRUCTURE
## An Inquiry into Computational Typography and Format-Content Isolation.

This monograph presents a mathematical foundation for separating semantic written material from digital display matrices. We prove that isolating textual graphs yields total layout mutability, permitting multi-target render pipelines to behave deterministically and without visual degradation.

---

### Section I. The Mathematical Formulations of Styling State

* **Symmetry of Grid Dimensions**: Visual coordinates behave in invariant fashion under coordinate translations, provided scale ratio parameters follow precise geometric progressions.
* **Asymmetry of Text Density**: Text densities remain bounded by typographic line-height factors. Deviations from these boundaries introduce overlapping visual collisions that diminish legibility indexes.

---

### Section II. Experiments in Multi-Device Synchronization

Our trials verify that compiling document AST structures directly to lightweight StyleToken packages is highly stable. The resulting layout maintains typographic rhythm across high contrast web containers, mobile terminal devices, and physical printing plates alike, ensuring visual harmony across diverse media.
`
  }
];
