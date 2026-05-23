/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ColorSystem {
  background: string;
  text: string;
  accent: string;
  secondary: string;
  muted: string;
  border: string;
}

export interface TypographyTokens {
  primaryFont: string;
  headingFont: string;
  baseSize: string;
  scaleRatio: number;
  lineHeight: number;
  letterSpacing: string;
  fontWeightHeading: string;
  fontWeightBody: string;
}

export interface SpacingScale {
  paddingX: string;
  paddingY: string;
  gap: string;
  marginSection: string;
  paragraphSpacing: string;
}

export interface StructuralRules {
  borderWidth: string;
  borderRadius: string;
  boxShadow: string;
  headerLayout: 'centered' | 'left' | 'grid-sidebar' | 'editorial';
  uppercaseHeadings: boolean;
  gridColumns: number;
  dividerStyle: 'none' | 'solid' | 'dashed' | 'double';
}

export interface StyleTokenPackage {
  id: string;
  name: string;
  description: string;
  era: string;
  colorSystem: ColorSystem;
  typography: TypographyTokens;
  spacingScale: SpacingScale;
  structuralRules: StructuralRules;
  sourceReference?: {
    title: string;
    origin: string;
    degradationLevel: 'high' | 'medium' | 'none';
    estimatedDate: string;
  };
}

export interface ScanBoundingBox {
  id: string;
  x: number; // percentage from left
  y: number; // percentage from top
  width: number;
  height: number;
  type: 'heading' | 'paragraph' | 'palette' | 'margin' | 'logo' | 'grid-line';
  label: string;
  value: string;
  confidence: number;
}

export interface ArchaeologyArtifact {
  id: string;
  name: string;
  origin: string;
  estimatedDate: string;
  degradationInfo: string;
  sampleText: string;
  imageUrl: string;
  styleResult: Partial<StyleTokenPackage>;
  boundingBoxes: ScanBoundingBox[];
}

export interface DocumentContent {
  id: string;
  title: string;
  category: string;
  markdown: string;
}

export interface NeuralRefinementLog {
  id: string;
  timestamp: string;
  agentId: string;
  type: 'spacing' | 'alignment' | 'contrast' | 'hierarchy' | 'reconstruction';
  message: string;
  beforeValue: string;
  afterValue: string;
}

export interface StyleTransferResponse {
  styledHtml: string;
  refinedTokens?: Partial<StyleTokenPackage>;
  logs: NeuralRefinementLog[];
}

export interface DoxTemplate {
  id: string;
  name: string;
  category: 'business_report' | 'marketing_brochure' | 'invoice' | 'academic_paper';
  categoryLabel: string;
  description: string;
  tokens: StyleTokenPackage;
  sampleMarkdown: string;
}
