import { describe, it, expect, vi, beforeEach } from "vitest";
import { loadDriveFolder, sendChatMessage } from "./driveAgentApi";

describe("loadDriveFolder", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("returns folderId and files on success", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          folderId: "abc123",
          files: [
            { name: "doc.pdf", mimeType: "application/pdf" },
            { name: "sheet.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const result = await loadDriveFolder({
      driveUrl: "https://drive.google.com/drive/folders/abc",
      accessToken: "token",
      googleId: "user-id",
    });

    expect(result).toEqual({
      folderId: "abc123",
      files: [
        { name: "doc.pdf", mimeType: "application/pdf" },
        { name: "sheet.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
      ],
    });
    expect(mockFetch).toHaveBeenCalledWith(
      "/api/drive/load",
      expect.objectContaining({
        method: "POST",
        body: expect.any(String),
      })
    );
  });

  it("throws on non-OK response with error message", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Invalid folder link" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    );

    await expect(
      loadDriveFolder({
        driveUrl: "https://drive.google.com/drive/folders/abc",
        accessToken: "token",
        googleId: "user-id",
      })
    ).rejects.toThrow("Invalid folder link");
  });

  it("throws on invalid JSON response", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce(
      new Response("not json", { status: 200 })
    );

    await expect(
      loadDriveFolder({
        driveUrl: "https://drive.google.com/drive/folders/abc",
        accessToken: "token",
        googleId: "user-id",
      })
    ).rejects.toThrow();
  });
});

describe("sendChatMessage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("calls onToken for each SSE token and completes", async () => {
    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode("data: {\"token\":\"Hello\"}\n"));
        controller.enqueue(encoder.encode("data: {\"token\":\" world\"}\n"));
        controller.enqueue(encoder.encode("data: [DONE]\n"));
        controller.close();
      },
    });

    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce(
      new Response(stream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      })
    );

    const tokens: string[] = [];
    await sendChatMessage(
      {
        message: "Hi",
        googleId: "user-id",
        history: [],
        driveUrl: "https://drive.google.com/...",
      },
      { onToken: (t) => tokens.push(t) }
    );

    expect(tokens).toEqual(["Hello", " world"]);
  });

  it("throws on stream error payload", async () => {
    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode("data: {\"error\":\"Rate limited\"}\n"));
        controller.close();
      },
    });

    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce(
      new Response(stream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      })
    );

    await expect(
      sendChatMessage(
        { message: "Hi", googleId: "user-id", history: [] },
        { onToken: () => {} }
      )
    ).rejects.toThrow("Rate limited");
  });
});
