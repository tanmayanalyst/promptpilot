/**
 * Clarity & Meaningfulness Validator for Prompts
 * Detects random keyboard mash, gibberish, meaningless letter/digit sequences,
 * and incomprehensible text (e.g., "fgewugfuwafwni", "1020392038208hfhrehfirfir").
 */

export interface ClarityCheckResult {
  isClear: boolean;
  reason?: string;
  suggestion?: string;
  detectedPattern?: string;
}

// Common dictionary / word stems and syllables to check against
const COMMON_ENGLISH_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could',
  'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think',
  'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even',
  'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'write', 'code', 'create',
  'explain', 'build', 'summarize', 'help', 'generate', 'function', 'test', 'python', 'javascript',
  'react', 'html', 'css', 'sql', 'data', 'prompt', 'model', 'ai', 'list', 'show', 'tell', 'convert',
  'design', 'plan', 'fix', 'debug', 'analyze', 'translate', 'format', 'guide', 'review', 'calculate',
  'find', 'script', 'system', 'api', 'app', 'tool', 'text', 'file', 'query', 'user', 'page', 'email'
]);

/**
 * Checks if a string exhibits high randomness, lack of vowels, excessive consonant clusters,
 * repetitive characters, or lack of any valid dictionary words.
 */
export function checkPromptClarity(input: string): ClarityCheckResult {
  if (!input || typeof input !== 'string') {
    return {
      isClear: false,
      reason: 'Input is empty.',
      suggestion: 'Please enter a prompt or instruction.',
    };
  }

  const trimmed = input.trim();
  if (trimmed.length < 2) {
    return {
      isClear: false,
      reason: 'Input is too short to be a meaningful instruction.',
      suggestion: 'Please enter a complete sentence or clear task (e.g. "Write a Python script to parse CSV files").',
    };
  }

  // 1. Check for single continuous token with excessive length and no spaces
  const tokens = trimmed.split(/\s+/).filter(Boolean);

  // Check for repeated single character (e.g. "aaaaaaa", "111111", "......")
  const uniqueChars = new Set(trimmed.toLowerCase().replace(/\s/g, ''));
  if (trimmed.length >= 6 && uniqueChars.size <= 2) {
    return {
      isClear: false,
      reason: 'Input consists of repetitive characters with no semantic meaning.',
      suggestion: 'Please provide a descriptive prompt (e.g., "Create a summary of recent advancements in AI").',
      detectedPattern: 'repetitive_characters',
    };
  }

  // Check for pure punctuation / symbols
  const alphanumericChars = trimmed.replace(/[^a-zA-Z0-9\u00C0-\u024F\u0900-\u097F\u4E00-\u9FFF]/g, '');
  if (alphanumericChars.length === 0) {
    return {
      isClear: false,
      reason: 'Input contains only symbols or punctuation with no words or instructions.',
      suggestion: 'Please enter a clear textual instruction or question.',
      detectedPattern: 'symbols_only',
    };
  }

  // 2. Check for single token long gibberish (e.g. "fgewugfuwafwni", "1020392038208hfhrehfirfir", "sdkjfhskdjfhks")
  if (tokens.length === 1) {
    const singleWord = tokens[0].toLowerCase();
    
    // If it's a very long unbroken string (> 8 chars) that is not a known programming keyword or word
    if (singleWord.length >= 8) {
      const hasVowels = /[aeiouy\u0900-\u097F\u4E00-\u9FFF]/.test(singleWord);
      const isPureNumbers = /^\d+$/.test(singleWord);
      const isRandomHexOrHash = /^[a-f0-9]{16,}$/i.test(singleWord);
      
      // Consecutive consonants count (e.g., "fgewugfuwafwni" or "hfhrehfirfir" or "bcdfghjkl")
      const maxConsonantCluster = (singleWord.match(/[^aeiouy0-9]{4,}/gi) || []).length > 0;
      
      // Letter-digit interweaving (e.g. "1020392038208hfhrehfirfir")
      const hasInterwovenDigitsAndLetters = /^\d+[a-z]+\d*[a-z]*$/i.test(singleWord) || /^[a-z]+\d+[a-z]+/i.test(singleWord);
      
      if (!hasVowels && singleWord.length >= 5) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" has no vowels and appears to be random keyboard mash.`,
          suggestion: 'Please type a clear, readable sentence explaining what you need.',
          detectedPattern: 'no_vowels_gibberish',
        };
      }

      if (hasInterwovenDigitsAndLetters && singleWord.length >= 10) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" appears to be a random sequence of numbers and letters with no clear meaning.`,
          suggestion: 'Please describe the goal or task you want the AI to perform.',
          detectedPattern: 'mixed_alphanumeric_mash',
        };
      }

      if (isPureNumbers && singleWord.length >= 8) {
        return {
          isClear: false,
          reason: `Input is an isolated string of digits without any accompanying instruction or context.`,
          suggestion: 'Please specify what you want to do with these numbers (e.g., "Calculate the average of these numbers: ...").',
          detectedPattern: 'isolated_digits',
        };
      }

      // Check if word contains known stems
      let containsKnownWord = false;
      for (const word of COMMON_ENGLISH_WORDS) {
        if (word.length >= 4 && singleWord.includes(word)) {
          containsKnownWord = true;
          break;
        }
      }

      if (!containsKnownWord && (maxConsonantCluster || singleWord.length > 12)) {
        return {
          isClear: false,
          reason: `Input "${trimmed}" appears to be random or meaningless text. It does not match standard words or recognizable commands.`,
          suggestion: 'Please provide a clear prompt describing your goal (e.g., "Write a marketing email for a product launch").',
          detectedPattern: 'unrecognized_long_token',
        };
      }
    }
  }

  // 3. Multi-token gibberish analysis (e.g. "asdfg qwert zxcvb", "102938 hfureh bvfyr")
  if (tokens.length >= 2 && tokens.length <= 6) {
    let gibberishTokenCount = 0;
    
    for (const tok of tokens) {
      const cleanTok = tok.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanTok.length >= 4) {
        const hasVowels = /[aeiouy]/.test(cleanTok);
        const isCommon = COMMON_ENGLISH_WORDS.has(cleanTok);
        const hasLongConsonants = /[^aeiouy0-9]{4,}/i.test(cleanTok);
        const hasMixedDigits = /^\d+[a-z]+/i.test(cleanTok) || /^[a-z]+\d+/i.test(cleanTok);
        
        if (!isCommon && (!hasVowels || hasLongConsonants || hasMixedDigits || cleanTok.length > 15)) {
          gibberishTokenCount++;
        }
      }
    }

    // If more than 60% of words look like gibberish
    if (gibberishTokenCount >= Math.ceil(tokens.length * 0.6)) {
      return {
        isClear: false,
        reason: 'Input contains multiple meaningless or unrecognized words with no clear intent.',
        suggestion: 'Please provide a meaningful instruction or question.',
        detectedPattern: 'multi_token_gibberish',
      };
    }
  }

  return {
    isClear: true,
  };
}
