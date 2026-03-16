import "dotenv/config";
import crypto from "crypto";
import express from "express";
import cors from "cors";
import { google } from "googleapis";
import { EmbeddingsClient } from "./lib/embeddings";
import { VectorDBClient } from "./lib/vectordb";
import { LLMClient } from "./lib/llm";

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

const embeddings = new EmbeddingsClient();
const vectordb = new VectorDBClient();
const llm = new LLMClient();

function parseFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

function chunkText(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= CHUNK_SIZE) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + CHUNK_SIZE, cleaned.length);
    chunks.push(cleaned.slice(start, end));
    if (end === cleaned.length) break;
    start += CHUNK_SIZE - CHUNK_OVERLAP;
  }
  return chunks;
}

interface DriveFile {
  name: string;
  content: string;
  mimeType: string;
}

async function fetchDriveFiles(folderId: string, accessToken: string): Promise<DriveFile[]> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth });

  const listRes = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: "files(id, name, mimeType)",
    pageSize: 100,
  });

  const driveFiles = listRes.data.files ?? [];
  const results: DriveFile[] = [];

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
  const { driveUrl, accessToken, googleId } = req.body;
  if (!driveUrl || !accessToken) {
    res.status(400).json({ error: "driveUrl and accessToken are required" });
    return;
  }
  if (!googleId) {
    res.status(400).json({ error: "googleId is required" });
    return;
  }

  const folderId = parseFolderId(driveUrl);
  if (!folderId) {
    res.status(400).json({ error: "Invalid Google Drive folder URL" });
    return;
  }

  try {
    const files = await fetchDriveFiles(folderId, accessToken);

    await vectordb.ensureCollection();
    await vectordb.deleteByDriveUrl(googleId, driveUrl);

    const allChunks: Array<{ text: string; fileName: string }> = [];
    for (const file of files) {
      const chunks = chunkText(file.content);
      for (const text of chunks) {
        allChunks.push({ text, fileName: file.name });
      }
    }

    if (allChunks.length > 0) {
      const vectors = await embeddings.embedBatch(allChunks.map((c) => c.text));

      const points = allChunks.map((chunk, i) => ({
        id: crypto.randomUUID(),
        vector: vectors[i],
        payload: {
          googleId,
          fileName: chunk.fileName,
          driveUrl,
          content: chunk.text,
        },
      }));

      const BATCH_SIZE = 100;
      for (let i = 0; i < points.length; i += BATCH_SIZE) {
        await vectordb.upsert(points.slice(i, i + BATCH_SIZE));
      }
    }

    console.log(`Indexed ${allChunks.length} chunks from ${files.length} files for user ${googleId}`);

    res.json({
      folderId,
      files: files.map((f) => ({ name: f.name, mimeType: f.mimeType })),
      chunksIndexed: allChunks.length,
    });
  } catch (err) {
    console.error("Drive load error:", err);
    res.status(500).json({ error: "Failed to load Google Drive folder. Check your permissions." });
  }
});

app.post("/api/agent/chat", async (req, res) => {
  const { message, googleId, history } = req.body;
  if (!message || !googleId) {
    res.status(400).json({ error: "message and googleId are required" });
    return;
  }

  try {
    const queryVector = await embeddings.embed(message);
    const hits = await vectordb.search(queryVector, googleId, 10);

    const context = hits
      .map((h) => `=== FILE: ${h.payload.fileName} (score: ${h.score.toFixed(3)}) ===\n${h.payload.content}\n=== END ===`)
      .join("\n\n");

    const systemPrompt = `You are a knowledgeable assistant that answers questions about documents from a Google Drive folder.

Here are the most relevant document excerpts for the user's question:

${context || "(No relevant documents found.)"}

Rules:
1. Base your answers ONLY on the provided document excerpts.
2. After each claim or piece of information, include a citation: [Source: filename]
3. If multiple files support a point, cite all relevant files.
4. If information is not found in any of the excerpts, say so clearly.
5. Be concise but thorough. Use paragraphs for readability.`;

    const chatMessages = [
      ...(Array.isArray(history) ? history : []),
      { role: "user" as const, content: message },
    ];

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    for await (const token of llm.streamChat(systemPrompt, chatMessages)) {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Chat error:", msg);
    if (!res.headersSent) {
      res.status(500).json({ error: msg });
    } else {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => console.log(`API server listening on http://localhost:${PORT}`));
