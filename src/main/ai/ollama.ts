import axios from 'axios';
import { OLLAMA_URL, OLLAMA_MODEL } from '../shared/constants';
import type { AiRequest, AiResponse } from '../shared/types';

export class OllamaAssistant {
  async sendRequest(payload: AiRequest): Promise<AiResponse> {
    const prompt = this.buildPrompt(payload);
    const response = await axios.post(`${OLLAMA_URL}/v1/generate`, {
      model: OLLAMA_MODEL,
      prompt,
      max_length: 512,
      temperature: 0.1
    });

    const resultText = response.data?.choices?.[0]?.text || 'No AI response available.';
    return {
      summary: resultText,
      recommendations: [resultText],
      requiresApproval: true
    };
  }

  private buildPrompt(payload: AiRequest) {
    let base = `You are a local troubleshooting assistant. The user is running a remote desktop support session.`;
    base += `\n\nRequest type: ${payload.type}`;
    base += `\nPrompt: ${payload.prompt}`;
    if (payload.screenshotBase64) {
      base += `\nScreenshot: [base64 image data attached]`;
    }
    base += `\n\nProvide a concise summary and recommended next actions. Do not execute any action without explicit user approval.`;
    return base;
  }
}

let assistant: OllamaAssistant | null = null;

export function createAiAssistant() {
  if (!assistant) {
    assistant = new OllamaAssistant();
  }
  return assistant;
}
