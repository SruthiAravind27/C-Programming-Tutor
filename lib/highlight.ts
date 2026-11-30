/**
 * A small, dependency-free C tokenizer for syntax highlighting.
 * Pointer operators (*, &, ->) get their own token type so they can be
 * shown in the accent yellow used for pointers throughout the app.
 */

export type TokenType =
  | 'comment'
  | 'string'
  | 'keyword'
  | 'type'
  | 'constant'
  | 'number'
  | 'function'
  | 'pointer'
  | 'preprocessor'
  | 'plain';

export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = new Set([
  'if', 'else', 'while', 'for', 'do', 'return', 'break', 'continue', 'switch', 'case', 'default',
  'sizeof', 'struct', 'typedef', 'static', 'const', 'enum', 'union', 'goto',
]);

const TYPES = new Set([
  'int', 'char', 'void', 'bool', 'long', 'short', 'unsigned', 'signed', 'float', 'double', 'size_t',
  'Node', 'List', 'Tree', 'Graph', 'AdjNode', 'Cell',
]);

const CONSTANTS = new Set(['NULL', 'true', 'false', 'MAX_VERTICES']);

const RULES: [TokenType | 'ident', RegExp][] = [
  ['comment', /\/\*[\s\S]*?(\*\/|$)|\/\/.*/y],
  ['preprocessor', /#\s*\w+/y],
  ['string', /"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?/y],
  ['number', /0[xX][0-9a-fA-F]+|\d+(\.\d+)?/y],
  ['ident', /[A-Za-z_]\w*/y],
  ['pointer', /->|&(?!&)|\*/y],
  ['plain', /&&|\s+|[^\sA-Za-z_0-9"'/#*&-]+|[/#-]/y],
];

export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < line.length) {
    let matched = false;
    for (const [type, re] of RULES) {
      re.lastIndex = i;
      const m = re.exec(line);
      if (!m || m[0].length === 0) continue;
      let t: TokenType;
      if (type === 'ident') {
        const word = m[0];
        const rest = line.slice(i + word.length);
        t = KEYWORDS.has(word)
          ? 'keyword'
          : TYPES.has(word)
            ? 'type'
            : CONSTANTS.has(word)
              ? 'constant'
              : /^\s*\(/.test(rest)
                ? 'function'
                : 'plain';
      } else {
        t = type;
      }
      const prev = tokens[tokens.length - 1];
      if (prev && prev.type === t && t === 'plain') prev.text += m[0];
      else tokens.push({ type: t, text: m[0] });
      i += m[0].length;
      matched = true;
      break;
    }
    if (!matched) {
      tokens.push({ type: 'plain', text: line[i] });
      i += 1;
    }
  }
  return tokens;
}

/** Tokenize a whole snippet, carrying block-comment state across lines. */
export function tokenize(code: string): Token[][] {
  let inComment = false;
  return code.split('\n').map((line) => {
    let prefix: Token[] = [];
    let rest = line;
    if (inComment) {
      const end = line.indexOf('*/');
      if (end < 0) return [{ type: 'comment', text: line }];
      prefix = [{ type: 'comment', text: line.slice(0, end + 2) }];
      rest = line.slice(end + 2);
      inComment = false;
    }
    const tokens = [...prefix, ...tokenizeLine(rest)];
    const last = tokens[tokens.length - 1];
    if (last?.type === 'comment' && last.text.startsWith('/*') && !last.text.endsWith('*/')) inComment = true;
    return tokens;
  });
}

/** Monochrome styling: tokens differ by weight and style only, and inherit colour (so active lines can invert). */
export const TOKEN_CLASS: Record<TokenType, string> = {
  comment: 'italic opacity-60',
  string: '',
  keyword: 'font-bold',
  type: 'font-semibold',
  constant: 'font-semibold',
  number: '',
  function: '',
  pointer: 'font-bold',
  preprocessor: 'font-bold',
  plain: '',
};
