import { describe, it, expect } from 'vitest';
import { generateCodeSnippets } from '../src/server/services/codeExportService';

describe('Multi-Language Code Export Service', () => {
  it('should generate code snippets for all 4 supported SDKs and tools', () => {
    const snippets = generateCodeSnippets({
      prompt: 'Write a quicksort function in Python.',
      systemPrompt: 'You are a Senior Algorithm Engineer.',
      model: 'gemini-3.7-flash',
      temperature: 0.2,
      maxTokens: 2048,
    });

    expect(snippets).toHaveProperty('python-genai');
    expect(snippets).toHaveProperty('python-langchain');
    expect(snippets).toHaveProperty('typescript-genai');
    expect(snippets).toHaveProperty('curl');

    // Verify Python Google GenAI contains imports and config
    expect(snippets['python-genai']).toContain('from google import genai');
    expect(snippets['python-genai']).toContain('client.models.generate_content');
    expect(snippets['python-genai']).toContain('gemini-3.7-flash');

    // Verify LangChain contains ChatGoogleGenerativeAI
    expect(snippets['python-langchain']).toContain('from langchain_google_genai import ChatGoogleGenerativeAI');

    // Verify TypeScript contains @google/genai
    expect(snippets['typescript-genai']).toContain('import { GoogleGenAI } from "@google/genai"');

    // Verify cURL contains endpoint URL and headers
    expect(snippets['curl']).toContain('generativelanguage.googleapis.com');
    expect(snippets['curl']).toContain('Content-Type');
  });
});
