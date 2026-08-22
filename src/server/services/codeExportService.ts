export type CodeSnippetTarget = 'python-genai' | 'python-langchain' | 'typescript-genai' | 'curl';

export interface CodeExportOptions {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export function generateCodeSnippets(options: CodeExportOptions): Record<CodeSnippetTarget, string> {
  const {
    prompt,
    systemPrompt = '',
    model = 'gemini-3.7-flash',
    temperature = 0.2,
    maxTokens = 2048,
  } = options;

  const escapedPrompt = JSON.stringify(prompt);
  const escapedSysPrompt = JSON.stringify(systemPrompt);

  // 1. Python Google GenAI SDK
  const pythonGenAI = `import os
from google import genai
from google.genai import types

# Initialize Google GenAI client
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

config = types.GenerateContentConfig(
    temperature=${temperature},
    max_output_tokens=${maxTokens},
${systemPrompt ? `    system_instruction=${escapedSysPrompt},\n` : ''})

response = client.models.generate_content(
    model="${model.toLowerCase().replace(/\s+/g, '-')}",
    contents=${escapedPrompt},
    config=config,
)

print(response.text)
`;

  // 2. Python LangChain
  const pythonLangchain = `import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage

# Initialize LangChain Google Generative AI chat model
llm = ChatGoogleGenerativeAI(
    model="${model.toLowerCase().replace(/\s+/g, '-')}",
    temperature=${temperature},
    max_tokens=${maxTokens},
    google_api_key=os.environ.get("GEMINI_API_KEY"),
)

messages = [
${systemPrompt ? `    SystemMessage(content=${escapedSysPrompt}),\n` : ''}    HumanMessage(content=${escapedPrompt}),
]

response = llm.invoke(messages)
print(response.content)
`;

  // 3. TypeScript @google/genai
  const typescriptGenAI = `import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

async function main() {
  const response = await ai.models.generateContent({
    model: "${model.toLowerCase().replace(/\s+/g, '-')}",
    contents: ${escapedPrompt},
    config: {
      temperature: ${temperature},
      maxOutputTokens: ${maxTokens},
${systemPrompt ? `      systemInstruction: ${escapedSysPrompt},\n` : ''}    },
  });

  console.log(response.text);
}

main().catch(console.error);
`;

  // 4. cURL / REST API
  const curl = `curl "https://generativelanguage.googleapis.com/v1beta/models/${model.toLowerCase().replace(/\s+/g, '-')}:generateContent?key=$GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -X POST \\
  -d '{
    "contents": [
      {
        "role": "user",
        "parts": [{ "text": ${escapedPrompt} }]
      }
    ],
    "generationConfig": {
      "temperature": ${temperature},
      "maxOutputTokens": ${maxTokens}
    }${systemPrompt ? `,\n    "systemInstruction": { "parts": [{ "text": ${escapedSysPrompt} }] }` : ''}
  }'`;

  return {
    'python-genai': pythonGenAI.trim(),
    'python-langchain': pythonLangchain.trim(),
    'typescript-genai': typescriptGenAI.trim(),
    curl: curl.trim(),
  };
}
