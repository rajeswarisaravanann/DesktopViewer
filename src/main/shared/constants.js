"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_FILE_CHUNK_BYTES = exports.OLLAMA_MODEL = exports.OLLAMA_URL = exports.SIGNALING_SERVER_URL = void 0;
exports.SIGNALING_SERVER_URL = process.env.SIGNALING_SERVER_URL || 'ws://localhost:443';
exports.OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
exports.OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen-3';
exports.MAX_FILE_CHUNK_BYTES = 256 * 1024;
//# sourceMappingURL=constants.js.map