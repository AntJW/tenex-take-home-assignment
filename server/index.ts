import "dotenv/config";
import express from "express";
import cors from "cors";
import { google } from "googleapis";
import OpenAI from "openai";

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-...") {
    throw new Error("OPENAI_API_KEY is not configured in .env");
  }
  return new OpenAI({ apiKey });
}

interface CachedFolder {
  files: Array<{ name: string; content: string; mimeType: string }>;
  timestamp: number;
}

const folderCache = new Map<string, CachedFolder>();

function parseFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

async function fetchDriveFiles(folderId: string, accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth });

  const listRes = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: "files(id, name, mimeType)",
    pageSize: 100,
  });

  const driveFiles = listRes.data.files ?? [];
  const results: CachedFolder["files"] = [];

  const googleExportMap: Record<string, string> = {
    "application/vnd.google-apps.document": "text/plain",
    "application/vnd.google-apps.spreadsheet": "text/csv",
    "application/vnd.google-apps.presentation": "text/plain",
  };

  for (const file of driveFiles) {
    if (!file.id || !file.name || !file.mimeType) continue;
    try {
      const exportMime = googleExportMap[file.mimeType];
      if (exportMime) {
        const res = await drive.files.export(
          { fileId: file.id, mimeType: exportMime },
          { responseType: "text" },
        );
        results.push({ name: file.name, content: String(res.data), mimeType: file.mimeType });
      } else if (
        file.mimeType.startsWith("text/") ||
        file.mimeType === "application/json" ||
        file.mimeType === "application/pdf"
      ) {
        const res = await drive.files.get(
          { fileId: file.id, alt: "media" },
          { responseType: "text" },
        );
        results.push({ name: file.name, content: String(res.data), mimeType: file.mimeType });
      }
    } catch (err) {
      console.error(`Skipping ${file.name}:`, (err as Error).message);
    }
  }

  return results;
}

app.post("/api/drive/load", async (req, res) => {
  const { driveUrl, accessToken } = req.body;
  if (!driveUrl || !accessToken) {
    res.status(400).json({ error: "driveUrl and accessToken are required" });
    return;
  }

  const folderId = parseFolderId(driveUrl);
  if (!folderId) {
    res.status(400).json({ error: "Invalid Google Drive folder URL" });
    return;
  }

  try {
    const files = await fetchDriveFiles(folderId, accessToken);
    folderCache.set(folderId, { files, timestamp: Date.now() });
    res.json({
      folderId,
      files: files.map((f) => ({ name: f.name, mimeType: f.mimeType })),
    });
  } catch (err) {
    console.error("Drive load error:", err);
    res.status(500).json({ error: "Failed to load Google Drive folder. Check your permissions." });
  }
});

app.post("/api/agent/chat", async (req, res) => {
  const { message, folderId, history } = req.body;
  if (!message || !folderId) {
    res.status(400).json({ error: "message and folderId are required" });
    return;
  }

  const cached = folderCache.get(folderId);
  if (!cached) {
    res.status(400).json({ error: "Folder not loaded. Please load the folder first." });
    return;
  }

  const fileContext = cached.files
    .map((f) => `=== FILE: ${f.name} ===\n${f.content}\n=== END FILE ===`)
    .join("\n\n");

  const systemPrompt = `You are a knowledgeable assistant that answers questions about documents from a Google Drive folder.

Here are the files you have access to:

${fileContext}

Rules:
1. Base your answers ONLY on the provided documents.
2. After each claim or piece of information, include a citation: [Source: filename]
3. If multiple files support a point, cite all relevant files.
4. If information is not found in any document, say so clearly.
5. Be concise but thorough. Use paragraphs for readability.`;

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
    ...(Array.isArray(history) ? history : []),
    { role: "user", content: message },
  ];

  try {
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      temperature: 0.2,
    });

    const reply = completion.choices[0]?.message?.content ?? "No response generated.";
    res.json({ reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("OpenAI error:", msg);
    res.status(500).json({ error: msg });
  }
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => console.log(`API server listening on http://localhost:${PORT}`));
