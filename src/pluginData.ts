/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CodeTemplate {
  name: string;
  filename: string;
  language: string;
  code: string;
  description: string;
}

export const FIGMA_TEMPLATES: CodeTemplate[] = [
  {
    name: "Standard code.ts (TypeScript Core)",
    filename: "code.ts",
    language: "typescript",
    description: "Figma SDK script that connects to the main Figma UI iframe, reads selected shapes/frames/text structures, converts properties into the universal StyleTokens schema, and applies StyleToken values directly to selected nodes.",
    code: `// Dox StyleTokens Figma Connector Core Plugin
// This script runs in the Figma sandbox environment.

// 1. Show the plugin panel UI defined in ui.html
figma.showUI(__html__, { width: 340, height: 480, themeColors: true });

// Helper: Convert Figma RGB (0-1) values to Standard CSS hex string
function figmaColorToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => {
    const hex = Math.round(c * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// Helper: Convert HEX to RGB for Figma application
function hexToRgb(hex: string) {
  const result = /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255
  } : null;
}

// 2. Poll Figma selection and send style diagnostics to Dox Panel
figma.on("selectionchange", () => {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.ui.postMessage({ type: "SELECTION_CLEARED" });
    return;
  }

  const node = selection[0];
  const payload: any = {
    id: node.id,
    name: node.name,
    type: node.type,
    styles: {}
  };

  // Extract visual properties if item is a Frame or Box
  if ("fills" in node && Array.isArray(node.fills) && node.fills.length > 0) {
    const primaryFill = node.fills[0];
    if (primaryFill.type === "SOLID") {
      payload.styles.background = figmaColorToHex(
        primaryFill.color.r,
        primaryFill.color.g,
        primaryFill.color.b
      );
    }
  }

  // Extract typography metrics if selected node is Text
  if (node.type === "TEXT") {
    payload.styles.textValue = node.characters;
    payload.styles.fontSize = typeof node.fontSize === 'number' ? node.fontSize + "px" : "16px";
    payload.styles.lineHeight = node.lineHeight && "value" in node.lineHeight ? node.lineHeight.value : 1.4;
    payload.styles.fontFamily = (node.fontName as FontName)?.family || "Inter";
  }

  figma.ui.postMessage({ 
    type: "DOX_RAW_LAYERS_EXTRACTED", 
    data: payload 
  });
});

// 3. Handle incoming StyleToken payloads from Dox Web Socket Interface
figma.ui.onmessage = async (msg) => {
  if (msg.type === "APPLY_DOX_STYLE_TOKENS") {
    const tokens = msg.payload;
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      figma.notify("Error: Please select at least one frame in Figma first.");
      return;
    }

    let appliedCount = 0;

    for (const node of selection) {
      // Apply background canvases to containers/frames
      if (node.type === "FRAME" || node.type === "SECTION" || node.type === "RECTANGLE") {
        const rgbColor = hexToRgb(tokens.colorSystem.background);
        if (rgbColor) {
          node.fills = [
            {
              type: "SOLID",
              color: rgbColor
            }
          ];
        }

        // Apply borders & radii if permitted by schema
        if ("strokeWeight" in node && tokens.structuralRules.borderWidth) {
          node.strokeWeight = parseInt(tokens.structuralRules.borderWidth) || 1;
          const strokeRgb = hexToRgb(tokens.colorSystem.border);
          if (strokeRgb) {
            node.strokes = [{ type: "SOLID", color: strokeRgb }];
          }
        }
        
        if ("cornerRadius" in node && tokens.structuralRules.borderRadius) {
          node.cornerRadius = parseInt(tokens.structuralRules.borderRadius) || 0;
        }

        // Apply item spacing bounds
        if ("itemSpacing" in node && tokens.spacingScale.gap) {
          node.itemSpacing = parseInt(tokens.spacingScale.gap) || 16;
        }

        appliedCount++;
      }

      // Apply Typography details to Text Layers
      if (node.type === "TEXT") {
        // Load fonts first as required by Figma Async API
        const fontName = node.fontName as FontName || { family: "Inter", style: "Regular" };
        try {
          await figma.loadFontAsync(fontName);
          
          node.fontSize = parseInt(tokens.typography.baseSize) || 16;
          
          if (tokens.colorSystem.text) {
            const fontColorRgb = hexToRgb(tokens.colorSystem.text);
            if (fontColorRgb) {
              node.fills = [{ type: "SOLID", color: fontColorRgb }];
            }
          }
          
          appliedCount++;
        } catch (err) {
          console.error("Failed to load specified figma font:", err);
        }
      }
    }

    figma.notify(\`Successfully injected "\${tokens.name}" StyleTokens into \${appliedCount} layers!\`);
  }
};`
  },
  {
    name: "Plugin Manifest Header",
    filename: "manifest.json",
    language: "json",
    description: "The official Figma Plugin Manifest schema declaration, including requested sandbox permissions, secure local network loopback, and entry boundaries.",
    code: `{
  "name": "Dox StyleTokens Connector",
  "id": "129845722393845",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "capabilities": [],
  "enableProposedApi": false,
  "editorType": [
    "figma"
  ],
  "networkAccess": {
    "allowedDomains": [
      "https://*.run.app",
      "http://localhost:3000",
      "http://localhost:3105"
    ],
    "reasoning": "Dox uses a secure local websocket bridge on port 3105 and SSL API nodes to stream StyleTokens in real-time."
  }
}`
  },
  {
    name: "Plugin UI Controller",
    filename: "ui.html",
    language: "xml",
    description: "Web Component executing within the Figma sidebar context. Emits local cross-origin postMessages to sync with the Dox computational socket directly.",
    code: `<!-- Figma Sidebar Dox Panel -->
<div class="dox-panel" style="font-family: monospace; background: #0c0d10; color: #a5b4fc; padding: 12px; font-size: 11px;">
  <div style="border-bottom: 1px solid #312e81; padding-bottom: 8px; margin-bottom: 12px; text-align: center;">
    <strong style="color: #ffffff; letter-spacing: 0.1em;">DOX DOCUMENT INTEGRATION</strong>
  </div>
  
  <div id="status" style="margin-bottom: 12px; color: #818cf8;">
    ● Status: Active / Awaiting Selection...
  </div>

  <div id="selection-details" style="background: rgba(0,0,0,0.5); padding: 8px; margin-bottom: 16px;">
    No layers detected. Click any frame in Figma to preview style package.
  </div>

  <button id="apply-btn" style="width: 100%; height: 32px; background: #6366f1; color: white; border: none; font-weight: bold; cursor: pointer; text-transform: uppercase;">
    Pull from Dox Studio
  </button>
</div>

<script>
  let socket = null;
  const debug = document.getElementById("selection-details");

  // Mount local secure websocket bridge to Dox Daemon
  function connect() {
    socket = new WebSocket("ws://localhost:3105");
    socket.onopen = () => {
      document.getElementById("status").innerHTML = "● Status: CONNECTED TO LOCAL DAEMON (PORT 3105)";
    };
    socket.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.event === "CHANNELS_SYNC_TOKENS") {
        // Send down to Figma main thread sandbox
        parent.postMessage({ 
          pluginMessage: { 
            type: "APPLY_DOX_STYLE_TOKENS", 
            payload: payload.tokens 
          } 
        }, '*');
      }
    };
  }

  // Handle messages from Figma core code.ts
  window.onmessage = (event) => {
    const msg = event.data.pluginMessage;
    if (msg && msg.type === "DOX_RAW_LAYERS_EXTRACTED") {
      debug.innerHTML = \`<pre style="margin:0;">Node: \${msg.data.name}\\nFill: \${msg.data.styles.background || "none"}\\nText: \${msg.data.styles.fontSize || "N/A"}</pre>\`;
      
      // Dispatch immediately over local websocket daemon if active
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          event: "FIGMA_LAYER_UPDATED",
          layer: msg.data
        }));
      }
    }
  };

  document.getElementById("apply-btn").onclick = () => {
    // Manually request fallback pull
    fetch("http://localhost:3000/api/dox/current-tokens")
      .then(res => res.json())
      .then(data => {
        parent.postMessage({ 
          pluginMessage: { type: "APPLY_DOX_STYLE_TOKENS", payload: data.tokens } 
        }, '*');
      });
  };

  connect();
</script>`
  }
];

export const ADOBE_TEMPLATES: CodeTemplate[] = [
  {
    name: "Illustrator CC Automation (JSX)",
    filename: "illustrator_sync.jsx",
    language: "javascript",
    description: "Adobe ExtendScript (.jsx) file executing inside Adobe Illustrator. Utilizes Vector Swatch collections and Character text frame attributes to export StyleToken packages and maps Dox models directly to graphic styles.",
    code: `/* 
   Dox StyleTokens Adobe Illustrator Sync script
   Target: Adobe Illustrator CC (ExtendScript SDK)
*/

#target illustrator

function exportIllustratorStylesToDox() {
    if (app.documents.length === 0) {
        alert("Please open a vector document in Illustrator first.");
        return;
    }
    
    var doc = app.activeDocument;
    var styleSheet = {};
    styleSheet.name = doc.name.replace(/\\.[^/.]+$/, ""); // Strip file extension
    styleSheet.era = "Graphic Design Swatch Archive";
    styleSheet.colorSystem = {};
    
    // Parse illustrator color swatches
    var swatchCount = doc.swatches.length;
    var maxSwatches = Math.min(swatchCount, 5); // Fetch top primary swatches
    var colors = [];
    
    for (var i = 0; i < swatchCount; i++) {
        var sw = doc.swatches[i];
        if (sw.color.typename === "RGBColor") {
            var hex = rgbToHex(sw.color.red, sw.color.green, sw.color.blue);
            colors.push({ name: sw.name, value: hex });
        }
    }
    
    // Map swatches into Dox color slots
    styleSheet.colorSystem.background = colors.length > 0 ? colors[0].value : "#FAF6EF";
    styleSheet.colorSystem.text = colors.length > 1 ? colors[1].value : "#111317";
    styleSheet.colorSystem.accent = colors.length > 2 ? colors[2].value : "#D12D1B";
    styleSheet.colorSystem.secondary = colors.length > 3 ? colors[3].value : "#E09F14";
    styleSheet.colorSystem.border = styleSheet.colorSystem.text;
    
    // Get sample typography from active selection character styles
    if (doc.selection.length > 0 && doc.selection[0].typename === "TextFrame") {
        var textNode = doc.selection[0];
        styleSheet.typography = {
            primaryFont: "font-sans",
            headingFont: "font-display",
            baseSize: Math.round(textNode.textRange.characterAttributes.size) + "px",
            lineHeight: parseFloat(textNode.textRange.characterAttributes.leading) || 1.4,
            fontWeightHeading: "font-bold"
        };
    } else {
        styleSheet.typography = {
            primaryFont: "font-sans",
            headingFont: "font-display",
            baseSize: "14px",
            lineHeight: 1.5,
            fontWeightHeading: "font-bold"
        };
    }
    
    // Post collected payload to localized Dox sync bridge using native socket
    var jsonString = objectToJsonString(styleSheet);
    sendToDoxServer(jsonString);
}

// Convert native RGB to HEX Standard string
function rgbToHex(r, g, b) {
    var hexR = Math.round(r).toString(16);
    var hexG = Math.round(g).toString(16);
    var hexB = Math.round(b).toString(16);
    return "#" + 
           (hexR.length === 1 ? "0" + hexR : hexR) + 
           (hexG.length === 1 ? "0" + hexG : hexG) + 
           (hexB.length === 1 ? "0" + hexB : hexB);
}

// Dispatch to Local Sync WebSocket/HTTP helper Daemon via standard sockets
function sendToDoxServer(payload) {
    var conn = new Socket();
    if (conn.open("localhost:3105", "UTF-8")) {
        var httpRequest = "POST /api/sync/illustrator HTTP/1.1\\r\\n" +
                          "Host: localhost:3105\\r\\n" +
                          "Content-Type: application/json\\r\\n" +
                          "Content-Length: " + payload.length + "\\r\\n\\r\\n" +
                          payload;
        conn.write(httpRequest);
        var response = conn.read(9999);
        conn.close();
        alert("Dox Sync: Swatches and typography exported successfully as StyleTokens!");
    } else {
        alert("Dox Sync Failed: Verify that the Dox local sync bridge daemon is running at port 3151.");
    }
}

// Custom manual JSON serializer because ExtendScript lacks JSON globally
function objectToJsonString(obj) {
    var parts = [];
    parts.push('{"name":"' + obj.name + '",');
    parts.push('"colorSystem":{');
    parts.push('"background":"' + obj.colorSystem.background + '",');
    parts.push('"text":"' + obj.colorSystem.text + '",');
    parts.push('"accent":"' + obj.colorSystem.accent + '",');
    parts.push('"secondary":"' + obj.colorSystem.secondary + '"');
    parts.push('},');
    parts.push('"typography":{');
    parts.push('"baseSize":"' + obj.typography.baseSize + '",');
    parts.push('"headingFont":"' + obj.typography.headingFont + '"');
    parts.push('}}');
    return parts.join('');
}

exportIllustratorStylesToDox();`
  },
  {
    name: "CEP Extension Manifest.xml",
    filename: "CSXS/manifest.xml",
    language: "xml",
    description: "Adobe Common Extensibility Platform (CEP) manifest, defining the native panel structure for Creative Cloud products like Illustrator, Photoshop, and InDesign.",
    code: `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="com.dox.styletokens" ExtensionBundleVersion="1.0.0"
                   xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    <ExtensionList>
        <Extension Id="com.dox.styletokens.panel" Version="1.0.0" />
    </ExtensionList>
    <ExecutionEnvironment>
        <HostList>
            <!-- Illustrator support -->
            <Host Name="ILST" Version="[20.0,99.9]" />
            <!-- Photoshop support -->
            <Host Name="PHXS" Version="[18.0,99.9]" />
        </HostList>
        <LocaleList>
            <Locale Code="All" />
        </LocaleList>
        <RequiredRuntimeList>
            <RequiredRuntime Name="CSXS" Version="7.0" />
        </RequiredRuntimeList>
    </ExecutionEnvironment>
    <DispatchInfoList>
        <Extension Id="com.dox.styletokens.panel">
            <DispatchInfo>
                <Resources>
                    <MainPath>./index.html</MainPath>
                    <ScriptPath>./dox_sync.jsx</ScriptPath>
                </Resources>
                <Lifecycle>
                    <AutoVisible>true</AutoVisible>
                </Lifecycle>
                <UI>
                    <Type>Panel</Type>
                    <Menu>Dox StyleTokens Bridge</Menu>
                    <Geometry>
                        <Size>
                            <Width>300</Width>
                            <Height>450</Height>
                        </Size>
                    </Geometry>
                </UI>
            </DispatchInfo>
        </Extension>
    </DispatchInfoList>
</ExtensionManifest>`
  }
];
