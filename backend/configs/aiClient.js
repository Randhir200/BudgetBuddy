const OpenAI = require('openai');

let client;

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is required for model-backed features.');
  }
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

// Lazily initialize so the backend can start with deterministic features only.
module.exports = {
  chat: {
    completions: {
      create: (...args) => getClient().chat.completions.create(...args),
    },
  },
};
