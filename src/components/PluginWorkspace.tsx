/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Share2, 
  Code, 
  Terminal, 
  Layers, 
  CheckCircle2, 
  Info,
  Sliders, 
  Download, 
  RefreshCw, 
  Play, 
  ArrowRight, 
  Clipboard,
  ChevronRight,
  Database,
  Search,
  Hash
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StyleTokenPackage } from '../types';
import { FIGMA_TEMPLATES, ADOBE_TEMPLATES, CodeTemplate } from '../pluginData';

interface PluginWorkspaceProps {
  currentTokens: StyleTokenPackage;
  onSyncTokensToDox: (newTokens: StyleTokenPackage) => void;
  geminiApiKey: string;
  setApiError: (err: string | null) => void;
}

export default function PluginWorkspace({ currentTokens, onSyncTokensToDox, geminiApiKey, setApiError }: PluginWorkspaceProps) {
  // Selected Design Suite toggle
  const [suite, setSuite] = useState<'figma' | 'adobe'>('figma');

  // Interactive Code Viewer tab
  const [activeCodeTab, setActiveCodeTab] = useState<number>(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Figma Simulator State
  const [figmaSelectedLayer, setFigmaSelectedLayer] = useState<string>('Frame-Container-01');
  const [figmaCanvasTheme, setFigmaCanvasTheme] = useState<StyleTokenPackage>(currentTokens);
  const [isFigmaTransferring, setIsFigmaTransferring] = useState<boolean>(false);
  const [figmaLogs, setFigmaLogs] = useState<string[]>([
    "Figma CLI listener on port 3105: Listening...",
    "Awaiting client interaction in Figma canvas viewport."
  ]);

  // Simulated Figma Layers in active context of mockup
  const figmaLayers = [
    { id: 'Frame-Container-01', name: 'Layout Container Frame', type: 'FRAME', bg: figmaCanvasTheme.colorSystem.background, borderColor: figmaCanvasTheme.colorSystem.border, borderSize: figmaCanvasTheme.structuralRules.borderWidth },
    { id: 'H1-Heading-Box', name: 'Constructivist Header Text', type: 'TEXT', font: figmaCanvasTheme.typography.headingFont, size: figmaCanvasTheme.typography.baseSize, uppercase: figmaCanvasTheme.structuralRules.uppercaseHeadings, color: figmaCanvasTheme.colorSystem.accent },
    { id: 'Section-Body-Text', name: 'Column Paragraph Block', type: 'TEXT', font: figmaCanvasTheme.typography.primaryFont, size: figmaCanvasTheme.typography.baseSize, uppercase: false, color: figmaCanvasTheme.colorSystem.text },
    { id: 'Divider-Border-Line', name: 'Grid Separation Rule', type: 'RECTANGLE', bg: figmaCanvasTheme.colorSystem.secondary, height: figmaCanvasTheme.structuralRules.borderWidth },
  ];

  // Selected Figma Layer Properties for sidebar UI
  const activeFigmaLayer = figmaLayers.find(l => l.id === figmaSelectedLayer) || figmaLayers[0];

  // Adobe Simulator states
  const [adobeTool, setAdobeTool] = useState<'illustrator' | 'photoshop'>('illustrator');
  const [adobeActiveProject, setAdobeActiveProject] = useState<string>('vintage_academic_mechanics.ai');
  const [adobeSwatches, setAdobeSwatches] = useState<{ name: string; hex: string }[]>([
    { name: 'Paper Base', hex: '#F7F3E3' },
    { name: 'Carbon Ink', hex: '#1C1917' },
    { name: 'Litho Crimson', hex: '#BF360C' },
    { name: 'Warm Ochre', hex: '#E65100' }
  ]);
  const [isAdobeTransferring, setIsAdobeTransferring] = useState<boolean>(false);
  const [adobeLogs, setAdobeLogs] = useState<string[]>([
    "Adobe CEP Service Gateway listening on localhost:3105/api/sync...",
    "Awaiting Character Style and Swatch selection broadcasts."
  ]);

  // Daemon WebSocket simulation logger states
  const [daemonActive, setDaemonActive] = useState<boolean>(true);
  const [daemonLogs, setDaemonLogs] = useState<string[]>([
    "⚙️ DOX_DAEMON_SERVICE: Port 3105 WebSocket channels fully spawned on thread x86_64.",
    "⚙️ Local listeners established for Illustrator CEP, Photoshop CC, and Figma UI.",
    "⚙️ Status: Waiting for remote design environment push signals..."
  ]);
  const [isSimulatingExternalPush, setIsSimulatingExternalPush] = useState<boolean>(false);

  // Sync active canvas theme when currentTokens change on parent
  useEffect(() => {
    setFigmaCanvasTheme(currentTokens);
  }, [currentTokens]);

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Trigger Style Extractor from simulated Figma Selection
  const handleExtractFigmaStyles = async () => {
    setIsFigmaTransferring(true);
    setFigmaLogs(prev => [...prev, `[EXTRACT] Reading Figma node metadata for pointer: "${figmaSelectedLayer}" ...`]);
    setApiError(null);

    const layerDescription = `Figma workspace active node extraction metrics:
    - Layer ID: "${figmaSelectedLayer}"
    - Selected Node Name: "${activeFigmaLayer.name}"
    - Node Type: "${activeFigmaLayer.type}"
    - Active Background Paint Color Hint: "${activeFigmaLayer.bg || 'none'}"
    - Accent Paint Spec Color Hint: "${activeFigmaLayer.color || 'none'}"
    - Border / Separation rules: "${activeFigmaLayer.borderSize || 'none'}"`;

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }

      const response = await fetch("/api/dox/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          sampleText: layerDescription,
          artifactName: `Figma Artboard Node (${activeFigmaLayer.name})`
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Figma style extraction failed.");
      }

      const data = await response.json();
      if (data.success && data.tokens) {
        setFigmaCanvasTheme(data.tokens);
        onSyncTokensToDox(data.tokens);
        setFigmaLogs(prev => [
          ...prev,
          `[EXTRACT SUCCESS] Successfully structured Figma layer styles using Gemini generative AI!`,
          `[EXTRACT SUCCESS] Extracted background paint: ${data.tokens.colorSystem?.background}, accent: ${data.tokens.colorSystem?.accent}, headings: ${data.tokens.typography?.headingFont || 'default'}.`
        ]);
        setDaemonLogs(prev => [
          ...prev,
          `📡 [INBOUND] Port 3105 received live StyleTokens stream from Figma: "${data.tokens.name}"`
        ]);
      }
    } catch (err: any) {
      console.error("Figma Extract Error:", err);
      setFigmaLogs(prev => [...prev, `[EXTRACT ERROR] ${err.message}`]);
      setApiError(err.message || "Figma style extraction failed.");
    } finally {
      setIsFigmaTransferring(false);
    }
  };

  // Push active token models from Dox into the Figma Artboard Space
  const handlePushTokensToFigma = () => {
    setIsFigmaTransferring(true);
    setFigmaLogs(prev => [...prev, `[PUSH] Serializing "${currentTokens.name}" StyleTokens packet...`]);

    setTimeout(() => {
      setFigmaCanvasTheme(currentTokens);
      setFigmaLogs(prev => [
        ...prev,
        `[PUSH SUCCESS] Dispatched payloads to Figma code.ts API.`,
        `[PUSH SUCCESS] Updated backgrounds, cornerRadius (${currentTokens.structuralRules.borderRadius}) and font base dimensions in real-time!`
      ]);

      setDaemonLogs(prev => [
        ...prev,
        `📡 [OUTBOUND] Port 3105 broadcasted StyleTokens template "${currentTokens.name}" to Client Figma Instance`
      ]);

      setIsFigmaTransferring(false);
    }, 1000);
  };

  const handleHarvestAdobeSwatches = async () => {
    setIsAdobeTransferring(true);
    setAdobeLogs(prev => [...prev, `[CEP] Executing characterStyle and Swatches sweep over Active ${adobeTool} canvas...`]);
    setApiError(null);

    const adobeSelectionDescription = `Adobe CC Workspace swatches extraction details:
    - Suite Tool: "${adobeTool}"
    - Active Document Project File: "${adobeActiveProject}"
    - Current Native Swatches: ${adobeSwatches.map(s => `${s.name}: ${s.hex}`).join(', ')}`;

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }

      const response = await fetch("/api/dox/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          sampleText: adobeSelectionDescription,
          artifactName: `Adobe CC Project Swatches (${adobeActiveProject})`
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Adobe CC style harvest failed.");
      }

      const data = await response.json();
      if (data.success && data.tokens) {
        // Overwrite Adobe Swatches representing the inject
        setAdobeSwatches([
          { name: 'Dox Bg', hex: data.tokens.colorSystem?.background || '#FAF6EF' },
          { name: 'Dox Text', hex: data.tokens.colorSystem?.text || '#111317' },
          { name: 'Dox Accent', hex: data.tokens.colorSystem?.accent || '#D12D1B' },
          { name: 'Dox Second', hex: data.tokens.colorSystem?.secondary || '#E09F14' },
        ]);
        onSyncTokensToDox(data.tokens);
        setAdobeLogs(prev => [
          ...prev,
          `[CEP SUCCESS] Successfully harvested and structured swatches using Gemini API!`,
          `[CEP SUCCESS] Mapped background ${data.tokens.colorSystem?.background} and accent ${data.tokens.colorSystem?.accent} to your CC palette.`
        ]);
        setDaemonLogs(prev => [
          ...prev,
          `📡 [INBOUND] Port 3105 received live Adobe CC swatches telemetry manifest`
        ]);
      }
    } catch (err: any) {
      console.error("Adobe CC Harvest Error:", err);
      setAdobeLogs(prev => [...prev, `[CEP ERROR] ${err.message}`]);
      setApiError(err.message || "Adobe CC style harvest failed.");
    } finally {
      setIsAdobeTransferring(false);
    }
  };

  const handlePushActiveToAdobe = () => {
    setIsAdobeTransferring(true);
    setAdobeLogs(prev => [...prev, `[CEP] Running ExtendScript mapping block: Converting Styles...`]);

    setTimeout(() => {
      // Update local Adobe Swatches representing the inject
      setAdobeSwatches([
        { name: 'Dox Bg', hex: currentTokens.colorSystem.background },
        { name: 'Dox Text', hex: currentTokens.colorSystem.text },
        { name: 'Dox Accent', hex: currentTokens.colorSystem.accent },
        { name: 'Dox Second', hex: currentTokens.colorSystem.secondary },
      ]);

      setAdobeLogs(prev => [
        ...prev,
        `[CEP SUCCESS] Overwrote CC Illustrator Swatches registers inside active document.`,
        `[CEP SUCCESS] Applied typeface spacing parameters: Font size equivalent to ${currentTokens.typography.baseSize}.`
      ]);

      setDaemonLogs(prev => [
        ...prev,
        `📡 [OUTBOUND] Dispatched design swatch update: applied "${currentTokens.name}" to Illustrator Document`
      ]);

      setIsAdobeTransferring(false);
    }, 1000);
  };

  // Simulates WebSocket auto-receive event from external designer push
  const handleSimulateExternalPush = async () => {
    setIsSimulatingExternalPush(true);
    setDaemonLogs(prev => [...prev, `📡 [SOCKET EVENT] Remote Designer triggered a swatches export event...`]);
    setApiError(null);

    const remoteDescription = `Inbound external remote designer broadcast trigger:
    - Design Movement Classification: Retro 1985 Constructive Computer-Generated Artboard
    - Palette focus: High energy color scales, phosphor borders, deep dark monitor slate backdrops, and raw terminal monospace vibes.`;

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiApiKey) {
        headers["x-gemini-key"] = geminiApiKey;
      }

      const response = await fetch("/api/dox/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          sampleText: remoteDescription,
          artifactName: `Remote Broadcast Spec (Retro 1985 CC)`
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Remote StyleToken payload extraction failed.");
      }

      const data = await response.json();
      if (data.success && data.tokens) {
        onSyncTokensToDox(data.tokens);
        setDaemonLogs(prev => [
          ...prev,
          `📡 [SUCCESS] Decoded remote inbound payload: name "${data.tokens.name}". Saved to active memory buffers.`,
          `📡 Status: Active & Connected. Synchronized tokens to workspace.`
        ]);
      }
    } catch (err: any) {
      console.error("Remote push error:", err);
      setDaemonLogs(prev => [...prev, `📡 [SOCKET ERROR] Failed to stream remote tokens: ${err.message}`]);
      setApiError(err.message || "Remote payload generation failed.");
    } finally {
      setIsSimulatingExternalPush(false);
    }
  };

  const activeTemplates: CodeTemplate[] = suite === 'figma' ? FIGMA_TEMPLATES : ADOBE_TEMPLATES;
  const currentTemplate = activeTemplates[activeCodeTab] || activeTemplates[0];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      
      {/* LEFT COLUMN: DESIGN ENVIRONMENT SIMULATORS (Col 5) */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        
        {/* Tool Selector Panel Header */}
        <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs relative overflow-hidden text-left">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-none blur-2xl pointer-events-none" />
          
          <h3 className="font-sans font-black text-xs text-zinc-900 uppercase tracking-widest flex items-center gap-2 mb-1 border-b border-zinc-150 pb-3">
            <Share2 className="w-4 h-4 text-indigo-600" />
            StyleToken Design Integrations
          </h3>

          <p className="text-[11px] text-zinc-600 leading-relaxed mb-1">
            Dox implements seamless style synchronizations with standard vector-design ecosystems. Select your workspace client below to launch the sandbox simulation and export or apply templates effortlessly.
          </p>

          {/* Integration Selection Switch buttons */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-50 border border-zinc-200 select-none">
            <button
              onClick={() => { setSuite('figma'); setActiveCodeTab(0); }}
              className={`py-3 text-[11px] font-mono text-center uppercase tracking-widest font-bold transition-all cursor-pointer ${
                suite === 'figma'
                  ? 'bg-zinc-900 text-white font-black'
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              Figma Desktop Plugin
            </button>
            <button
              onClick={() => { setSuite('adobe'); setActiveCodeTab(0); }}
              className={`py-3 text-[11px] font-mono text-center uppercase tracking-widest font-bold transition-all cursor-pointer ${
                suite === 'adobe'
                  ? 'bg-zinc-900 text-white font-black'
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              Adobe Creative Cloud
            </button>
          </div>
        </div>

        {/* MOCK FIGMA SIMULATOR CANVAS VIEW */}
        {suite === 'figma' && (
          <div className="bg-white border border-zinc-200 rounded-none p-5 flex flex-col gap-5 shadow-xs text-left">
            <div className="flex items-center justify-between border-b border-zinc-150 pb-2.5">
              <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">Simulated Figma Canvas</span>
              <span className="text-[9px] text-[#F24E1E] bg-[#F24E1E]/10 border border-[#F24E1E]/30 font-mono px-2 py-0.5 rounded-none font-bold uppercase">FIGMA_SDK_V1.1</span>
            </div>

            {/* Simulated Desktop Figma Canvas Area */}
            <div className="bg-zinc-100/40 p-4 border border-zinc-200 rounded-none min-h-[220px] relative flex flex-col justify-center items-center overflow-hidden">
              <div className="absolute inset-0 figma-grid opacity-15 pointer-events-none" />
              
              {/* Interactive Mock Figma Element Box */}
              <div 
                className="w-full max-w-[280px] p-5 border shadow-xs transition-all duration-300 relative text-left"
                style={{
                  backgroundColor: figmaCanvasTheme.colorSystem.background,
                  borderColor: figmaCanvasTheme.colorSystem.border,
                  borderWidth: figmaCanvasTheme.structuralRules.borderWidth,
                  borderRadius: figmaCanvasTheme.structuralRules.borderRadius,
                  boxShadow: figmaCanvasTheme.structuralRules.boxShadow
                }}
              >
                {/* Active Layer Bounding box pointer on top of figma mockup */}
                <div className="absolute -top-3 -left-3 bg-indigo-600 text-white font-mono text-[8px] px-1.5 py-0.5 font-bold uppercase tracking-widest shadow-md">
                  Active Frame: {figmaSelectedLayer}
                </div>

                <h2 
                  className={`font-display mb-2 text-[#D12D1B] ${figmaCanvasTheme.structuralRules.uppercaseHeadings ? 'uppercase' : ''}`}
                  style={{
                    color: figmaCanvasTheme.colorSystem.accent,
                    fontSize: figmaCanvasTheme.typography.headingFont === 'font-mono' ? '18px' : '22px',
                    fontFamily: figmaCanvasTheme.typography.headingFont === 'font-display' ? 'var(--font-display)' : 'sans-serif',
                    fontWeight: 800
                  }}
                >
                  Figma Layer Title
                </h2>

                <p 
                  className="text-gray-900 leading-relaxed text-xs"
                  style={{
                    color: figmaCanvasTheme.colorSystem.text,
                    fontFamily: figmaCanvasTheme.typography.primaryFont === 'font-mono' ? 'var(--font-mono)' : 'var(--font-sans)',
                  }}
                >
                  This is a simulated layout frame within the Figma workspace rendering client properties in Dox schema.
                </p>

                <div 
                  className="h-1 bg-zinc-400 mt-3"
                  style={{
                    backgroundColor: figmaCanvasTheme.colorSystem.secondary,
                    height: figmaCanvasTheme.structuralRules.borderWidth
                  }}
                />
              </div>
            </div>

            {/* Interactive Object Layer Selector list */}
            <div className="space-y-2 select-none">
              <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">Select Canvas Node element</span>
              
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                {figmaLayers.map((layer) => (
                  <button
                    key={layer.id}
                    onClick={() => setFigmaSelectedLayer(layer.id)}
                    className={`p-2.5 text-left border text-[10px] uppercase font-bold truncate transition-all cursor-pointer ${
                      figmaSelectedLayer === layer.id
                        ? 'bg-zinc-900 border-zinc-900 text-white font-bold'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
                    }`}
                  >
                    ● {layer.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Layer Property Inspector View panel */}
            <div className="bg-zinc-50 border border-zinc-200 p-3.5 rounded-none space-y-2 font-mono text-[10px] text-zinc-650 select-none">
              <p className="font-bold text-zinc-400 uppercase pb-1.5 border-b border-zinc-200">Figma Inspector properties</p>
              <div className="grid grid-cols-2 gap-2 leading-tight">
                <div>Node ID: <span className="text-zinc-850 font-bold">{activeFigmaLayer.id}</span></div>
                <div>Node Type: <span className="text-zinc-850 font-bold">{activeFigmaLayer.type}</span></div>
                <div>Hex Paint: <span className="text-zinc-850 font-bold">{activeFigmaLayer.bg || activeFigmaLayer.color || 'none'}</span></div>
                <div>Borders: <span className="text-zinc-850 font-bold">{activeFigmaLayer.borderSize || 'N/A'}</span></div>
              </div>
            </div>

            {/* Simulation Actions */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-200 select-none">
              <button
                onClick={handleExtractFigmaStyles}
                disabled={isFigmaTransferring}
                className="py-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-650 hover:text-zinc-900 transition-all text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-650" />
                Dox Extract
              </button>
              <button
                onClick={handlePushTokensToFigma}
                disabled={isFigmaTransferring}
                className="py-3 bg-zinc-900 hover:bg-indigo-650 text-white transition-all text-[10px] font-mono font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Inject to Figma
              </button>
            </div>

            {/* Figma Console Output logs */}
            <div className="bg-zinc-50 border border-zinc-200 p-3 h-28 overflow-y-auto font-mono text-[10px] text-indigo-700 space-y-1.5 scrollbar-thin text-left">
              {figmaLogs.map((log, idx) => (
                <div key={idx} className="whitespace-pre-wrap leading-tight">
                  {log.startsWith('[EXTRACT') || log.startsWith('[PUSH') ? (
                    <span className="text-indigo-650 font-bold">{log}</span>
                  ) : (
                    <span className="text-zinc-450">{log}</span>
                  )}
                </div>
              ))}
              {isFigmaTransferring && <span className="animate-pulse block text-indigo-650 font-bold">█ Transceiving API packets...</span>}
            </div>

          </div>
        )}

        {/* MOCK ADOBE CREATIVE CLOUD PANELS SIMULATOR (ILLUSTRATOR/PHOTOSHOP) */}
        {suite === 'adobe' && (
          <div className="bg-white border border-zinc-200 rounded-none p-5 flex flex-col gap-5 shadow-xs text-left">
            <div className="flex items-center justify-between border-b border-zinc-150 pb-2.5">
              <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">Simulated CC Panel</span>
              <div className="flex gap-1.5 select-none">
                <button 
                  onClick={() => { setAdobeTool('illustrator'); setAdobeActiveProject('vintage_academic_mechanics.ai'); }}
                  className={`px-2 py-0.5 font-mono text-[9px] font-bold uppercase border cursor-pointer ${adobeTool === 'illustrator' ? 'bg-[#FF9A00]/10 border-[#FF9A00] text-[#FF9A00]' : 'bg-transparent border-zinc-200 text-zinc-405'}`}
                >
                  Ai
                </button>
                <button 
                  onClick={() => { setAdobeTool('photoshop'); setAdobeActiveProject('vintage_poster_sketch.psd'); }}
                  className={`px-2 py-0.5 font-mono text-[9px] font-bold uppercase border cursor-pointer ${adobeTool === 'photoshop' ? 'bg-[#31A8FF]/10 border-[#31A8FF] text-[#31A8FF]' : 'bg-transparent border-zinc-200 text-zinc-405'}`}
                >
                  Ps
                </button>
              </div>
            </div>

            {/* Active Document Details */}
            <div className="flex items-center justify-between font-mono text-[10px] text-zinc-650 bg-zinc-50 p-3 border border-zinc-200 rounded-none">
              <div>Active Document: <span className="text-zinc-900 font-bold">{adobeActiveProject}</span></div>
              <span className="text-[9px] text-zinc-400">RGB Channels</span>
            </div>

            {/* Simulated Color Swatches list */}
            <div className="space-y-2.5 select-none">
              <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">Adobe Colors Registers</span>
              
              <div className="grid grid-cols-4 gap-2 text-center text-[9px] font-mono">
                {adobeSwatches.map((sw, idx) => (
                  <div key={idx} className="space-y-1 group">
                    <div 
                      className="w-full aspect-square border border-zinc-200 group-hover:border-zinc-400 shadow-xs transition-colors rounded-none"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <p className="text-zinc-600 font-bold truncate">{sw.name}</p>
                    <p className="text-zinc-450 text-[8px]">{sw.hex}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* CC Action controls */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-200 select-none">
              <button
                onClick={handleHarvestAdobeSwatches}
                disabled={isAdobeTransferring}
                className="py-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-650 hover:text-zinc-900 transition-all text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-650" />
                Harvest Swatches
              </button>
              <button
                onClick={handlePushActiveToAdobe}
                disabled={isAdobeTransferring}
                className="py-3 bg-zinc-900 hover:bg-indigo-650 text-white transition-all text-[10px] font-mono font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Inject Swatches
              </button>
            </div>

            {/* Adobe specific panel debug logs */}
            <div className="bg-zinc-50 border border-zinc-200 p-3 h-28 overflow-y-auto font-mono text-[10px] text-indigo-700 space-y-1.5 scrollbar-thin text-left">
              {adobeLogs.map((log, idx) => (
                <div key={idx} className="whitespace-pre-wrap leading-tight">
                  {log.startsWith('[CEP SUCCESS') ? (
                    <span className="text-indigo-650 font-bold">{log}</span>
                  ) : (
                    <span className="text-zinc-450">{log}</span>
                  )}
                </div>
              ))}
              {isAdobeTransferring && <span className="animate-pulse block text-indigo-650 font-bold">█ Transmitting swatches dataset...</span>}
            </div>

          </div>
        )}

      </div>

      {/* RIGHT COLUMN: PRODUCTION CODE TEMPLATES & WEBSOCKET DAEMON LOGS (Col 7) */}
      <div className="xl:col-span-7 flex flex-col gap-6">
        
        {/* Dynamic Spec and SDK file lists builder */}
        <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col gap-4 shadow-xs text-left">
          <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
            <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
              <Code className="w-4 h-4 text-indigo-600" />
              Production Plugin source code
            </span>
            <span className="text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider">Download & Mount Specifications</span>
          </div>

          <p className="text-[11px] text-zinc-650 leading-relaxed font-sans -mt-1">
            Build production clients using standard software development vectors. Select a plugin script asset to review the implementation and clone its files to integrate with Figma or Adobe SDK layers.
          </p>

          {/* Code Tabs switchers */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 select-none">
            {activeTemplates.map((tpl, idx) => (
              <button
                key={idx}
                onClick={() => setActiveCodeTab(idx)}
                className={`px-3 py-2 text-[10px] font-mono whitespace-nowrap border rounded-none uppercase font-bold tracking-tight transition-all select-none cursor-pointer ${
                  activeCodeTab === idx
                    ? 'bg-zinc-900 border-zinc-900 text-white font-bold'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
                }`}
              >
                {tpl.filename}
              </button>
            ))}
          </div>

          {/* Description Block */}
          <div className="text-[11px] text-zinc-650 bg-zinc-50 border border-zinc-200 p-3.5 rounded-none leading-relaxed font-sans select-none text-left">
            <span className="text-zinc-450 text-[9px] font-mono uppercase tracking-widest font-black block mb-1">Asset Description:</span>
            {currentTemplate.description}
          </div>

          {/* Display Codeblock panel with full size height */}
          <div className="relative group text-left">
            <div className="absolute top-3 right-3 z-20 flex gap-2 opacity-30 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleCopyCode(currentTemplate.code, activeCodeTab)}
                className="p-1.5 bg-zinc-900 text-white border border-zinc-900 rounded-none font-mono text-[9px] flex items-center gap-1 uppercase font-bold text-[8px] cursor-pointer shadow-xs"
                title="Copy standard file code to copyboard"
              >
                <Clipboard className="w-3.5 h-3.5" />
                {copiedIndex === activeCodeTab ? 'Copied!' : 'Copy'}
              </button>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 p-4 font-mono text-xs text-indigo-700 leading-relaxed overflow-x-auto overflow-y-auto max-h-[320px] scrollbar-thin rounded-none">
              <p className="text-zinc-450 text-[9px] font-bold uppercase tracking-widest mb-3 border-b border-zinc-200 pb-1">
                // {currentTemplate.filename} - Source Asset
              </p>
              <pre className="text-[10px] leading-snug">{currentTemplate.code}</pre>
            </div>
          </div>

        </div>

        {/* COMPUTATIONAL DAEMON LOGS & LOCAL WEBSOCKET WORKSPACE SYNCHRONIZER */}
        <div className="bg-white border border-zinc-200 rounded-none p-6 flex flex-col justify-between shadow-xs relative min-h-[280px] text-left">
          
          <div className="flex items-center justify-between border-b border-zinc-150 pb-3 mb-3.5">
            <span className="text-xs font-sans font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-indigo-600 animate-pulse" />
              Local WebSocket Gateway (Daemon)
            </span>
            <div className="flex items-center gap-2 select-none">
              <span className="text-[9px] font-mono text-zinc-400 uppercase font-bold">Bridge Listener:</span>
              <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-none border ${
                daemonActive ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-red-50 border-red-200 text-red-650'
              }`}>
                {daemonActive ? 'Active (Port 3105)' : 'Disconnected'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-zinc-650 leading-relaxed font-sans mb-3">
            Dox runs a low-latency thread system on <code className="font-mono text-indigo-600 bg-zinc-50 border border-zinc-150 px-1 py-0.5 rounded-none">127.0.0.1:3105</code> to facilitate instant synchronization between local design instances and the active Dox render matrix.
          </p>

          {/* Live Websocket Stream Log Box */}
          <div className="bg-zinc-50 border border-zinc-200 p-4 font-mono text-[10px] text-indigo-700 leading-relaxed overflow-y-auto max-h-[160px] flex flex-col gap-1.5 scrollbar-thin mb-4 h-36 text-left">
            {daemonLogs.map((log, idx) => (
              <div key={idx} className="whitespace-pre-wrap leading-snug">
                {log.startsWith('⚙️') ? (
                  <span className="text-zinc-450 font-bold">{log}</span>
                ) : log.includes('SUCCESS') || log.includes('sync') ? (
                  <span className="text-indigo-650 font-bold">{log}</span>
                ) : (
                  <span className="text-zinc-500 font-medium">{log}</span>
                )}
              </div>
            ))}
            {isSimulatingExternalPush && (
              <span className="animate-pulse block mt-1 text-indigo-600 font-black">█ Receiving remote StyleToken update packet...</span>
            )}
          </div>

          {/* Interactive triggers for WebSocket Broadcast Simulation */}
          <div className="flex flex-col md:flex-row gap-3 pt-3 border-t border-zinc-150 items-center justify-between select-none">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping" />
              <span className="text-[10px] font-mono text-zinc-400 uppercase font-black tracking-wider">Awaiting remote hooks</span>
            </div>
            
            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => setDaemonLogs([
                  "⚙️ DOX_DAEMON_SERVICE: Logs flushed. Gateway on Port 3105 re-initialized.",
                  "⚙️ Status: Ready for selection streams."
                ])}
                className="px-4 py-2 bg-zinc-50 border border-zinc-200 text-zinc-650 hover:text-zinc-800 hover:bg-zinc-100 rounded-none font-mono text-[10px] uppercase font-bold select-none cursor-pointer"
              >
                Clear Console
              </button>
              <button
                onClick={handleSimulateExternalPush}
                disabled={isSimulatingExternalPush}
                className="px-5 py-2 bg-zinc-900 border border-zinc-900 text-white rounded-none font-mono text-[10px] uppercase font-bold select-none shadow-xs tracking-wider flex items-center gap-1.5 cursor-pointer hover:bg-indigo-650 hover:border-indigo-650"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSimulatingExternalPush ? 'animate-spin' : ''}`} />
                Simulate Figma Push Styles
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
