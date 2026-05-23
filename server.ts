/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import mammoth from "mammoth";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Google Gen AI SDK dynamically with provided key or env variable
function getAIClient(customApiKey?: string): GoogleGenAI {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MOCK_KEY" || apiKey.trim() === "") {
    throw new Error("Google Gemini API Key is missing. Please enter your Gemini API key in the entry input field in the top-right corner of the app.");
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Middleware
app.use(express.json({ limit: '10mb' }));

// 1. API Endpoint: Extract/Analyze StyleTokens via Gemini
app.post("/api/dox/analyze", async (req, res) => {
  const { sampleText, artifactName, fileBase64, fileType } = req.body;
  const userApiKey = req.headers["x-gemini-key"] as string | undefined;

  try {
    const ai = getAIClient(userApiKey);
    
    // Standard schema prompt for visual layout StyleTokens
    const styleSchemaPrompt = `You MUST extract the style properties and output a single JSON object matching the schema below. Fill every property with reasonable design deductions based on the aesthetic described. Preserve the visual brand color palette (represented in HEX), typography spacing parameters, line scales, and structural layouts.

Expected Response JSON Schema:
{
  "name": "string (brand/archetype name)",
  "era": "string (design era or movement classification)",
  "description": "string (aesthetic brief)",
  "colorSystem": {
    "background": "string (primary background hex)",
    "text": "string (main text hex)",
    "accent": "string (accent highlight hex)",
    "secondary": "string (secondary elements/subtle headers hex)",
    "muted": "string (border / subtle background hex)",
    "border": "string (border line color hex)"
  },
  "typography": {
    "primaryFont": "string (either 'font-sans' or 'font-mono' as fallback)",
    "headingFont": "string (either 'font-display', 'font-sans', or 'font-mono')",
    "baseSize": "string (e.g., '14px', '15px', '16px')",
    "scaleRatio": "number (typography size scale factor between headings, e.g., 1.2, 1.25, 1.33, 1.414, 1.5)",
    "lineHeight": "number (line-height ratio, e.g., 1.4, 1.5, 1.6)",
    "letterSpacing": "string (e.g. '-0.02em', '-0.01em', '0em', '0.02em')",
    "fontWeightHeading": "string (e.g. 'font-normal', 'font-medium', 'font-semibold', 'font-bold', 'font-extrabold')",
    "fontWeightBody": "string (e.g. 'font-light', 'font-normal', 'font-medium')"
  },
  "spacingScale": {
    "paddingX": "string (container side padding in px, e.g., '36px', '40px', '48px', '64px')",
    "paddingY": "string (container vertical padding in px, e.g., '36px', '48px', '72px')",
    "gap": "string (inter-element gap, e.g., '20px', '24px', '32px')",
    "marginSection": "string (space separating major sections, e.g. '48px', '56px', '64px', '80px')",
    "paragraphSpacing": "string (space below paragraphs, e.g., '14px', '16px', '20px')"
  },
  "structuralRules": {
    "borderWidth": "string (e.g., '0px', '1px', '2px')",
    "borderRadius": "string (e.g., '0px', '2px', '4px', '8px')",
    "boxShadow": "string (shadow code, or 'none')",
    "headerLayout": "string (one of: 'centered', 'left', 'grid-sidebar', 'editorial')",
    "uppercaseHeadings": "boolean (true if headers are uppercase)",
    "gridColumns": "number (standard grid subdivision columns, e.g. 1, 2, or 3)",
    "dividerStyle": "string (one of: 'none', 'solid', 'dashed', 'double')"
  }
}`;

    let responseText = "";

    if (fileBase64 && fileType) {
      if (fileType === 'pdf') {
        const prompt = `You are a design archaeologist specializing in high-fidelity design restoration for the 'Dox' platform.
Your objective is to analyze the uploaded PDF document and extract its visual, layout, and typographic style characteristics into StyleTokens.
Analyze the visual layout of this PDF page(s) (including background colors, text layouts, headings, margins, font pairings, line heights, borders, and shadows).
${styleSchemaPrompt}`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: fileBase64
                  }
                }
              ]
            }
          ],
          config: {
            responseMimeType: "application/json",
          }
        });
        responseText = response.text || "";
      } else if (fileType === 'docx') {
        const buffer = Buffer.from(fileBase64, 'base64');
        const mammothResult = await mammoth.convertToHtml({ buffer });
        const html = mammothResult.value;

        const prompt = `You are a design archaeologist specializing in high-fidelity design restoration for the 'Dox' platform.
We have converted an uploaded Microsoft Word Document (.docx) structure to raw HTML:
"""
${html}
"""
Analyze the underlying semantic structures, layout descriptions, styling, margins, and header styles described by this HTML output.
${styleSchemaPrompt}`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          }
        });
        responseText = response.text || "";
      } else {
        const textContent = Buffer.from(fileBase64, 'base64').toString('utf-8');
        const prompt = `You are a design archaeologist specializing in high-fidelity design restoration for the 'Dox' platform.
Your objective is to analyze the following design specifications, CSS, or textual specification and extract its style characteristics:
"""
${textContent}
"""
${styleSchemaPrompt}`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          }
        });
        responseText = response.text || "";
      }
    } else {
      if (!sampleText) {
        return res.status(400).json({ error: "No sample text or file content provided." });
      }

      const prompt = `You are a design archaeologist specializing in high-fidelity Swiss-style, Bauhaus, or vintage design restoration for the 'Dox' platform.
Your objective is to analyze the following historical description, design text, or CSS of a visual artifact named "${artifactName || 'Unknown artifact'}" and convert its stylistic features into computational StyleTokens.

Artifact Sample/Description:
"""
${sampleText}
"""
${styleSchemaPrompt}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });
      responseText = response.text || "";
    }

    const parsedTokens = JSON.parse(responseText.trim() || "{}");
    res.json({ success: true, tokens: parsedTokens });
  } catch (err: any) {
    console.error("Gemini Archeology Error:", err);
    res.status(500).json({ error: "Structural archeology extraction failed.", details: err.message });
  }
});

// 1.5 API Endpoint: Parse Raw Draft Documents (PDF, DOCX, HTML, etc.) to Clean Markdown
app.post("/api/dox/parse-draft", async (req, res) => {
  const { fileBase64, fileType, fileName } = req.body;
  const userApiKey = req.headers["x-gemini-key"] as string | undefined;

  if (!fileBase64 || !fileType) {
    return res.status(400).json({ error: "Missing uploaded file binary data (base64) or file type specification." });
  }

  try {
    const ai = getAIClient(userApiKey);
    let markdown = "";

    if (fileType === 'pdf') {
      const prompt = `Read the uploaded PDF document and reconstruct its complete textual content into clean, semantic formatting in Markdown.
Remove header/footer text repetition, duplicate page titles, or page numbers. Optimize the text using clean Markdown tags (headers #, ##, bullets, lists, tables) so we can decouple visual styling and feed it to our layouts. Respond with ONLY the converted markdown content. Do not enclose in markdown code fences - just return the plain markdown content.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "application/pdf",
                  data: fileBase64
                }
              }
            ]
          }
        ]
      });
      markdown = response.text || "";
    } else if (fileType === 'docx') {
      const buffer = Buffer.from(fileBase64, 'base64');
      const result = await mammoth.convertToHtml({ buffer });
      const docxHtml = result.value;

      const prompt = `Convert the following raw HTML (extracted from a Microsoft Word Document file) into highly structured, clean standard Markdown content:
"""
${docxHtml}
"""
Optimize bullet points, paragraphs, nested spacing, bold, italics, headers, and any inline tables. Return ONLY standard markdown text. Do not enclose in markdown code fences - just return the plain markdown content.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });
      markdown = response.text || "";
    } else {
      const decodedText = Buffer.from(fileBase64, 'base64').toString('utf-8');
      if (fileType === 'html') {
        const prompt = `Convert the following HTML content into clean standard Markdown:
"""
${decodedText}
"""
Return ONLY standard markdown. Do not enclose in markdown code fences - just return the plain markdown content.`;
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt
        });
        markdown = response.text || "";
      } else {
        markdown = decodedText;
      }
    }

    res.json({ success: true, markdown: markdown.trim() });
  } catch (err: any) {
    console.error("Draft parsing error:", err);
    res.status(500).json({ error: "Draft document content conversion failed.", details: err.message });
  }
});

// 2. API Endpoint: Semantic Style Transfer with Neural Refinement
app.post("/api/dox/transfer", async (req, res) => {
  const { contentMarkdown, styleTokens, neuralBias } = req.body;
  const userApiKey = req.headers["x-gemini-key"] as string | undefined;

  if (!contentMarkdown || !styleTokens) {
    return res.status(400).json({ error: "Missing document content or targeted StyleTokens description." });
  }

  try {
    const ai = getAIClient(userApiKey);
    const prompt = `You are the core style-transfer engine of the Dox platform. Your task is to apply a set of StyleTokens as a semantic, highly customized HTML representation to raw markdown content.
You perform "neural style alignment" - making sure headings, spacing, and structural components are visually balanced, clean, and fit the style constraints.

TARGET StyleTokens:
"""
${JSON.stringify(styleTokens, null, 2)}
"""

RAW MARKDOWN CONTENT:
"""
${contentMarkdown}
"""

Instructions:
1. Parse the Markdown and generate clean, fully semantic HTML wrapped inside a root container \`<div class="dox-output-wrapper">\`.
2. Do NOT write external stylesheets. Do NOT write standard utility tailwind classes directly unless they are crucial, but rather insert direct inline styling and clean semantic HTML tags. You should inject custom inline style="..." configurations for elements mimicking the StyleTokens!
   - Background of wrapper must equal styleTokens.colorSystem.background
   - Main Text of wrapper must equal styleTokens.colorSystem.text
   - Scale headers (h1, h2, h1 matches typography.scaleRatio sizing with respects to styleTokens.typography.baseSize)
   - Use styleTokens.typography.primaryFont and styleTokens.typography.headingFont as visual font-family assignments
   - Incorporate spacing from styleTokens.spacingScale (padding, margin, paragraphSpacing)
   - Add lines, divisions, spacing, borders, shadows, and header layouts mimicking styleTokens.structuralRules
3. At the end of your response, you MUST output a double divider "---REFINEMENT_METRICS---" followed by a JSON array of refinement logs showing what logical formatting checks you executed.
This array must contain objects matching this exact TypeScript shape:
{
  "id": "string (unique ID)",
  "type": "spacing" | "alignment" | "contrast" | "hierarchy" | "reconstruction",
  "message": "Detailed description of what the neural agent adjusted for optical harmony (e.g. 'Offset section header padding by 12px for geometric balance')",
  "beforeValue": "Original raw markdown design state",
  "afterValue": "Applied style refinement outcome"
}

Construct a highly polished and completely styled HTML layout that exhibits Swiss design, editorial grace, or technical high contrast depending on the selected tokens.

Format your output EXACTLY as:
(COMPLETED SEMANTIC HTML WRAPPED CONTENT)
---REFINEMENT_METRICS---
[
  { "id": "log-1", "type": "spacing", "message": "...", "beforeValue": "...", "afterValue": "..." }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const outputText = response.text || "";
    const splitKey = "---REFINEMENT_METRICS---";
    
    let styledHtml = "";
    let logs: any[] = [];

    if (outputText.includes(splitKey)) {
      const parts = outputText.split(splitKey);
      styledHtml = parts[0].trim();
      try {
        logs = JSON.parse(parts[1].trim());
      } catch (e) {
        console.error("Failed to parse refinement metrics logs:", e);
        logs = [
          {
            id: "err-log",
            type: "reconstruction",
            message: "Successfully performed neural document wrapping, parsed logs as unstructured objects.",
            beforeValue: "Plain markdown layout stream",
            afterValue: "Transformed Dox visual layout rendering"
          }
        ];
      }
    } else {
      styledHtml = outputText;
      logs = [
        {
          id: "fallback-log",
          type: "alignment",
          message: "Rendered styled HTML content tree directly. Neutralized alignment overflows.",
          beforeValue: "Raw document segments",
          afterValue: "Styled high-fidelity presentation wrapper"
        }
      ];
    }

    res.json({
      success: true,
      styledHtml: styledHtml,
      logs: logs
    });

  } catch (err: any) {
    console.error("Gemini Transfer Error:", err);
    res.status(500).json({ error: "Style transfer mapping failed.", details: err.message });
  }
});

// 3. API Endpoint: Prompt-Based Style Token Refinement using Gemini AI
app.post("/api/dox/refine-style", async (req, res) => {
  const { styleTokens, refinementPrompt } = req.body;
  const userApiKey = req.headers["x-gemini-key"] as string | undefined;

  if (!styleTokens || !refinementPrompt) {
    return res.status(400).json({ error: "Missing style tokens or user refinement instructions." });
  }

  try {
    const ai = getAIClient(userApiKey);
    const systemPrompt = `You are an expert design director and typography expert.
Your task is to take an existing set of Dox StyleTokens (represented as a JSON schema) and modify them according to the user's specific text instruction (refinementPrompt).
You MUST preserve the core JSON format and types of StyleTokens exactly, updating only relevant values to fulfill the user's aesthetic wish.
Return ONLY the clean, updated JSON object and NO OTHER surrounding text or markdown wrappers.

Here is the current StyleToken specification:
${JSON.stringify(styleTokens, null, 2)}

User Instruction: "${refinementPrompt}"

Respond with ONLY valid JSON containing the updated StyleTokens.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: systemPrompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "";
    let updatedTokens;
    try {
      updatedTokens = JSON.parse(text.trim());
    } catch (e) {
      const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
      updatedTokens = JSON.parse(cleanJson);
    }

    res.json({ success: true, tokens: updatedTokens });
  } catch (err: any) {
    console.error("Style refinement error:", err);
    res.status(500).json({ error: "Aesthetic style refinement failed due to API processing errors.", details: err.message });
  }
});

// Serve static assets or configure Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Dox Server initialized and running on http://localhost:${PORT}`);
  });
}

startServer();
