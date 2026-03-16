import Anthropic from "@anthropic-ai/sdk";

const DEFAULT_MODEL = "claude-sonnet-4-20250514";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LLMClientOptions {
  apiKey?: string;
  model?: string;
}

export class LLMClient {
  private client: Anthropic;
  private model: string;

  constructor(opts?: LLMClientOptions) {
    const apiKey = opts?.apiKey ?? process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not configured");
    }
    this.client = new Anthropic({ apiKey });
    this.model = opts?.model ?? DEFAULT_MODEL;
  }

  async *streamChat(
    systemPrompt: string,
    messages: ChatMessage[],
    temperature = 0.2,
  ): AsyncGenerator<string> {
    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: 4096,
      temperature,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
  }

  async chat(
    systemPrompt: string,
    messages: ChatMessage[],
    temperature = 0.2,
  ): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      temperature,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    const block = response.content[0];
    return block.type === "text" ? block.text : "No response generated.";
  }
}
