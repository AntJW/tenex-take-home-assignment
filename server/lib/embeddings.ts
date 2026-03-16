import { Ollama } from "ollama";

const DEFAULT_HOST = "http://127.0.0.1:11434";
const DEFAULT_MODEL = "nomic-embed-text:v1.5";

export interface EmbeddingsClientOptions {
  host?: string;
  model?: string;
}

export class EmbeddingsClient {
  private client: Ollama;
  private model: string;

  constructor(opts?: EmbeddingsClientOptions) {
    const host = opts?.host ?? process.env.EMBEDDINGS_API_URL ?? DEFAULT_HOST;
    this.client = new Ollama({ host });
    this.model = opts?.model ?? DEFAULT_MODEL;
  }

  async embed(text: string): Promise<number[]> {
    const response = await this.client.embed({
      model: this.model,
      input: text,
    });
    return response.embeddings[0];
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const response = await this.client.embed({
      model: this.model,
      input: texts,
    });
    return response.embeddings;
  }
}
