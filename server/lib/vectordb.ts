const DEFAULT_BASE_URL = "http://127.0.0.1:6333";
const DEFAULT_COLLECTION = "drive_documents";
const VECTOR_SIZE = 768; // nomic-embed-text:v1.5

export interface PointPayload {
  googleId: string;
  fileName: string;
  driveUrl: string;
  content: string;
  [key: string]: unknown;
}

export interface ScoredPoint {
  id: string | number;
  score: number;
  payload: PointPayload;
}

export interface VectorDBClientOptions {
  baseUrl?: string;
  collection?: string;
}

export class VectorDBClient {
  private baseUrl: string;
  private collection: string;

  constructor(opts?: VectorDBClientOptions) {
    this.baseUrl = (opts?.baseUrl ?? process.env.VECTOR_DB_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.collection = opts?.collection ?? DEFAULT_COLLECTION;
  }

  private async request(path: string, method: string, body?: unknown): Promise<unknown> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body != null ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Qdrant error ${method} ${path} (${res.status}): ${text}`);
    }

    return res.json();
  }

  async ensureCollection(): Promise<void> {
    const res = await fetch(`${this.baseUrl}/collections/${this.collection}`);
    if (res.ok) return;

    await this.request(`/collections/${this.collection}`, "PUT", {
      vectors: { size: VECTOR_SIZE, distance: "Cosine" },
    });
  }

  async upsert(
    points: Array<{ id: string | number; vector: number[]; payload: PointPayload }>,
  ): Promise<void> {
    await this.request(`/collections/${this.collection}/points`, "PUT", {
      points,
    });
  }

  async search(
    vector: number[],
    googleId: string,
    limit = 5,
  ): Promise<ScoredPoint[]> {
    const data = (await this.request(
      `/collections/${this.collection}/points/search`,
      "POST",
      {
        vector,
        filter: {
          must: [{ key: "googleId", match: { value: googleId } }],
        },
        limit,
        with_payload: true,
      },
    )) as { result: ScoredPoint[] };

    return data.result;
  }

  async deleteByGoogleId(googleId: string): Promise<void> {
    await this.request(
      `/collections/${this.collection}/points/delete`,
      "POST",
      {
        filter: {
          must: [{ key: "googleId", match: { value: googleId } }],
        },
      },
    );
  }

  async deleteByDriveUrl(googleId: string, driveUrl: string): Promise<void> {
    await this.request(
      `/collections/${this.collection}/points/delete`,
      "POST",
      {
        filter: {
          must: [
            { key: "googleId", match: { value: googleId } },
            { key: "driveUrl", match: { value: driveUrl } },
          ],
        },
      },
    );
  }
}
