/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, DragEvent, ChangeEvent } from 'react';
import { 
  Compass, 
  Sparkles, 
  Code, 
  Terminal, 
  FileText, 
  Layout, 
  Layers, 
  Download, 
  RefreshCw, 
  Play, 
  ArrowRight, 
  Search, 
  CheckCircle2, 
  Info, 
  Database, 
  Files, 
  Hash, 
  Sliders,
  ChevronRight,
  Clipboard,
  Cpu,
  Share2,
  FileCode,
  FolderOpen,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ARCHAEOLOGY_ARTIFACTS, RAW_DOCUMENTS, MOCK_REFINEMENT_LOGS } from './data';
import { StyleTokenPackage, ArchaeologyArtifact, DocumentContent, NeuralRefinementLog, DoxTemplate } from './types';
import PluginWorkspace from './components/PluginWorkspace';
import { PREBUILT_TEMPLATES } from './templatesData';

export default function App() {
  // Gemini API Key State sourced from LocalStorage
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem('dox_gemini_api_key') || '';
  });
  const [apiError, setApiError] = useState<string | null>(null);

  const handleUpdateApiKey = (key: string) => {
    setGeminiApiKey(key);
    localStorage.setItem('dox_gemini_api_key', key);
    setCliLogs(prev => [
      ...prev,
      `[SECURITY] Custom Gemini API key saved in browser session: ${key ? 'PROVISIONED' : 'REMOVED'}`
    ]);
  };

  // Nav State
  const [activeTab, setActiveTab] = useState<'archaeology' | 'transfer' | 'protocol' | 'developer' | 'plugins'>('archaeology');

  // Archeology / Extract States
  const [selectedArtifact, setSelectedArtifact] = useState<ArchaeologyArtifact>(ARCHAEOLOGY_ARTIFACTS[0]);
  const [customSpecimenText, setCustomSpecimenText] = useState<string>(ARCHAEOLOGY_ARTIFACTS[0].degradationInfo);
  const [hoveredBox, setHoveredBox] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [extractedTokens, setExtractedTokens] = useState<StyleTokenPackage>(ARCHAEOLOGY_ARTIFACTS[0].styleResult as StyleTokenPackage);

  // Transfer Studio States
  const [selectedDocument, setSelectedDocument] = useState<DocumentContent>(RAW_DOCUMENTS[0]);
  const [documentMarkdown, setDocumentMarkdown] = useState<string>(RAW_DOCUMENTS[0].markdown);
  const [transferTokens, setTransferTokens] = useState<StyleTokenPackage>(ARCHAEOLOGY_ARTIFACTS[0].styleResult as StyleTokenPackage);
  const [neuralBias, setNeuralBias] = useState<number>(35); // Bounded Neural Refinement %
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  
  // Custom templates uploaded by active user
  const [customTemplates, setCustomTemplates] = useState<DoxTemplate[]>([]);
  const [isUploadingTemplate, setIsUploadingTemplate] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [dragActive, setDragActive] = useState<boolean>(false);

  // Content drag & drop upload states
  const [contentDragActive, setContentDragActive] = useState<boolean>(false);
  const [isProcessingContent, setIsProcessingContent] = useState<boolean>(false);
  const [refinementLogs, setRefinementLogs] = useState<NeuralRefinementLog[]>(
    MOCK_REFINEMENT_LOGS[ARCHAEOLOGY_ARTIFACTS[0].id].map((msg, idx) => ({
      id: `init-log-${idx}`,
      timestamp: new Date(Date.now() - (idx * 60000)).toISOString(),
      agentId: "dox-arch-agent",
      type: idx % 2 === 0 ? "spacing" : "hierarchy",
      message: msg,
      beforeValue: "Standard unformatted flow",
      afterValue: "Aligned layout standards applied"
    }))
  );
  
  // Custom styled state
  const [styledOutputHtml, setStyledOutputHtml] = useState<string>('');

  // AI Refinement states
  const [refinementPrompt, setRefinementPrompt] = useState<string>('');
  const [isRefiningStyle, setIsRefiningStyle] = useState<boolean>(false);

  // CLI simulator states
  const [cliCommand, setCliCommand] = useState<string>('dox extract --source swiss-manual.png --out-token swiss1965.json');
  const [cliLogs, setCliLogs] = useState<string[]>([
    "Dox Core CLI v0.9.4 initialized (shared Rust backend, target: x86_64-unknown-linux-gnu)",
    "Ready for styling operations. Local network engine fully decoupled.",
  ]);
  const [isCliExecuting, setIsCliExecuting] = useState<boolean>(false);

  // Synchronize Markdown when document changes
  useEffect(() => {
    setDocumentMarkdown(selectedDocument.markdown);
  }, [selectedDocument]);

  // Synchronize custom specimen text when artifact changes
  useEffect(() => {
    setCustomSpecimenText(selectedArtifact.degradationInfo + "\n\nSample Document Extract:\n" + selectedArtifact.sampleText);
    setExtractedTokens(selectedArtifact.styleResult as StyleTokenPackage);
    // Also change the default tokens in Transfer Workspace
    setTransferTokens(selectedArtifact.styleResult as StyleTokenPackage);
    
    // Set initial custom refinement logs
    const mockLogs = MOCK_REFINEMENT_LOGS[selectedArtifact.id] || [];
    setRefinementLogs(
      mockLogs.map((msg, idx) => ({
        id: `sync-log-${idx}-${selectedArtifact.id}`,
        timestamp: new Date(Date.now() - (idx * 60000)).toISOString(),
        agentId: "dox-arch-agent",
        type: idx % 3 === 0 ? "spacing" : idx % 3 === 1 ? "hierarchy" : "alignment",
        message: msg,
        beforeValue: "Markdown markup tree block",
        afterValue: "Synchronized style blueprint value"
      }))
    );
  }, [selectedArtifact]);

  // Performs document style building using tokens in real-time locally (offline fallback / quick preview)
  const compileLocalStyledLayout = (markdown: string, tokens: StyleTokenPackage): string => {
    // Basic Markdown Parser integrating Custom StyleTokens parameters:
    const styles = tokens;
    const isUpper = styles.structuralRules.uppercaseHeadings;
    const fontPrimaryClass = styles.typography.primaryFont === 'font-mono' ? 'font-mono' : 'font-sans';
    const fontHeadingClass = styles.typography.headingFont === 'font-display' ? 'font-display' : (styles.typography.headingFont === 'font-mono' ? 'font-mono' : 'font-sans');
    const scaleRatio = styles.typography.scaleRatio || 1.333;
    const baseSizePx = parseInt(styles.typography.baseSize) || 16;
    
    // Sizing formulas
    const h1Size = Math.round(baseSizePx * scaleRatio * scaleRatio);
    const h2Size = Math.round(baseSizePx * scaleRatio);
    const h3Size = Math.round(baseSizePx * 1.15);
    
    const uppercaseStyle = isUpper ? 'text-transform: uppercase; letter-spacing: 0.05em;' : '';
    const borderStyleValue = styles.structuralRules.borderWidth !== '0px' 
      ? `border: ${styles.structuralRules.borderWidth} ${styles.structuralRules.dividerStyle} ${styles.colorSystem.border};`
      : 'border: none;';
    const borderRadiusValue = `border-radius: ${styles.structuralRules.borderRadius};`;
    const shadowStyleValue = styles.structuralRules.boxShadow !== 'none' 
      ? `box-shadow: ${styles.structuralRules.boxShadow};` 
      : 'box-shadow: none;';

    // Clear document of YAML frontmatter metadata block
    let cleanedMd = markdown.replace(/^---[\s\S]*?---/, '');

    // Split paragraphs
    const paragraphs = cleanedMd.split(/\n\n+/);
    const renderedBlocks = paragraphs.map(p => {
      const trimmed = p.trim();
      if (!trimmed) return '';

      // H1 Header
      if (trimmed.startsWith('# ')) {
        const titleText = trimmed.substring(2);
        return `<h1 style="font-family: var(--font-display), sans-serif; font-size: ${h1Size}px; font-weight: 800; color: ${styles.colorSystem.accent}; margin-bottom: ${styles.spacingScale.paragraphSpacing}; ${uppercaseStyle} font-family: ${styles.typography.headingFont === 'font-display' ? 'var(--font-display)' : 'var(--font-mono)'};">${titleText}</h1>`;
      }
      
      // H2 Header
      if (trimmed.startsWith('## ')) {
        const titleText = trimmed.substring(3);
        return `<h2 style="font-size: ${h2Size}px; font-weight: 700; color: ${styles.colorSystem.secondary}; margin-top: 24px; margin-bottom: ${styles.spacingScale.paragraphSpacing}; ${uppercaseStyle} font-family: ${styles.typography.headingFont === 'font-display' ? 'var(--font-display)' : 'var(--font-mono)'};">${titleText}</h2>`;
      }

      // H3 Header
      if (trimmed.startsWith('### ')) {
        const titleText = trimmed.substring(4);
        return `<h3 style="font-size: ${h3Size}px; font-weight: 600; color: ${styles.colorSystem.text}; margin-top: 16px; margin-bottom: ${styles.spacingScale.paragraphSpacing}; font-family: ${styles.typography.headingFont === 'font-display' ? 'var(--font-display)' : 'var(--font-mono)'};">${titleText}</h3>`;
      }

      // Horizontal rules
      if (trimmed.includes('---')) {
        let borderLine = 'solid';
        if (styles.structuralRules.dividerStyle === 'dashed') borderLine = 'dashed';
        if (styles.structuralRules.dividerStyle === 'double') borderLine = 'double';
        return `<hr style="border: none; border-top: ${styles.structuralRules.borderWidth || '1px'} ${borderLine} ${styles.colorSystem.border}; margin: ${styles.spacingScale.gap} 0;" />`;
      }

      // Lists
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        const items = trimmed.split(/\n[*|-]\s+/).map(item => {
          const text = item.replace(/^[*|-]\s+/, '');
          return `<li style="margin-bottom: 8px; font-family: var(--font-sans); color: ${styles.colorSystem.text}; display: flex; align-items: flex-start; gap: 8px;">
            <span style="color: ${styles.colorSystem.accent}; font-weight: 900; margin-top: 2px;">•</span>
            <div>${text}</div>
          </li>`;
        });
        return `<ul style="margin-bottom: ${styles.spacingScale.paragraphSpacing}; padding-left: 4px; list-style: none;">${items.join('')}</ul>`;
      }

      // Standard text paragraph
      return `<p style="font-size: ${styles.typography.baseSize}; line-height: ${styles.typography.lineHeight}; color: ${styles.colorSystem.text}; margin-bottom: ${styles.spacingScale.paragraphSpacing}; letter-spacing: ${styles.typography.letterSpacing}; font-family: var(--font-sans);">${trimmed}</p>`;
    });

    let layoutWrapper = styles.structuralRules.headerLayout;
    let computedColumns = styles.structuralRules.gridColumns;

    let columnsWrapperStart = '';
    let columnsWrapperEnd = '';
    if (computedColumns > 1) {
      columnsWrapperStart = `<div style="display: grid; grid-template-columns: repeat(${computedColumns}, minmax(0, 1fr)); gap: ${styles.spacingScale.gap};">`;
      columnsWrapperEnd = `</div>`;
    }

    // Build editorial wrapper
    const totalHtmlString = `
      <div class="dox-output-wrapper" style="
        background-color: ${styles.colorSystem.background}; 
        color: ${styles.colorSystem.text}; 
        padding: ${styles.spacingScale.paddingY} ${styles.spacingScale.paddingX}; 
        ${borderStyleValue}
        ${borderRadiusValue}
        ${shadowStyleValue}
        transition: all 400ms cubic-bezier(0.16, 1, 0.3, 1);
        min-height: 480px;
        box-sizing: border-box;
      ">
        <div style="max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: ${styles.spacingScale.gap};">
          
          <!-- Editorial header element -->
          ${layoutWrapper === 'centered' ? `
            <div style="text-align: center; border-bottom: 1px double ${styles.colorSystem.border}; padding-bottom: 24px; margin-bottom: 32px;">
              <span style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: ${styles.colorSystem.accent}; font-weight: 700;">StyleToken Class: ${styles.name}</span>
              <p style="font-size: 12px; color: ${styles.colorSystem.secondary}; margin-top: 4px;">Universal StyleToken Protocol Alignment Restructure</p>
            </div>
          ` : ''}

          ${layoutWrapper === 'grid-sidebar' ? `
            <div style="display: grid; grid-template-columns: 1fr 3fr; gap: 24px; border-bottom: 1px solid ${styles.colorSystem.border}; padding-bottom: 16px; margin-bottom: 24px;">
              <div>
                <span style="font-family: var(--font-mono); font-size: 10px; color: ${styles.colorSystem.accent}; font-weight: bold; letter-spacing: 0.1em; text-transform: uppercase;">MODULE TOKEN</span>
                <p style="font-size: 11px; color: ${styles.colorSystem.secondary};">Decoupled Brand Spec</p>
              </div>
              <div>
                <h1 style="font-size: 18px; font-weight: 800; letter-spacing: -0.02em; color: ${styles.colorSystem.text};">${styles.name} Restoration</h1>
              </div>
            </div>
          ` : ''}

          <!-- Page Body content -->
          ${columnsWrapperStart}
            ${renderedBlocks.join('\n')}
          ${columnsWrapperEnd}
          
        </div>
      </div>
    `;
    
    return totalHtmlString;
  };

  // Compile styled document output live as user edits/updates things
  useEffect(() => {
    const htmlOutput = compileLocalStyledLayout(documentMarkdown, transferTokens);
    setStyledOutputHtml(htmlOutput);
  }, [documentMarkdown, transferTokens]);  // Execute Style Archaeology using backend Gemini API
  const handleExtractWithGemini = async () => {
    setIsScanning(true);
    setScanProgress(10);
    setApiError(null);
    
    // Animate scan loading increments
    const timer = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 95) {
          clearInterval(timer);
          return 95;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 250);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }
      
      const response = await fetch("/api/dox/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({ 
          sampleText: customSpecimenText,
          artifactName: selectedArtifact.name
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to analyze document style via Gemini.");
      }
      const data = await response.json();
      
      clearInterval(timer);
      setScanProgress(100);
      
      setTimeout(() => {
        if (data.success && data.tokens) {
          setExtractedTokens(data.tokens);
          setTransferTokens(data.tokens); // Load it instantly in Transfer too
          
          setCliLogs(prev => [
            ...prev,
            `[SCAN SUCCESS] Bounded neuro-extraction matching artifact: "${data.tokens.name}" complete.`,
            `StyleTokens compiled: parsed typography ${data.tokens.typography?.headingFont || 'default'}, background hex: ${data.tokens.colorSystem?.background || 'default'}.`,
            `universal StyleTokens token-manifest file buffered at client scope.`
          ]);
        }
        setIsScanning(false);
      }, 500);

    } catch (err: any) {
      console.error("Gemini Scan Error:", err);
      clearInterval(timer);
      setScanProgress(0);
      setIsScanning(false);
      setApiError(err.message || "An unexpected error occurred during design archaeology extraction.");
    }
  };

  // Execute Style Transfer mapping using backend Gemini API
  const handleTransferWithGemini = async () => {
    setIsTransferring(true);
    setApiError(null);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }

      const response = await fetch("/api/dox/transfer", {
        method: "POST",
        headers,
        body: JSON.stringify({
          contentMarkdown: documentMarkdown,
          styleTokens: transferTokens,
          neuralBias: neuralBias
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to map style transfer via Gemini.");
      }
      const data = await response.json();

      if (data.success) {
        setStyledOutputHtml(data.styledHtml);
        if (data.logs && data.logs.length > 0) {
          setRefinementLogs(data.logs);
        }
        
        setCliLogs(prev => [
          ...prev,
          `[TRANSFER CORE] Executed neural-bounded mapping: applied ${transferTokens.name} StyleTokens to Raw doc.`,
          `Applied dynamic alignments with bias offset coefficient: ${neuralBias}%.`
        ]);
      }
      setIsTransferring(false);
    } catch (err: any) {
      console.error("Gemini Transfer Error:", err);
      setIsTransferring(false);
      setApiError(err.message || "An unexpected error occurred during style mapping transfer.");
    }
  };

  // AI-Assisted Style Polish and Transfer Pipeline
  const handleRefineStyleWithAi = async (customPrompt?: string) => {
    const promptToUse = customPrompt || refinementPrompt;
    if (!promptToUse.trim()) return;

    setIsRefiningStyle(true);
    setApiError(null);
    setCliLogs(prev => [
      ...prev,
      `[AI REFINEMENT] Initiating prompt refinement: "${promptToUse}"...`
    ]);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }

      const response = await fetch("/api/dox/refine-style", {
        method: "POST",
        headers,
        body: JSON.stringify({
          styleTokens: transferTokens,
          refinementPrompt: promptToUse
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to refine style with AI.");
      }

      const data = await response.json();
      if (data.success && data.tokens) {
        const beforeName = transferTokens.name;
        const updatedTokens = data.tokens;
        
        // Keep or customize name slightly
        if (!updatedTokens.name || updatedTokens.name === beforeName) {
          updatedTokens.name = `${beforeName} (AI Polished)`;
        }

        setTransferTokens(updatedTokens);
        setRefinementPrompt('');

        setCliLogs(prev => [
          ...prev,
          `[AI REFINEMENT SUCCESS] Realigned design aesthetics! Background: ${updatedTokens.colorSystem.background}, font: ${updatedTokens.typography.primaryFont}.`
        ]);

        // Automatically trigger style update mapping with the new tokens
        setIsTransferring(true);
        const transferResponse = await fetch("/api/dox/transfer", {
          method: "POST",
          headers,
          body: JSON.stringify({
            contentMarkdown: documentMarkdown,
            styleTokens: updatedTokens,
            neuralBias: neuralBias
          }),
        });

        if (transferResponse.ok) {
          const transferData = await transferResponse.json();
          if (transferData.success) {
            setStyledOutputHtml(transferData.styledHtml);
            
            // Track alignment actions
            const logItem = {
              id: `refine-log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              agentId: 'dox-ai-copilot',
              type: 'alignment' as const,
              message: `AI refined style using rule: "${promptToUse}"`,
              beforeValue: beforeName,
              afterValue: updatedTokens.name
            };
            setRefinementLogs(prev => [logItem, ...prev]);
          }
        }
      }
      setIsRefiningStyle(false);
    } catch (err: any) {
      console.error("AI Refine Error:", err);
      setIsRefiningStyle(false);
      setApiError(err.message || "Failed to perform AI design polishing.");
    }
  };

  const handleDownloadHtml = () => {
    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${transferTokens.name} - Conformed Document</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: ${transferTokens.colorSystem.background};
      color: ${transferTokens.colorSystem.text};
      font-family: system-ui, -apple-system, sans-serif;
    }
    .dox-output-wrapper {
      max-width: 800px;
      margin: 0 auto;
      padding: ${transferTokens.spacingScale.paddingY} ${transferTokens.spacingScale.paddingX};
    }
  </style>
</head>
<body>
  ${styledOutputHtml}
</body>
</html>`;
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transferTokens.name.replace(/\s+/g, '_').toLowerCase()}_document.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setCliLogs(prev => [...prev, `[EXPORT] Downloaded conformed document as styled HTML specification.`]);
  };

  const handleDownloadWord = () => {
    const htmlWithWordHeaders = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    body {
      background-color: ${transferTokens.colorSystem.background};
      color: ${transferTokens.colorSystem.text};
      font-family: Arial, sans-serif;
    }
    p {
      margin-bottom: ${transferTokens.spacingScale.paragraphSpacing};
    }
  </style>
</head>
<body>
  <div class="dox-output-wrapper">
    ${styledOutputHtml}
  </div>
</body>
</html>`;
    const blob = new Blob([htmlWithWordHeaders], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transferTokens.name.replace(/\s+/g, '_').toLowerCase()}_document.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setCliLogs(prev => [...prev, `[EXPORT] Compiled and exported Microsoft Word Office-compatible styled document.`]);
  };

  // File Upload Handlers for Style Template Document
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleTemplateFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelectChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleTemplateFile(e.target.files[0]);
    }
  };

  // File Upload Handlers for content documents that copy the style of the active/uploaded style template
  const handleContentDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setContentDragActive(true);
    } else if (e.type === "dragleave") {
      setContentDragActive(false);
    }
  };

  const handleContentDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContentDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleContentFile(e.dataTransfer.files[0]);
    }
  };

  const handleContentFileSelectChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleContentFile(e.target.files[0]);
    }
  };

  const handleContentFile = async (file: File) => {
    setIsProcessingContent(true);
    setApiError(null);
    const fileName = file.name;
    const fileExtension = fileName.split('.').pop()?.toLowerCase();

    // Check if file type is acceptable
    if (!['txt', 'md', 'html', 'json', 'pdf', 'docx'].includes(fileExtension || '')) {
      setIsProcessingContent(false);
      setApiError('Unsupported draft document format. Please upload PDF, Microsoft Word, Markdown, HTML, JSON, or plain text files.');
      return;
    }

    setCliLogs(prev => [
      ...prev,
      `[IMPORT] Received unstructured draft document "${fileName}" (${Math.round(file.size / 1024)} KB). Extracting & Applying active style preset "${transferTokens.name}"...`
    ]);

    const isBinary = ['pdf', 'docx'].includes(fileExtension || '');
    const reader = new FileReader();

    reader.onload = async (event) => {
      const fileContent = event.target?.result as string;
      
      try {
        let extractedMarkdown = "";

        if (isBinary) {
          // If binary, we call our backend parser endpoint
          const base64Content = fileContent.split(',')[1];
          const headers: Record<string, string> = { "Content-Type": "application/json" };
          if (geminiApiKey) {
            headers["x-gemini-key"] = geminiApiKey;
          }

          const response = await fetch("/api/dox/parse-draft", {
            method: "POST",
            headers,
            body: JSON.stringify({
              fileBase64: base64Content,
              fileType: fileExtension,
              fileName: fileName
            })
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `Failed to convert ${fileExtension?.toUpperCase()} using AI.`);
          }

          const data = await response.json();
          extractedMarkdown = data.markdown || "";
        } else {
          extractedMarkdown = fileContent;
        }

        setTimeout(() => {
          setDocumentMarkdown(extractedMarkdown);
          setIsProcessingContent(false);

          // Track a new custom raw document option
          const newDoc: DocumentContent = {
            id: `draft-imported-${Date.now()}`,
            title: fileName.length > 18 ? fileName.substring(0, 15) + '...' : fileName,
            category: 'user_uploaded',
            markdown: extractedMarkdown
          };
          setSelectedDocument(newDoc);

          setCliLogs(prev => [
            ...prev,
            `[FORMAT TRANSFER] Automatically conformed layout of draft "${fileName}" to active StyleToken preset: background = ${transferTokens.colorSystem.background}, typography = ${transferTokens.typography.primaryFont}, spacing = ${transferTokens.spacingScale.paddingX}.`
          ]);

          setRefinementLogs([
            {
              id: `content-import-log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              agentId: 'dox-content-importer',
              type: 'alignment',
              message: `AI conformed content from ${fileName} (${fileExtension?.toUpperCase()}) cleanly into style preset: ${transferTokens.name}.`,
              beforeValue: `Previous workspace document content`,
              afterValue: `Active Style Spec: ${transferTokens.name} style`
            }
          ]);
        }, 300);

      } catch (err: any) {
        setIsProcessingContent(false);
        setApiError(err.message || "Draft content translation failed.");
        setCliLogs(prev => [
          ...prev,
          `[ERROR] Content import failed: ${err.message || 'unknown conversion failure'}`
        ]);
      }
    };

    reader.onerror = () => {
      setIsProcessingContent(false);
      setApiError("Draft content file reading failed.");
    };

    if (isBinary) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleTemplateFile = async (file: File) => {
    setIsUploadingTemplate(true);
    setUploadProgress(15);
    setApiError(null);
    const fileName = file.name;
    const fileExtension = fileName.split('.').pop()?.toLowerCase();

    setCliLogs(prev => [
      ...prev,
      `[UPLOAD] Received style template document: "${fileName}" (${Math.round(file.size / 1024)} KB). Initiating parsing...`
    ]);

    // Animate progress indicator
    const progressTimer = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressTimer);
          return 90;
        }
        return prev + Math.floor(Math.random() * 10) + 5;
      });
    }, 150);

    const reader = new FileReader();

    reader.onload = async (event) => {
      const fileContent = event.target?.result as string;
      
      try {
        if (fileExtension === 'json') {
          // Local JSON processing
          setUploadProgress(70);
          const parsed = JSON.parse(fileContent);
          
          // Verify core keys or convert simple JSON styles to standard StyleToken schema
          let tokens: StyleTokenPackage;
          if (parsed.colorSystem && parsed.typography && parsed.spacingScale) {
            tokens = parsed as StyleTokenPackage;
            tokens.name = tokens.name || `JSON Style: ${fileName.replace('.json', '')}`;
          } else {
            tokens = {
              id: `imported-${Date.now()}`,
              name: parsed.name || `JSON Style: ${fileName.replace('.json', '')}`,
              era: parsed.era || 'User Imported JSON Specification',
              description: parsed.description || 'Imported loose parameters automatically upgraded to universal StyleTokens schema.',
              colorSystem: {
                background: parsed.background || parsed.colorSystem?.background || '#FFFFFF',
                text: parsed.text || parsed.colorSystem?.text || '#1E293B',
                accent: parsed.accent || parsed.colorSystem?.accent || '#6366F1',
                secondary: parsed.secondary || parsed.colorSystem?.secondary || '#475569',
                muted: parsed.muted || parsed.colorSystem?.muted || '#F1F5F9',
                border: parsed.border || parsed.colorSystem?.border || '#E2E8F0',
              },
              typography: {
                primaryFont: parsed.primaryFont || parsed.typography?.primaryFont || 'font-sans',
                headingFont: parsed.headingFont || parsed.typography?.headingFont || 'font-display',
                baseSize: parsed.baseSize || parsed.typography?.baseSize || '15px',
                scaleRatio: parseFloat(parsed.scaleRatio) || parsed.typography?.scaleRatio || 1.333,
                lineHeight: parseFloat(parsed.lineHeight) || parsed.typography?.lineHeight || 1.5,
                letterSpacing: parsed.letterSpacing || parsed.typography?.letterSpacing || '-0.01em',
                fontWeightHeading: parsed.fontWeightHeading || parsed.typography?.fontWeightHeading || 'font-bold',
                fontWeightBody: parsed.fontWeightBody || parsed.typography?.fontWeightBody || 'font-normal',
              },
              spacingScale: {
                paddingX: parsed.paddingX || parsed.spacingScale?.paddingX || '36px',
                paddingY: parsed.paddingY || parsed.spacingScale?.paddingY || '36px',
                gap: parsed.gap || parsed.spacingScale?.gap || '24px',
                marginSection: parsed.marginSection || parsed.spacingScale?.marginSection || '48px',
                paragraphSpacing: parsed.paragraphSpacing || parsed.spacingScale?.paragraphSpacing || '14px',
              },
              structuralRules: {
                borderWidth: parsed.borderWidth || parsed.structuralRules?.borderWidth || '1px',
                borderRadius: parsed.borderRadius || parsed.structuralRules?.borderRadius || '4px',
                boxShadow: parsed.boxShadow || parsed.structuralRules?.boxShadow || 'none',
                headerLayout: parsed.headerLayout || parsed.structuralRules?.headerLayout || 'left',
                uppercaseHeadings: parsed.uppercaseHeadings !== undefined ? parsed.uppercaseHeadings : (parsed.structuralRules?.uppercaseHeadings || false),
                gridColumns: parseInt(parsed.gridColumns) || parsed.structuralRules?.gridColumns || 1,
                dividerStyle: parsed.dividerStyle || parsed.structuralRules?.dividerStyle || 'solid',
              }
            };
          }

          clearInterval(progressTimer);
          setUploadProgress(100);

          setTimeout(() => {
            const newTpl: DoxTemplate = {
              id: `custom-json-${Date.now()}`,
              name: tokens.name,
              category: 'business_report',
              categoryLabel: 'Custom JSON',
              description: tokens.description || 'Imported direct style configuration.',
              tokens: tokens,
              sampleMarkdown: `---
SOURCE: "Imported JSON File - ${fileName}"
---
# ${tokens.name} Style Preset Loaded
## Universal StyleToken Protocol applied.

Your uploaded style template has been fully parsed and mounted as an active design specification. You can now edit any individual token in the [StyleTokens] matrix, sync them to Figma/Adobe, or apply standard style transfers.
`
            };

            setCustomTemplates(prev => [newTpl, ...prev]);
            setTransferTokens(tokens);
            setIsUploadingTemplate(false);

            setCliLogs(prev => [
              ...prev,
              `[SUCCESS] Direct StyleToken JSON schema parsed and mounted! Active: "${tokens.name}".`
            ]);
            setRefinementLogs([
              {
                id: `upload-log-${Date.now()}`,
                timestamp: new Date().toISOString(),
                agentId: 'dox-json-importer',
                type: 'reconstruction',
                message: `Parsed direct StyleToken template from file: ${fileName}`,
                beforeValue: `Default system styles`,
                afterValue: tokens.name
              }
            ]);
          }, 400);        } else if (['css', 'html', 'md', 'txt', 'pdf', 'docx'].includes(fileExtension || '')) {
          // Gemini API Text & Visual Analysis
          setUploadProgress(50);
          
          try {
            const isBinary = ['pdf', 'docx'].includes(fileExtension || '');
            const base64Content = isBinary ? fileContent.split(',')[1] : null;

            const headers: Record<string, string> = { "Content-Type": "application/json" };
            if (geminiApiKey) {
              headers["x-gemini-key"] = geminiApiKey;
            }
            
            const requestBody: any = {
              artifactName: `Uploaded Document Style: ${fileName}`,
              fileType: fileExtension
            };

            if (isBinary && base64Content) {
              requestBody.fileBase64 = base64Content;
            } else {
              requestBody.sampleText = fileContent;
            }

            const response = await fetch("/api/dox/analyze", {
              method: "POST",
              headers,
              body: JSON.stringify(requestBody),
            });

            clearInterval(progressTimer);

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}));
              throw new Error(errorData.error || "Failed to analyze document style via Gemini.");
            }
            
            const data = await response.json();
            setUploadProgress(100);

            setTimeout(() => {
              if (data.success && data.tokens) {
                const tokens: StyleTokenPackage = data.tokens;
                tokens.name = tokens.name || `Extracted style from ${fileName}`;
                
                const isMd = fileExtension === 'md' || fileExtension === 'txt';
                
                const newTpl: DoxTemplate = {
                  id: `custom-extracted-${Date.now()}`,
                  name: tokens.name,
                  category: fileExtension === 'css' ? 'academic_paper' : 'business_report',
                  categoryLabel: `Extracted ${fileExtension?.toUpperCase()}`,
                  description: tokens.description || `Aesthetics extracted using Gemini semantic parser of file: ${fileName}.`,
                  tokens: tokens,
                  sampleMarkdown: isMd ? fileContent : `---
SOURCE: "Extracted Design - ${fileName}"
---
# Visual Reconstruction of ${fileName}
## Restored style characteristics successfully parsed.

We isolated visual vectors directly from your raw \`.${fileExtension}\` payload.
This layout uses background ${tokens.colorSystem?.background || 'N/A'}, accent ${tokens.colorSystem?.accent || 'N/A'}, and typographic scale factors calibrated by deep neural alignments.
`
                };

                setCustomTemplates(prev => [newTpl, ...prev]);
                setTransferTokens(tokens);
                if (isMd) {
                  setDocumentMarkdown(fileContent);
                }

                setCliLogs(prev => [
                  ...prev,
                  `[EXTRACT SUCCESS] Extracted StyleTokens from ${fileName} via Gemini neural design archaeology!`,
                  `Constructed token-set: text hex = ${tokens.colorSystem?.text}, headingFont = ${tokens.typography?.headingFont || 'default'}.`
                ]);

                setRefinementLogs([
                  {
                    id: `upload-extract-log-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    agentId: 'dox-gemini-extractor',
                    type: 'alignment',
                    message: `Gemini parsed aesthetic structure of ${fileName} and compiled StyleTokens schema.`,
                    beforeValue: `Plain raw text specification`,
                    afterValue: `Active StyleToken bundle: ${tokens.name}`
                  }
                ]);
              } else {
                throw new Error("Gemini returned invalid StyleTokens structure.");
              }
              setIsUploadingTemplate(false);
            }, 400);

          } catch (err: any) {
            throw err;
          }

        } else {
          throw new Error('Unsupported style template file extension. Please upload a JSON, CSS, HTML, PDF, Word Document, Markdown, or Text document.');
        }

      } catch (err: any) {
        clearInterval(progressTimer);
        setUploadProgress(0);
        setIsUploadingTemplate(false);
        setApiError(err.message || "Could not successfully parse or extract StyleTokens from uploaded document.");
        setCliLogs(prev => [
          ...prev,
          `[ERROR] Failed to compile style template: ${err.message || 'unknown parse failure'}`
        ]);
      }
    };

    reader.onerror = () => {
      clearInterval(progressTimer);
      setUploadProgress(0);
      setIsUploadingTemplate(false);
      setApiError("File reading failed. Please check file access permissions.");
    };

    reader.readAsText(file);
  };

  // Run CLI Simulator
  const handleRunCommand = () => {
    setIsCliExecuting(true);
    setCliLogs(prev => [...prev, `$ ${cliCommand}`]);

    setTimeout(() => {
      let outputLogs: string[] = [];
      if (cliCommand.includes('extract')) {
        outputLogs = [
          `Parsing specimen source and detecting geometry features...`,
          `Identified typography grid system: 2-column constructivist layout.`,
          `Extracted 6 visual color tokens. Found standard paper bleed (#FAF6EF).`,
          `StyleToken manifest generated successfully: swiss1965.json (2.4 KB)`
        ];
      } else if (cliCommand.includes('apply')) {
        outputLogs = [
          `Reading Markdown document payload: eleanor_resume.md`,
          `Importing StyleToken model schema: swiss1965.json`,
          `Running deterministic DOM-tree alignment maps...`,
          `Refining typography boundaries using neural adjustment biased at 35%.`,
          `Success: Transferred document compiled to disk: /output/eleanor_resume_styled.html`
        ];
      } else if (cliCommand.includes('publish')) {
        outputLogs = [
          `Authorizing StyleToken universal package registry...`,
          `Asset: swiss1965.json verified against StyleTokens universal schema block.`,
          `Hashing StyleToken package SHA-256: 41ae8c9f...`,
          `Published successfully to decentralized CDN. Uri: dox://registry/swiss1965@1.0.0`
        ];
      } else {
        outputLogs = [
          `Command unrecognized or unsupported on shared Rust core emulator.`,
          `Type 'dox extract', 'dox apply', or 'dox publish-cdn' to execute.`
        ];
      }

      setCliLogs(prev => [...prev, ...outputLogs]);
      setIsCliExecuting(false);
    }, 1000);
  };

  // Utility to live update StyleToken attributes via sliders/inputs (Tab 3: Playground)
  const handleTokenValueChange = <T extends keyof StyleTokenPackage>(
    category: T,
    key: string,
    value: any
  ) => {
    setTransferTokens(prev => {
      const updatedCategory = { ...(prev[category] as any), [key]: value };
      return {
        ...prev,
        [category]: updatedCategory
      };
    });
  };  return (
    <div className="min-h-screen bg-[#f4f4f7] flex flex-col justify-between relative overflow-hidden text-zinc-900 selection:bg-indigo-500/10 selection:text-indigo-900">
      {/* Visual background details aligning with light professional theme */}
      <div className="absolute inset-0 swiss-grid-bg opacity-100 pointer-events-none" />
      <div className="absolute top-1/6 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/6 left-0 w-[400px] h-[400px] bg-zinc-200/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Header Layout in theme style */}
      <header className="border-b border-zinc-200 bg-white/90 relative z-10 sticky top-0 backdrop-blur-md shadow-xs">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex flex-col xl:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Minimal brutalist design theme logo block */}
            <div className="w-10 h-10 bg-zinc-900 rounded-none flex items-center justify-center shrink-0 shadow-sm">
              <span className="font-black text-xl text-white tracking-widest">D</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-sans font-black text-2xl text-zinc-900 uppercase tracking-tighter">Dox Workspace</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-indigo-600 rounded-none font-bold">v1.0.4-beta</span>
              </div>
              <p className="text-[9px] text-zinc-500 tracking-[0.3em] uppercase font-bold font-sans">Computational Style Infrastructure</p>
            </div>
          </div>

          {/* Core Navigation Items in flat/brutalist buttons style */}
          <nav className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-none border border-zinc-200">
            <button
              onClick={() => setActiveTab('archaeology')}
              className={`flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === 'archaeology' 
                  ? 'bg-zinc-900 text-white font-black' 
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Archaeology
            </button>
            <button
              onClick={() => setActiveTab('transfer')}
              className={`flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === 'transfer' 
                  ? 'bg-zinc-900 text-white font-black' 
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Transfer Studio
            </button>
            <button
              onClick={() => setActiveTab('protocol')}
              className={`flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === 'protocol' 
                  ? 'bg-zinc-900 text-white font-black' 
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              StyleTokens
            </button>
            <button
              onClick={() => setActiveTab('plugins')}
              className={`flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === 'plugins' 
                  ? 'bg-zinc-900 text-white font-black' 
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              Design Plugins
            </button>
            <button
              onClick={() => setActiveTab('developer')}
              className={`flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === 'developer' 
                  ? 'bg-zinc-900 text-white font-black' 
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Developer CLI
            </button>
          </nav>

          {/* Right details with Gemini Key Input */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            <div className="relative flex items-center bg-zinc-50 border border-zinc-200 focus-within:border-indigo-500 rounded-none overflow-hidden transition-all">
              <span className="text-[9px] font-mono font-black text-indigo-600 px-2.5 py-2 uppercase tracking-tight bg-zinc-100 self-stretch flex items-center border-r border-zinc-200">GEMINI API KEY</span>
              <input
                type="password"
                placeholder="ENTER KEY TO ENABLE CLOUD AI..."
                value={geminiApiKey}
                onChange={(e) => handleUpdateApiKey(e.target.value)}
                className="bg-white text-[10px] font-mono px-3 py-2 focus:outline-none w-full sm:w-[220px] text-zinc-800 placeholder-zinc-400 tracking-wider font-bold"
              />
              {geminiApiKey && (
                <button
                  type="button"
                  onClick={() => handleUpdateApiKey('')}
                  className="absolute right-2 text-zinc-400 hover:text-red-500 font-mono text-[9px] font-bold"
                >
                  CLEAR
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div id="gemini-status-badge" className={`flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-bold px-2.5 py-1.5 border rounded-none shrink-0 ${
                geminiApiKey 
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200' 
                  : 'text-amber-700 bg-amber-50 border-amber-200/70 hover:bg-amber-100/50 transition-all font-semibold'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full ${geminiApiKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-550'}`} />
                {geminiApiKey ? 'GEMINI_ACTIVE' : 'LOCAL_DEMO'}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-6 py-6 relative z-10 flex flex-col gap-6">

        {apiError && (
          <div className="bg-red-950/20 border-2 border-red-950 text-red-200 px-5 py-4 flex items-start justify-between gap-4 font-mono text-xs rounded-none transition-all relative overflow-hidden shrink-0">
            <div className="absolute top-0 left-0 bg-red-700 text-white px-2 py-0.5 text-[8px] font-black uppercase tracking-widest leading-none">
              SYSTEM ERROR
            </div>
            <div className="flex items-start gap-3 mt-2.5">
              <span className="font-bold text-sm select-none leading-none shrink-0 text-red-500">⚠️</span>
              <div>
                <span className="font-black block uppercase tracking-wider text-red-450 mb-1">OPERATION FAILURE</span>
                <p className="text-[11px] leading-relaxed text-red-350 font-medium">{apiError}</p>
                {!geminiApiKey && (
                  <p className="mt-2 text-[10px] text-zinc-400">
                    Protip: Input your Gemini API Key in the header field above to unlock live generative intelligence.
                  </p>
                )}
              </div>
            </div>
            <button 
              onClick={() => setApiError(null)}
              className="text-red-400 hover:text-white font-black hover:bg-red-900/40 border border-red-900 px-3 py-1.5 transition-all text-[9px] uppercase tracking-wider self-center mt-2"
            >
              DISMISS
            </button>
          </div>
        )}
        
        {/* Animated Views based on activeTab */}
        <AnimatePresence mode="wait">
          
          {/* TAB 1: STYLE ARCHAEOLOGY (EXTRACTION WORKSPACE) */}
          {activeTab === 'archaeology' && (
            <motion.div
              key="archaeology"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6"
            >
                       {/* Left Column: Selector of Scanned Specimen Artifacts */}
              <div className="xl:col-span-4 flex flex-col gap-6">
                
                {/* Brand Thesis brief */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 relative overflow-hidden shadow-xs">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-none blur-2xl pointer-events-none" />
                  <h3 className="font-sans font-black text-sm text-zinc-900 uppercase tracking-widest flex items-center gap-2 mb-3 border-b border-zinc-150 pb-2">
                    <Compass className="w-4 h-4 text-indigo-600" />
                    Perceptual Archaeology
                  </h3>
                  <p className="text-xs text-zinc-650 leading-relaxed mb-5">
                    Visual style should be a decoupled, universal entity. Choose a degraded design specimen below to trigger deep computational reconstruction, isolating formatting vectors from raw layout structures.
                  </p>
                  
                  {/* Selectors list */}
                  <div className="flex flex-col gap-1.5">
                    {ARCHAEOLOGY_ARTIFACTS.map((artifact) => (
                      <button
                        key={artifact.id}
                        onClick={() => setSelectedArtifact(artifact)}
                        className={`w-full p-4 rounded-none border text-left transition-all flex items-start justify-between group ${
                          selectedArtifact.id === artifact.id
                            ? 'bg-zinc-100 border-zinc-900 text-zinc-900 font-bold shadow-xs'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider group-hover:text-zinc-900 transition-colors">
                              {artifact.name}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-zinc-450 block mt-1">
                            {artifact.origin} • {artifact.estimatedDate}
                          </span>
                        </div>
                        <ChevronRight className={`w-4 h-4 text-zinc-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all ${
                          selectedArtifact.id === artifact.id ? 'translate-x-1 text-indigo-600' : ''
                        }`} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Archaeology Specs Metadata Block */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
                    <span className="text-xs font-sans font-black text-zinc-900 tracking-wider uppercase">Degradation Audit</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-50 border border-indigo-200/50 text-indigo-700 rounded-none flex items-center gap-1 font-bold">
                      <Hash className="w-3 h-3" /> DEGRADED
                    </span>
                  </div>
                  
                  <div className="text-xs space-y-3 font-sans">
                    <div>
                      <span className="text-zinc-400 block text-[9px] font-mono uppercase tracking-wider font-bold">Specimen Name</span>
                      <span className="text-zinc-905 font-black text-sm">{selectedArtifact.name}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block text-[9px] font-mono uppercase tracking-wider font-bold">Physical Provenance</span>
                      <span className="text-zinc-700 font-semibold">{selectedArtifact.origin} (est. {selectedArtifact.estimatedDate})</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block text-[9px] font-mono uppercase tracking-wider font-bold">Restoration Challenge Notes</span>
                      <p className="text-zinc-650 leading-relaxed mt-1 text-[11px]">
                        {selectedArtifact.degradationInfo}
                      </p>
                    </div>
                  </div>

                  {/* Extract Action trigger block - FLAT BULLETPROOF CONTRAST BUTTON */}
                  <div className="mt-2 pt-4 border-t border-zinc-150">
                    <button
                      onClick={handleExtractWithGemini}
                      disabled={isScanning}
                      className="w-full h-12 bg-zinc-900 text-white font-black text-xs font-sans tracking-widest uppercase hover:bg-indigo-600 hover:text-white transition-colors duration-200 flex items-center justify-center gap-2 rounded-none shadow-sm active:scale-[0.98] disabled:opacity-50"
                    >
                      {isScanning ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          RUNNING NEURAL RESTORATION...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" />
                          EXTRACT STYLETOKENS (GEMINI AI)
                        </>
                      )}
                    </button>
                  </div>
                </div>

              </div>

              {/* Right/Mid Columns: Archaeological Virtual Scanner Grid & Extracted Token representation */}
              <div className="xl:col-span-8 flex flex-col lg:grid lg:grid-cols-12 gap-6">
                
                {/* Virtual Archeology Specimen Canvas with detected boxes (Col Span 7) */}
                <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-none p-5 flex flex-col justify-between shadow-xs min-h-[500px] relative overflow-hidden">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3 mb-4">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                      <Layout className="w-4 h-4 text-indigo-600" />
                      Visual Archeology Canvas
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider">Perceptual Overlay</span>
                  </div>

                  {/* Scanned Card representation detailing interactive blocks */}
                  <div className="flex-1 bg-zinc-50 border border-zinc-200 rounded-none p-4 relative flex flex-col justify-center items-center min-h-[360px] cursor-default">
                    {/* Background Swiss Grid lines inside */}
                    <div className="absolute inset-0 swiss-grid-accent opacity-25 pointer-events-none" />
                    
                    {/* Simulated Document representation */}
                    <div 
                       className="w-full max-w-sm aspect-[4/5] p-6 relative rounded-none shadow-xl transition-all duration-300 overflow-hidden text-left"
                      style={{
                        backgroundColor: selectedArtifact.styleResult.colorSystem?.background || '#ffffff',
                        boxShadow: '0 15px 35px -12px rgba(0,0,0,0.15)',
                        border: `2px solid ${selectedArtifact.styleResult.colorSystem?.border || '#ccc'}`
                      }}
                    >
                      {/* Bounding Box Highlights overlaid */}
                      {selectedArtifact.boundingBoxes.map((box) => (
                        <div
                          key={box.id}
                          onMouseEnter={() => setHoveredBox(box.id)}
                          onMouseLeave={() => setHoveredBox(null)}
                          className={`absolute border transition-all duration-200 flex flex-col justify-between p-1 select-none ${
                            hoveredBox === box.id 
                              ? 'bg-indigo-500/10 border-indigo-500 border-2 z-20 shadow-xs' 
                              : 'bg-zinc-200/20 border-zinc-300/40 z-10'
                          }`}
                          style={{
                            left: `${box.x}%`,
                            top: `${box.y}%`,
                            width: `${box.width}%`,
                            height: `${box.height}%`,
                          }}
                        >
                          <span className={`text-[8px] font-mono leading-none tracking-tight px-1 py-0.5 rounded-none inline-block w-fit truncate max-w-full ${
                            hoveredBox === box.id 
                              ? 'bg-indigo-600 text-white font-bold' 
                              : 'bg-zinc-800/90 text-white'
                          }`}>
                            {box.label}
                          </span>
                          
                          {/* Inner scanner details shown if hovered */}
                          {hoveredBox === box.id && (
                            <div className="absolute top-full left-0 mt-1 bg-white border border-indigo-500 text-zinc-900 rounded-none p-2 w-44 shadow-lg text-[8px] space-y-0.5 pointer-events-none z-30 font-mono">
                              <p className="text-indigo-600 font-bold truncate">Confidence: {(box.confidence * 100).toFixed(0)}%</p>
                              <p className="text-zinc-550 truncate">Detect: {box.type}</p>
                              <p className="text-zinc-700 line-clamp-2 leading-normal">{box.value}</p>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Graphic/Typographical Layout represented Inside (Mimics historic elements) */}
                      <div className="w-full h-full flex flex-col justify-between py-2 text-left pointer-events-none">
                        <div>
                          <p className="font-mono text-[9px] text-[#D12D1B] font-bold">STAATLICHES BAUHAUS WEIMAR</p>
                          <h1 className="font-display font-extrabold text-[#111317] text-2xl tracking-tighter mt-1 uppercase">
                            MANIF...
                          </h1>
                          <p className="font-mono text-[8px] text-gray-500 mt-0.5 font-semibold">WEIMAR, DE 1923 PROTOCOL</p>
                        </div>

                        <div className="space-y-1.5 my-4">
                          <div className="h-0.5 bg-[#111317] w-full" />
                          <div className="h-0.5 bg-[#D12D1B] w-2/3" />
                          <p className="text-[#111317] text-[8px] leading-snug font-sans truncate">
                            "Das Endziel aller bildnerischen Tätigkeit ist der Bau!"
                          </p>
                          <div className="h-2 bg-gray-200 w-full rounded-sm" />
                          <div className="h-2 bg-gray-200 w-5/6 rounded-sm" />
                        </div>

                        <div className="flex items-center gap-1.5 pt-2 border-t border-gray-300">
                          <span className="w-3 h-3 bg-[#D12D1B] rounded-full inline-block" />
                          <span className="w-3 h-3 bg-[#E09F14] rounded-full inline-block" />
                          <span className="w-3 h-3 bg-[#111317] rounded-full inline-block" />
                          <span className="text-[7px] text-gray-400 font-mono ml-auto">PROT-B-1923</span>
                        </div>
                      </div>
                    </div>

                    {/* Laser scanning line shown during scanner progress */}
                    {isScanning && (
                      <motion.div 
                        initial={{ top: '0%' }}
                        animate={{ top: '100%' }}
                        transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                        className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_10px_2px_rgba(99,102,241,0.5)] z-20 pointer-events-none" 
                      />
                    )}
                  </div>

                  {/* Scanning instructions/indicators beneath */}
                  <div className="mt-4 flex items-center gap-3 bg-zinc-50 border border-zinc-200 p-4 rounded-none">
                    <Info className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    <p className="text-[11px] text-zinc-650 leading-normal font-sans">
                      Hover over scanning blocks to view reconstructed layout coordinates, optical scale factors, and color palette bounds in real-time.
                    </p>
                  </div>

                </div>

                {/* Extracted StyleTokens JSON representation (Col Span 5) */}
                <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-none p-5 flex flex-col justify-between shadow-xs min-h-[500px]">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3 mb-4">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                      <Code className="w-4 h-4 text-indigo-600" />
                      Compiled StyleTokens
                    </span>
                    <span className="text-[10px] bg-zinc-100 text-indigo-600 border border-zinc-200 font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-none">JSON</span>
                  </div>

                  {/* Schema Inspector */}
                  <div className="flex-1 bg-zinc-50 border border-zinc-200 rounded-none p-3.5 font-mono text-xs overflow-y-auto max-h-[340px] text-indigo-700 leading-relaxed scrollbar-thin">
                    <pre className="text-[10px]">
                      {JSON.stringify(extractedTokens, null, 2)}
                    </pre>
                  </div>

                  {/* Quick Export/Apply actions below */}
                  <div className="mt-4 pt-4 border-t border-zinc-150 flex items-center justify-between gap-3">
                    <span className="text-[10px] text-zinc-400 font-mono uppercase font-bold">Standard Universal Protocol Schema</span>
                    <button
                      onClick={() => {
                        setTransferTokens(extractedTokens);
                        setActiveTab('transfer');
                        setCliLogs(prev => [
                          ...prev,
                          `[NAV] StyleTokens for "${extractedTokens.name}" exported to Active Studio context.`
                        ]);
                      }}
                      className="px-4 py-2 bg-zinc-50 border border-zinc-200 hover:border-zinc-350 hover:bg-zinc-100 text-zinc-800 hover:text-black rounded-none text-xs font-mono uppercase tracking-wider transition-all duration-200 flex items-center gap-1.5 group select-none"
                    >
                      Apply in Studio
                      <ArrowRight className="w-3 h-3 text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                    </button>
                  </div>
                </div>

              </div>

            </motion.div>
          )}

          {/* TAB 2: STYLE REFINEMENT STUDIO (STYLE TRANSFER) */}
          {activeTab === 'transfer' && (
            <motion.div
              key="transfer"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6"
            >
              
              {/* Pre-built & Custom StyleTemplates Library Section */}
              <div className="xl:col-span-12 bg-white border border-zinc-200 rounded-none p-6 shadow-xs relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-50/5 rounded-none blur-3xl pointer-events-none" />
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-zinc-150 pb-4 mb-5 gap-3">
                  <div>
                    <h3 className="font-sans font-black text-sm text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Dox Document Templates & Style Library
                    </h3>
                    <p className="text-xs text-zinc-550 mt-1">
                      Upload your own style template or select from the pre-built library designed for corporate, editorial, and technical specifications.
                    </p>
                  </div>
                  <span className="text-[9px] font-mono px-2 py-1 bg-zinc-50 border border-zinc-200 text-indigo-600 font-bold uppercase tracking-widest self-start md:self-auto shrink-0">
                    {4 + customTemplates.length} Styles Loaded
                  </span>
                </div>

                {/* Templates Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  
                  {/* Drag and Drop Style Upload Card */}
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed flex flex-col justify-between transition-all rounded-none p-4 min-h-[220px] select-none text-center ${
                      dragActive 
                        ? 'border-indigo-600 bg-indigo-50/20' 
                        : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50/45 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex-1 flex flex-col justify-center items-center p-3">
                      {isUploadingTemplate ? (
                        <div className="w-full flex flex-col items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mb-3" />
                          <span className="text-[10px] font-mono uppercase tracking-widest font-black text-indigo-600">
                            parsing blueprint...
                          </span>
                          <div className="w-full bg-zinc-200 h-1 mt-3 rounded-none overflow-hidden max-w-[120px]">
                            <div 
                              className="bg-indigo-600 h-1 transition-all duration-300" 
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <label className="cursor-pointer group flex flex-col items-center justify-center w-full h-full">
                          <Upload className="w-7 h-7 text-zinc-400 group-hover:text-indigo-600 transition-colors mb-2" />
                          <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-wide group-hover:text-indigo-600 transition-colors block">
                            Upload Style Doc
                          </span>
                          <span className="text-[9px] text-zinc-450 font-mono mt-1 px-1 py-0.5 uppercase tracking-tight block">
                            Drag & Drop or Click
                          </span>
                          <span className="text-[8px] text-zinc-400 font-sans mt-2 block leading-relaxed max-w-[150px]">
                            Supports <strong className="font-bold text-zinc-700">PDF</strong>, <strong className="font-bold text-zinc-700">DOCX</strong>, <strong className="font-bold text-zinc-700">JSON</strong>, <strong className="font-bold text-zinc-700">CSS</strong>, <strong className="font-bold text-zinc-700">HTML/Text</strong>
                          </span>
                          <input 
                            type="file" 
                            accept=".json,.css,.html,.md,.txt,.pdf,.docx"
                            onChange={handleFileSelectChange}
                            className="hidden" 
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Render Custom (Uploaded) and Prebuilt Templates */}
                  {[...customTemplates, ...PREBUILT_TEMPLATES].map((tpl) => {
                    const isActive = transferTokens.name === tpl.tokens.name;
                    return (
                      <div 
                        key={tpl.id}
                        className={`relative border flex flex-col justify-between transition-all rounded-none p-4 group select-none ${
                          isActive 
                            ? 'bg-zinc-50 border-zinc-900 shadow-md ring-1 ring-zinc-900/5' 
                            : 'bg-zinc-50 hover:bg-zinc-100/50 border-zinc-200 hover:border-zinc-350'
                        }`}
                      >
                        {/* Decorative Palette Strip */}
                        <div className="absolute top-0 left-0 right-0 h-1 flex">
                          <div className="flex-1" style={{ backgroundColor: tpl.tokens.colorSystem.background }} />
                          <div className="flex-1" style={{ backgroundColor: tpl.tokens.colorSystem.accent }} />
                          <div className="flex-1" style={{ backgroundColor: tpl.tokens.colorSystem.secondary }} />
                          <div className="flex-1" style={{ backgroundColor: tpl.tokens.colorSystem.border }} />
                        </div>

                        {/* Card Header */}
                        <div className="pt-2">
                          <div className="flex items-center justify-between gap-1.5 mb-1.5">
                            <span className="text-[9px] font-mono px-1.5 py-0.5 bg-white border border-zinc-200 text-indigo-600 rounded-none font-bold uppercase tracking-wider">
                              {tpl.categoryLabel}
                            </span>
                            {isActive && (
                              <span className="text-[8px] font-mono px-1.5 py-0.5 bg-indigo-600 text-white rounded-none font-black uppercase tracking-wider animate-pulse">
                                Active
                              </span>
                            )}
                          </div>
                          <h4 className="font-sans font-black text-xs text-zinc-900 tracking-tight transition-all uppercase mt-1">
                            {tpl.name}
                          </h4>
                          <p className="text-[10px] text-zinc-550 mt-1.5 leading-relaxed font-sans line-clamp-3">
                            {tpl.description}
                          </p>
                        </div>

                        {/* Card Actions */}
                        <div className="mt-4 pt-4 border-t border-zinc-150 flex flex-col gap-1.5">
                          <button
                            onClick={() => {
                              setTransferTokens(tpl.tokens);
                              // Log custom actions:
                              setCliLogs(prev => [
                                ...prev,
                                `[STYLE] Loaded StyleToken bundle "${tpl.tokens.name}". Dynamic typography schema bound in memory.`
                              ]);
                              // Generate specific refinement logs
                              const actionLogs = tpl.category === 'business_report' ? [
                                { id: 'ref-r1-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Applied business-style left-aligned tabular column layout.', beforeValue: 'Static layout spec', afterValue: 'Asymmetric 1-column' },
                                { id: 'ref-r2-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'hierarchy', message: 'Initialized formal corporate typography tracking pairs.', beforeValue: 'Pre-set typography parameters', afterValue: 'Major-third scale system' },
                              ] : tpl.category === 'marketing_brochure' ? [
                                { id: 'ref-m1-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Calculated high impact aesthetic gutters with 32px constraints.', beforeValue: 'Neutral margins', afterValue: 'Expanded print padding' },
                                { id: 'ref-m2-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'hierarchy', message: 'Forced block uppercase headings formatting.', beforeValue: 'Lower-cased visual labels', afterValue: 'True upper-cased labels' },
                              ] : tpl.category === 'invoice' ? [
                                { id: 'ref-i1-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Aligned vertical margins for ledger tabular entries.', beforeValue: 'Editorial double line-breaks', afterValue: '10px compact padding-Y scale' },
                                { id: 'ref-i2-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'contrast', message: 'Activated monospace coding format with digital blue highlighting guides.', beforeValue: 'Pure monochromatic font scale', afterValue: 'Double system contrast' },
                              ] : [
                                { id: 'ref-a1-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Centered thesis markers over central geometry.', beforeValue: 'Left block columns', afterValue: 'Centered chapter tags' },
                                { id: 'ref-a2-t', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Relaxed literary paragraph height and spacing parameters.', beforeValue: 'System layout grids', afterValue: 'Traditional academic manuscript' },
                              ];
                              setRefinementLogs(actionLogs.map((log, idx) => ({
                                id: `tpl-log-${idx}-${tpl.id}`,
                                timestamp: log.timestamp,
                                agentId: log.agentId,
                                type: log.type as any,
                                message: log.message,
                                beforeValue: log.beforeValue,
                                afterValue: log.afterValue
                              })));
                            }}
                            className={`w-full py-2 text-[9px] font-mono uppercase tracking-wider font-extrabold border transition-all select-none cursor-pointer flex items-center justify-center gap-1.5 ${
                              isActive 
                                ? 'bg-zinc-900 border-zinc-900 text-white hover:bg-zinc-800' 
                                : 'bg-white border-zinc-200 hover:border-zinc-350 text-zinc-700 hover:text-black'
                            }`}
                          >
                            <Sparkles className="w-3 h-3 text-indigo-600" />
                            Apply Style Only
                          </button>
                          
                          <button
                            onClick={() => {
                              setTransferTokens(tpl.tokens);
                              setDocumentMarkdown(tpl.sampleMarkdown);
                              // Log custom actions:
                              setCliLogs(prev => [
                                ...prev,
                                `[TEMPLATING] Injected complete "${tpl.name}" sample dataset and loaded universal formatting parameters: borderWidth = ${tpl.tokens.structuralRules.borderWidth}, grid = ${tpl.tokens.structuralRules.gridColumns}-col.`
                              ]);
                              // Generate specific refinement logs
                              const actionLogs = tpl.category === 'business_report' ? [
                                { id: 'ref-r1', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Applied business-style left-aligned tabular column layout.', beforeValue: 'Static layout spec', afterValue: 'Asymmetric 1-column' },
                                { id: 'ref-r2', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'hierarchy', message: 'Initialized formal corporate typography tracking pairs.', beforeValue: 'Pre-set typography parameters', afterValue: 'Major-third scale system' },
                                { id: 'ref-r3', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Synchronized fiscal summaries grid padding.', beforeValue: 'Default alignment', afterValue: 'Symmetrical grids' }
                              ] : tpl.category === 'marketing_brochure' ? [
                                { id: 'ref-m1', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Calculated high impact aesthetic gutters with 32px constraints.', beforeValue: 'Neutral margins', afterValue: 'Expanded print padding' },
                                { id: 'ref-m2', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'hierarchy', message: 'Forced block uppercase headings formatting.', beforeValue: 'Lower-cased visual labels', afterValue: 'True upper-cased labels' },
                                { id: 'ref-m3', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Triggered constructivist asymmetric column partitions.', beforeValue: 'Aligned grids', afterValue: 'Asymmetrical columns' }
                              ] : tpl.category === 'invoice' ? [
                                { id: 'ref-i1', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Aligned vertical margins for ledger tabular entries.', beforeValue: 'Editorial double line-breaks', afterValue: '10px compact padding-Y scale' },
                                { id: 'ref-i2', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'contrast', message: 'Activated monospace coding format with digital blue highlighting guides.', beforeValue: 'Pure monochromatic font scale', afterValue: 'Double system contrast' },
                                { id: 'ref-i3', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Cleaned layout canvas background tone to absolute layout white.', beforeValue: 'Natural aging specimen colors', afterValue: '#FFFFFF' }
                              ] : [
                                { id: 'ref-a1', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'alignment', message: 'Centered thesis markers over central geometry.', beforeValue: 'Left block columns', afterValue: 'Centered chapter tags' },
                                { id: 'ref-a2', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'spacing', message: 'Relaxed literary paragraph height and spacing parameters.', beforeValue: 'System layout grids', afterValue: 'Traditional academic manuscript' },
                                { id: 'ref-a3', timestamp: new Date().toISOString(), agentId: 'dox-tpl-compiler', type: 'contrast', message: 'Employed antique ink gall contrast ratios for optimum paper readability.', beforeValue: 'High digital screen black', afterValue: '#292524' }
                              ];
                              setRefinementLogs(actionLogs.map((log, idx) => ({
                                id: `tpl-log-${idx}-${tpl.id}`,
                                timestamp: log.timestamp,
                                agentId: log.agentId,
                                type: log.type as any,
                                message: log.message,
                                beforeValue: log.beforeValue,
                                afterValue: log.afterValue
                              })));
                            }}
                            className="w-full py-2 text-[9px] font-mono text-white bg-zinc-900 hover:bg-indigo-600 transition-all uppercase tracking-wider font-extrabold select-none cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                          >
                            <FileText className="w-3 h-3 text-white" />
                            Load Content & Style
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Left Column: Input Panel - Markdown editing & Target Tokens setup (Col 4) */}
              <div className="xl:col-span-4 flex flex-col gap-6">
                        {/* Content selector */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      Raw Content Payload
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wide">Unstructured Markdown</span>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1.5 select-none">
                    {RAW_DOCUMENTS.map((doc) => (
                      <button
                        key={doc.id}
                        onClick={() => setSelectedDocument(doc)}
                        className={`px-3 py-1.5 text-[10px] font-mono whitespace-nowrap border rounded-none tracking-tight transition-all select-none uppercase font-bold cursor-pointer ${
                          selectedDocument.id === doc.id
                            ? 'bg-zinc-900 border-zinc-900 text-white'
                            : 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-zinc-200/55 hover:text-black'
                        }`}
                      >
                        {doc.title}
                      </button>
                    ))}
                  </div>

                  {/* Content dropzone / file selector */}
                  <div 
                    onDragEnter={handleContentDrag}
                    onDragOver={handleContentDrag}
                    onDragLeave={handleContentDrag}
                    onDrop={handleContentDrop}
                    className={`border border-dashed p-3 text-center transition-all duration-200 outline-none select-none rounded-none ${
                      contentDragActive 
                        ? 'border-indigo-600 bg-indigo-50/20' 
                        : 'border-zinc-200 hover:border-zinc-300 bg-zinc-50/50'
                    }`}
                  >
                    {isProcessingContent ? (
                      <div className="flex items-center justify-center gap-2 py-1.5">
                        <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                        <span className="text-[10px] font-mono text-indigo-600 uppercase font-black tracking-widest animate-pulse">
                          IMPORTING GRAPH...
                        </span>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center justify-center w-full">
                        <div className="flex items-center gap-1.5 justify-center">
                          <Upload className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="text-[10px] font-sans font-black text-zinc-900 uppercase tracking-widest">
                            Apply Style to Draft Document
                          </span>
                        </div>
                        <span className="text-[8px] text-zinc-450 font-sans mt-0.5 leading-snug">
                          Drop PDF, Word, MD or HTML draft here. Preserves active style <strong className="font-bold text-indigo-600">{transferTokens.name}</strong>.
                        </span>
                        <input 
                          type="file" 
                          accept=".txt,.md,.html,.json,.pdf,.docx"
                          onChange={handleContentFileSelectChange}
                          className="hidden" 
                        />
                      </label>
                    )}
                  </div>

                  {/* Code Area */}
                  <textarea
                    value={documentMarkdown}
                    onChange={(e) => setDocumentMarkdown(e.target.value)}
                    className="w-full h-44 bg-zinc-50 border border-zinc-200 rounded-none p-3.5 font-mono text-xs text-zinc-800 focus:outline-none focus:border-zinc-405 focus:bg-white resize-none leading-relaxed text-left"
                  />
                  
                  {/* Select targeted Style Tokens preset */}
                  <div className="space-y-2 mt-2">
                    <label className="text-[9px] font-mono text-zinc-400 uppercase block font-bold tracking-wider text-left">Refinement Target Blueprint</label>
                    <div className="grid grid-cols-2 gap-2 select-none">
                      {ARCHAEOLOGY_ARTIFACTS.map((art) => (
                        <button
                          key={art.id}
                          onClick={() => setTransferTokens(art.styleResult as StyleTokenPackage)}
                          className={`p-3 border rounded-none text-left transition-all truncate text-xs font-mono relative uppercase font-bold cursor-pointer ${
                            transferTokens.name === art.styleResult.name
                              ? 'bg-indigo-50 border-indigo-305 text-indigo-850 shadow-xs'
                              : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100 text-zinc-550'
                          }`}
                        >
                          {art.styleResult.name}
                          {transferTokens.name === art.styleResult.name && (
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-indigo-600" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Neural Refinement Slider Parameters */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-indigo-600" />
                      Neural Alignment Bias
                    </span>
                    <span className="text-xs font-mono text-indigo-600 font-bold">{neuralBias}%</span>
                  </div>

                  <div className="space-y-2 pt-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={neuralBias}
                      onChange={(e) => setNeuralBias(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-zinc-100 border border-zinc-200 rounded-none appearance-none cursor-pointer accent-indigo-600"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-zinc-400 uppercase font-bold">
                      <span>Strict CSS</span>
                      <span>Adaptive Fluidity</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-zinc-600 leading-normal bg-zinc-50 border border-zinc-200 p-4 rounded-none font-sans text-left">
                    {neuralBias <= 25 && "Defers strictly to conservative CSS formatting variables mapping directly onto markdown tags."}
                    {neuralBias > 25 && neuralBias <= 70 && "Interprets visual spacing alignments intelligently, compensating for column grid variations and text densities automatically."}
                    {neuralBias > 70 && "Maximizes creative layout refinement. Deep structure reconstruction occurs to guarantee museum-level visual balance across varied media devices."}
                  </p>

                  {/* Transfer Action button - SOLID CONTRAST BLOCK */}
                  <button
                    onClick={handleTransferWithGemini}
                    disabled={isTransferring}
                    className="w-full h-12 mt-2 bg-zinc-900 text-white font-black text-xs font-sans tracking-widest uppercase hover:bg-indigo-600 hover:text-white rounded-none transition-all duration-200 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50 select-none"
                  >
                    {isTransferring ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        RUNNING NEURAL TRANSFER...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 fill-current" />
                        EXECUTE STYLE TRANSFER
                      </>
                    )}
                  </button>
                </div>

              </div>

              {/* Right/Mid Column: Styled Visual Outputs & Neural Agent operation logs (Col 8) */}
              <div className="xl:col-span-8 flex flex-col gap-6">
                
                {/* Visual rendering panel */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col justify-between shadow-xs relative min-h-[500px]">
                  <div className="flex items-center justify-between border-b border-zinc-200 pb-3 mb-4">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-indigo-600" />
                      Rendered Target Outlet
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-zinc-400 uppercase font-bold tracking-wider">Live Custom Style:</span>
                      <span className="text-[10px] font-mono px-2.5 py-1 bg-zinc-50 border border-zinc-200 text-indigo-600 font-bold uppercase tracking-wider rounded-none">
                        {transferTokens.name}
                      </span>
                    </div>
                  </div>

                  {/* Conversion & Export Actions bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 p-3 mb-4 text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-sans font-black text-zinc-900 uppercase tracking-wider">Convert to desired format:</span>
                      <span className="text-[9px] font-mono text-zinc-450 italic">Style complete? Export polished document</span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={handleDownloadHtml}
                        className="px-2.5 py-1 text-[10px] bg-white hover:bg-zinc-900 hover:text-white text-zinc-800 border border-zinc-300 font-mono font-black uppercase tracking-wider transition-colors duration-150 cursor-pointer"
                        title="Download full HTML page reflecting extracted StyleTokens"
                      >
                        Save HTML
                      </button>
                      <button
                        onClick={handleDownloadWord}
                        className="px-2.5 py-1 text-[10px] bg-white hover:bg-zinc-900 hover:text-white text-zinc-800 border border-zinc-300 font-mono font-black uppercase tracking-wider transition-colors duration-150 cursor-pointer"
                        title="Export styled outline matching Microsoft Word Office layout"
                      >
                        Export Word (.doc)
                      </button>
                      <button
                        onClick={() => window.print()}
                        className="px-2.5 py-1 text-[10px] bg-indigo-600 font-bold text-white border border-transparent font-mono uppercase tracking-wider hover:bg-zinc-900 transition-colors duration-150 cursor-pointer"
                        title="Save styled layout perfectly on paper or PDF view using printer layouts"
                      >
                        Print / PDF
                      </button>
                    </div>
                  </div>

                  {/* Real Render Container Sandbox */}
                  <div className="flex-1 bg-white border border-zinc-200 rounded-none p-3.5 relative flex flex-col overflow-y-auto max-h-[550px] scrollbar-thin text-left">
                    <div 
                      className="flex-1 min-h-[440px] transition-all"
                      dangerouslySetInnerHTML={{ __html: styledOutputHtml }}
                    />
                    
                    {isTransferring && (
                      <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center gap-3 backdrop-blur-md z-30">
                        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                        <p className="text-xs font-mono text-indigo-600 font-bold uppercase tracking-widest">Compiling StyleTokens transfer AST maps...</p>
                      </div>
                    )}
                  </div>

                  {/* AI Style Polishing Co-Pilot Panel */}
                  <div className="mt-4 p-4 bg-zinc-50 border border-zinc-200 rounded-none text-left">
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="text-[10px] font-sans font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        AI Style Polishing Co-pilot
                      </span>
                      <span className="text-[8px] font-mono text-zinc-450 uppercase">Incremental Refinement</span>
                    </div>
                    
                    <p className="text-[10px] text-zinc-550 mb-3 leading-relaxed">
                      Enter aesthetic adjustments (e.g. <strong className="font-bold text-zinc-700">"make background cream and double paragraph spacing"</strong> or <strong className="font-bold text-zinc-700">"use wider sans font with solid left-border quotes"</strong>) to automatically refine the active style tokens.
                    </p>

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input 
                          type="text" 
                          value={refinementPrompt}
                          onChange={(e) => setRefinementPrompt(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRefineStyleWithAi();
                          }}
                          disabled={isRefiningStyle}
                          placeholder="Enter polishing prompt (e.g., 'vintage theme with larger headings')"
                          className="w-full text-xs font-mono placeholder-zinc-400 border border-zinc-300 px-3 py-2 bg-white focus:outline-none focus:border-zinc-900 pr-10"
                        />
                        {isRefiningStyle && (
                          <RefreshCw className="absolute right-3 top-2.5 w-3.5 h-3.5 text-indigo-600 animate-spin" />
                        )}
                      </div>
                      <button 
                        onClick={() => handleRefineStyleWithAi()}
                        disabled={isRefiningStyle || !refinementPrompt.trim()}
                        className="px-4 py-2 bg-indigo-600 text-white font-mono text-xs font-black uppercase tracking-wider hover:bg-zinc-900 duration-150 disabled:bg-zinc-150 disabled:text-zinc-400 select-none shrink-0"
                      >
                        Refine
                      </button>
                    </div>
                    
                    {/* Quick Preset Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      <span className="text-[9px] font-mono text-zinc-400 uppercase mr-1">Quick ideas:</span>
                      {[
                        "Vintage cream layout with serif headings",
                        "High contrast coding rules with neon highlights",
                        "Maximum geometric padding and space",
                        "Clean centered minimalist list layout"
                      ].map((idea) => (
                        <button
                          key={idea}
                          onClick={() => handleRefineStyleWithAi(idea)}
                          disabled={isRefiningStyle}
                          className="text-[9px] font-mono border border-zinc-200 text-zinc-650 hover:border-indigo-600 hover:text-indigo-600 bg-white px-2 py-1 transition-colors"
                        >
                          +{idea}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic Agent Log Ticker representing neural actions */}
                  <div className="mt-4 pt-4 border-t border-zinc-150">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block mb-3">Neural Refinement Actions Checklist</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[160px] overflow-y-auto scrollbar-thin">
                      {refinementLogs.map((log) => (
                        <div key={log.id} className="bg-zinc-50 border border-zinc-200 p-3 rounded-none text-[11px] leading-relaxed relative overflow-hidden group text-left">
                          {/* Colored dot representation */}
                          <div className={`absolute top-3 left-2.5 w-1.5 h-1.5 rounded-full ${
                            log.type === 'spacing' ? 'bg-indigo-600' : log.type === 'hierarchy' ? 'bg-amber-550' : 'bg-zinc-400'
                          }`} />
                          
                          <div className="pl-4">
                            <span className="font-mono text-[9px] text-zinc-450 uppercase font-bold tracking-wider block">{log.type} Adjustment Agent</span>
                            <p className="text-zinc-800 font-bold mt-0.5 leading-snug">{log.message}</p>
                            <div className="flex items-center gap-1.5 mt-1.5 text-[9px] font-mono text-zinc-450 border-t border-zinc-150 pt-1">
                              <span className="line-through truncate max-w-[120px] text-zinc-400">{log.beforeValue}</span>
                              <ChevronRight className="w-3 h-3 text-indigo-600 shrink-0" />
                              <span className="text-indigo-600 truncate max-w-[140px] font-bold">{log.afterValue}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>

            </motion.div>
          )}

          {/* TAB 3: STYLETOKEN PROTOCOL PLAYGROUND (UNIVERSAL SCHEMA) */}
          {activeTab === 'protocol' && (
            <motion.div
              key="protocol"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6"
            >
              
              {/* Left Column: Visual Customizer Inputs (Col 5) */}
              <div className="xl:col-span-5 bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
                  <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-indigo-600" />
                    StyleToken Matrix Editor
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider">Real-time Schema Modulator</span>
                </div>

                {/* Grid of customizations */}
                <div className="space-y-4 overflow-y-auto max-h-[580px] pr-1.5 scrollbar-thin text-left">
                  
                  {/* Category 1: Color System */}
                  <div className="space-y-3 bg-zinc-50/50 border border-zinc-200 p-4 rounded-none">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase block tracking-widest">Color system mappings</span>
                    <div className="grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Background Canvas</label>
                        <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-none p-1.5">
                          <input 
                            type="color" 
                            value={transferTokens.colorSystem.background} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'background', e.target.value)}
                            className="w-5 h-5 bg-transparent border-0 rounded-none cursor-pointer shrink-0"
                          />
                          <input 
                            type="text" 
                            value={transferTokens.colorSystem.background} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'background', e.target.value)}
                            className="w-full bg-transparent font-mono text-[10px] text-zinc-800 focus:outline-none focus:text-black"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Primary Text Line</label>
                        <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-none p-1.5">
                          <input 
                            type="color" 
                            value={transferTokens.colorSystem.text} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'text', e.target.value)}
                            className="w-5 h-5 bg-transparent border-0 rounded-none cursor-pointer shrink-0"
                          />
                          <input 
                            type="text" 
                            value={transferTokens.colorSystem.text} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'text', e.target.value)}
                            className="w-full bg-transparent font-mono text-[10px] text-zinc-800 focus:outline-none focus:text-black"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Accent Highlight</label>
                        <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-none p-1.5">
                          <input 
                            type="color" 
                            value={transferTokens.colorSystem.accent} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'accent', e.target.value)}
                            className="w-5 h-5 bg-transparent border-0 rounded-none cursor-pointer shrink-0"
                          />
                          <input 
                            type="text" 
                            value={transferTokens.colorSystem.accent} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'accent', e.target.value)}
                            className="w-full bg-transparent font-mono text-[10px] text-zinc-800 focus:outline-none focus:text-black"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Divider Lines</label>
                        <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-none p-1.5">
                          <input 
                            type="color" 
                            value={transferTokens.colorSystem.border} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'border', e.target.value)}
                            className="w-5 h-5 bg-transparent border-0 rounded-none cursor-pointer shrink-0"
                          />
                          <input 
                            type="text" 
                            value={transferTokens.colorSystem.border} 
                            onChange={(e) => handleTokenValueChange('colorSystem', 'border', e.target.value)}
                            className="w-full bg-transparent font-mono text-[10px] text-zinc-800 focus:outline-none focus:text-black"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category 2: Typography parameters */}
                  <div className="space-y-3 bg-zinc-50/50 border border-zinc-200 p-4 rounded-none">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase block tracking-widest">Typography metrics</span>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Scale Ratio</label>
                        <select
                          value={transferTokens.typography.scaleRatio}
                          onChange={(e) => handleTokenValueChange('typography', 'scaleRatio', parseFloat(e.target.value))}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-800 font-mono focus:outline-none"
                        >
                          <option value="1.2">1.200 (Minor Third)</option>
                          <option value="1.25">1.250 (Major Third)</option>
                          <option value="1.333">1.333 (Perfect Fourth)</option>
                          <option value="1.414">1.414 (Augmented Fourth)</option>
                          <option value="1.5">1.500 (Perfect Fifth)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Base Font Scale</label>
                        <select
                          value={transferTokens.typography.baseSize}
                          onChange={(e) => handleTokenValueChange('typography', 'baseSize', e.target.value)}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-800 font-mono focus:outline-none"
                        >
                          <option value="13px">13px Micro</option>
                          <option value="14px">14px Compact</option>
                          <option value="15px">15px Swiss Standard</option>
                          <option value="16px">16px Classic</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Heading Font Block</label>
                        <select
                          value={transferTokens.typography.headingFont}
                          onChange={(e) => handleTokenValueChange('typography', 'headingFont', e.target.value)}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-800 font-mono focus:outline-none"
                        >
                          <option value="font-display">Space Grotesk</option>
                          <option value="font-sans">Inter UI</option>
                          <option value="font-mono">JetBrains Mono</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Line Height Scale</label>
                        <input
                          type="number"
                          step="0.05"
                          min="1.2"
                          max="1.8"
                          value={transferTokens.typography.lineHeight}
                          onChange={(e) => handleTokenValueChange('typography', 'lineHeight', parseFloat(e.target.value))}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-800 font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Category 3: Spacing & Grid Structures */}
                  <div className="space-y-3 bg-zinc-50/50 border border-zinc-200 p-4 rounded-none">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase block tracking-widest">Spacing boundaries</span>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-zinc-500 block mb-1 uppercase font-bold tracking-wider">Padding-X Edge</label>
                        <select
                          value={transferTokens.spacingScale.paddingX}
                          onChange={(e) => handleTokenValueChange('spacingScale', 'paddingX', e.target.value)}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-850 font-mono focus:outline-none"
                        >
                          <option value="24px">24px Compact</option>
                          <option value="36px">36px Wide</option>
                          <option value="48px">48px Swiss Standard</option>
                          <option value="64px">64px Large Margins</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-550 block mb-1 uppercase font-bold tracking-wider">Grid Columns</label>
                        <select
                          value={transferTokens.structuralRules.gridColumns}
                          onChange={(e) => handleTokenValueChange('structuralRules', 'gridColumns', parseInt(e.target.value))}
                          className="w-full bg-white border border-zinc-200 rounded-none p-2 text-[11px] text-zinc-850 font-mono focus:outline-none"
                        >
                          <option value="1">1 Column (Manuscript)</option>
                          <option value="2">2 Columns (Half-Grid)</option>
                          <option value="3">3 Columns (Modular)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                </div>

              </div>

              {/* Right Column: Schema Code Outputs & Developer Integration codeblocks (Col 7) */}
              <div className="xl:col-span-7 flex flex-col gap-6">
                
                {/* Visual preview block mapping live Custom adjustments instantly */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 shadow-xs flex flex-col justify-between min-h-[300px]">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3 mb-4">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-indigo-600" />
                      Playground Rendering Canvas
                    </span>
                    <span className="text-[10px] text-indigo-600 bg-zinc-50 border border-zinc-200 font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-none">Dynamic Update</span>
                  </div>

                  {/* Real Render Container Sandbox */}
                  <div className="bg-white rounded-none border border-zinc-200 p-4 overflow-y-auto max-h-[340px] scrollbar-thin text-left">
                    <div 
                      className="min-h-[180px]"
                      dangerouslySetInnerHTML={{ __html: styledOutputHtml }}
                    />
                  </div>
                </div>

                {/* Multilingual universal code integration blocks */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Code className="w-4 h-4 text-indigo-600" />
                      Universal StyleTokens Protocol Export
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider">Multiple compilation targets</span>
                  </div>

                  {/* Export Options Tabs */}
                  <div className="grid grid-cols-4 gap-2">
                    <button className="p-3 border border-zinc-900 bg-zinc-900 rounded-none font-mono text-[10px] uppercase font-bold text-white focus:outline-none select-none cursor-pointer">
                      Standard JSON
                    </button>
                    <button className="p-3 border border-zinc-200 bg-zinc-50 rounded-none font-mono text-[10px] uppercase font-bold text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 focus:outline-none select-none cursor-pointer">
                      CSS Blueprint
                    </button>
                    <button className="p-3 border border-zinc-200 bg-zinc-50 rounded-none font-mono text-[10px] uppercase font-bold text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 focus:outline-none select-none cursor-pointer">
                      Tailwind Config
                    </button>
                    <button className="p-3 border border-zinc-200 bg-zinc-50 rounded-none font-mono text-[10px] uppercase font-bold text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 focus:outline-none select-none cursor-pointer">
                      Rust Struct
                    </button>
                  </div>

                  {/* Rendered stylesheet previews */}
                  <div className="bg-zinc-50 border border-zinc-200 rounded-none p-4 font-mono text-xs text-indigo-700 leading-relaxed overflow-x-auto text-left">
                    <p className="text-zinc-400 text-[9px] font-bold uppercase tracking-widest mb-2">/* token-manifest.json universal StyleToken Package format */</p>
                    <pre className="text-[10px]">{`{
  "protocol": "StyleTokens/v1.0.0",
  "hash": "42fe54cba8ff62",
  "meta": { "name": "${transferTokens.name}" },
  "colorSystem": ${JSON.stringify(transferTokens.colorSystem, null, 2)}
}`}</pre>
                  </div>

                </div>

              </div>

            </motion.div>
          )}

          {/* TAB 4: DEVELOPER HUB & CLI SIMULATOR */}
          {activeTab === 'developer' && (
            <motion.div
              key="developer"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6"
            >
              
              {/* Left Column: Shared Rust Core Architecture spec with Tauri & Svelte details (Col 5) */}
              <div className="xl:col-span-5 flex flex-col gap-6">
                
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs text-left">
                  <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
                    <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-indigo-600" />
                      Modular Architecture
                    </span>
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-150 font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-none">Rust + Tauri Core</span>
                  </div>

                  <p className="text-xs text-zinc-650 leading-relaxed mb-1 font-sans">
                    Dox leverages a performant, static-safe **shared Rust compiler Core**. Under the hood, Rust handles binary serializations, PDF parsing matrices, and layout math, while lightweight Svelte & Tauri environments deliver a zero-retention native experience.
                  </p>

                  <div className="space-y-3 font-mono text-xs text-zinc-800 select-none">
                    <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-none flex items-center justify-between">
                      <span className="text-zinc-700 font-bold uppercase">1. Cargo Styles Engine</span>
                      <span className="text-[11px] text-indigo-600 font-bold font-mono">dox_core::ast</span>
                    </div>
                    <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-none flex items-center justify-between">
                      <span className="text-zinc-700 font-bold uppercase">2. StyleToken Decoder</span>
                      <span className="text-[11px] text-indigo-600 font-bold font-mono">dox_core::token</span>
                    </div>
                    <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-none flex items-center justify-between">
                      <span className="text-zinc-700 font-bold uppercase">3. Neural Alignment</span>
                      <span className="text-[11px] text-indigo-600 font-bold font-mono">dox_core::neural</span>
                    </div>
                  </div>
                </div>

                {/* Developer CLI Commands Reference Sheet */}
                <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-3 shadow-xs text-left">
                  <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest block mb-2">Quick-Inject CLI Commands</span>
                  
                  <div className="space-y-2 select-none">
                    <button
                      onClick={() => setCliCommand('dox extract --source swiss-manual.png --out-token swiss1965.json')}
                      className="w-full text-left p-4 bg-zinc-50 border border-zinc-200 hover:border-zinc-400 rounded-none font-mono text-xs group tracking-tight transition-all cursor-pointer"
                    >
                      <span className="text-indigo-600 group-hover:underline font-bold">dox extract --source ...</span>
                      <p className="text-[10px] text-zinc-400 mt-1 uppercase font-bold">Detect visual style bounds & export token schema</p>
                    </button>
                    
                    <button
                      onClick={() => setCliCommand('dox apply eleanor_resume.md --style swiss1965.json')}
                      className="w-full text-left p-4 bg-zinc-50 border border-zinc-200 hover:border-zinc-400 rounded-none font-mono text-xs group tracking-tight transition-all cursor-pointer"
                    >
                      <span className="text-indigo-600 group-hover:underline font-bold">dox apply DOCUMENT --style ...</span>
                      <p className="text-[10px] text-zinc-400 mt-1 uppercase font-bold">Format markdown content using custom StyleTokens</p>
                    </button>

                    <button
                      onClick={() => setCliCommand('dox publish-cdn swiss1965.json')}
                      className="w-full text-left p-4 bg-zinc-50 border border-zinc-200 hover:border-zinc-400 rounded-none font-mono text-xs group tracking-tight transition-all cursor-pointer"
                    >
                      <span className="text-indigo-600 group-hover:underline font-bold">dox publish-cdn TOKENS</span>
                      <p className="text-[10px] text-zinc-400 mt-1 uppercase font-bold">Deploy global token block for cdn pipelines</p>
                    </button>
                  </div>
                </div>

              </div>

              {/* Right Column: Dynamic Terminal CLI Simulator (Col 7) */}
              <div className="xl:col-span-7 bg-white border border-zinc-200 rounded-none p-6 flex flex-col justify-between shadow-xs min-h-[500px]">
                <div className="flex items-center justify-between border-b border-zinc-150 pb-3 mb-4">
                  <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-indigo-600 animate-pulse" />
                    Dox Core Terminal Emulator
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider">Simulated Sandbox</span>
                </div>

                {/* Simulated CLI Terminal View */}
                <div className="flex-1 bg-zinc-50 border border-zinc-200 rounded-none p-5 font-mono text-xs leading-relaxed overflow-y-auto max-h-[380px] text-zinc-700 flex flex-col gap-1.5 scrollbar-thin text-left">
                  {cliLogs.map((log, idx) => (
                    <div key={idx} className="whitespace-pre-wrap">
                      {log.startsWith('$') ? (
                        <span className="text-zinc-900 font-extrabold">{log}</span>
                      ) : log.startsWith('[SCAN SUCCESS]') || log.startsWith('[TRANSFER SUCCESS]') ? (
                        <span className="text-indigo-650 font-black uppercase tracking-tight">{log}</span>
                      ) : (
                        <span className="text-zinc-500 font-medium">{log}</span>
                      )}
                    </div>
                  ))}
                  {isCliExecuting && (
                    <span className="animate-pulse block mt-1 text-indigo-600 font-bold">█ Executing style-transfer compiler...</span>
                  )}
                </div>

                {/* Input prompt and execution trigger */}
                <div className="mt-4 pt-4 border-t border-zinc-150 flex gap-3">
                  <span className="font-mono text-xs text-zinc-400 flex items-center shrink-0 border-r border-zinc-200 pr-3">dox_core $</span>
                  <input
                    type="text"
                    value={cliCommand}
                    onChange={(e) => setCliCommand(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRunCommand();
                    }}
                    className="flex-1 bg-zinc-50 border border-zinc-200 rounded-none px-3.5 py-2 font-mono text-xs focus:outline-none focus:border-indigo-600 text-zinc-800"
                  />
                  <button
                    onClick={handleRunCommand}
                    disabled={isCliExecuting}
                    className="px-6 py-2 bg-zinc-900 text-white hover:bg-indigo-600 rounded-none font-sans text-xs font-black uppercase tracking-widest transition-all shrink-0 select-none cursor-pointer"
                  >
                    Run Spec
                  </button>
                </div>

              </div>

            </motion.div>
          )}

          {/* TAB 5: DESIGN TOOL PLUGINS WORKSPACE (FIGMA & ADOBE) */}
          {activeTab === 'plugins' && (
            <motion.div
              key="plugins"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <PluginWorkspace 
                currentTokens={transferTokens} 
                geminiApiKey={geminiApiKey}
                setApiError={setApiError}
                onSyncTokensToDox={(newTokens) => {
                  setTransferTokens(newTokens);
                  // Direct terminal CLI synchronizer injection
                  setCliLogs(prev => [
                    ...prev,
                    `[SYNC SUCCESS] WebSocket Gateway channel synced remote design spec payload: "${newTokens.name}".`,
                    `[SYNC SUCCESS] StyleTokens background canvas re-cached: ${newTokens.colorSystem.background}. Ready inside active Refinement Studio context.`
                  ]);
                }} 
              />
            </motion.div>
          )}

        </AnimatePresence>

      </main>

      {/* Styled Footer */}
      <footer className="border-t border-zinc-850 bg-zinc-950 py-6 mt-10">
        <div className="max-w-[1600px] mx-auto px-6 text-center text-zinc-550 flex flex-col md:flex-row items-center justify-between text-[10px] font-mono font-bold tracking-widest gap-4">
          <p>DOX DOCUMENT INTELLIGENCE PLATFORM • STYLETOKENS UNIVERSAL PROTOCOL SPEC</p>
          <div className="flex gap-4 uppercase">
            <span className="hover:text-indigo-450 cursor-pointer transition-colors">Rust Core</span>
            <span>•</span>
            <span className="hover:text-indigo-450 cursor-pointer transition-colors">Tauri Standard</span>
            <span>•</span>
            <span className="hover:text-indigo-450 cursor-pointer transition-colors">StyleTokens API</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
