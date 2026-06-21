"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaAssistant = void 0;
exports.createAiAssistant = createAiAssistant;
const axios_1 = __importDefault(require("axios"));
const constants_1 = require("../shared/constants");
class OllamaAssistant {
    async sendRequest(payload) {
        const prompt = this.buildPrompt(payload);
        const response = await axios_1.default.post(`${constants_1.OLLAMA_URL}/v1/generate`, {
            model: constants_1.OLLAMA_MODEL,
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
    buildPrompt(payload) {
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
exports.OllamaAssistant = OllamaAssistant;
let assistant = null;
function createAiAssistant() {
    if (!assistant) {
        assistant = new OllamaAssistant();
    }
    return assistant;
}
//# sourceMappingURL=ollama.js.map