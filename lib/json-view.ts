export type JsonTokenType =
  | "key"
  | "string"
  | "number"
  | "keyword"
  | "punctuation"
  | "whitespace";

export type JsonToken = { type: JsonTokenType; text: string };

// Far deeper than any real config, shallow enough that indentation (which
// grows with depth on every line) can't blow a 32KB secret up into a string
// that freezes the tab.
const MAX_DEPTH = 100;

// One capture group per type, in this order. A string is a key when a colon
// follows it.
const TOKEN_TYPES: JsonTokenType[] = [
  "key",
  "string",
  "number",
  "keyword",
  "punctuation",
  "whitespace",
];
const TOKEN_PATTERN =
  /("[^"\\]*(?:\\.[^"\\]*)*"(?=\s*:))|("[^"\\]*(?:\\.[^"\\]*)*")|(-?\d[\d.eE+-]*)|(true|false|null)|([{}[\],:])|(\s+)/g;

/** Splits text already known to be valid JSON (or one line of it). */
export function tokenizeJson(json: string): JsonToken[] {
  return Array.from(json.matchAll(TOKEN_PATTERN), ([text, ...groups]) => ({
    type: TOKEN_TYPES[groups.findIndex((group) => group !== undefined)],
    text,
  }));
}

/**
 * Returns `text` re-indented if it is a JSON object or array, else null.
 *
 * Only whitespace between tokens changes. Deliberately not
 * JSON.stringify(JSON.parse(text)): that rounds large numbers, drops
 * duplicate keys, reorders integer-like keys and rewrites escapes, so the
 * recipient could be shown a credential that isn't the one they were sent.
 *
 * Bare scalars ("123456", "true") are valid JSON but are far more likely to
 * be a password or PIN, so they aren't treated as JSON.
 */
export function formatJson(text: string): string | null {
  if (!/^\s*[{[]/.test(text)) return null;
  try {
    JSON.parse(text);
  } catch {
    return null;
  }

  const tokens = tokenizeJson(text).filter(
    (token) => token.type !== "whitespace"
  );
  let output = "";
  let depth = 0;
  const newline = () => "\n" + "  ".repeat(depth);

  for (let i = 0; i < tokens.length; i++) {
    const current = tokens[i].text;
    switch (current) {
      case "{":
      case "[": {
        const next = tokens[i + 1].text;
        if (next === "}" || next === "]") {
          output += current + next;
          i++;
          break;
        }
        depth++;
        if (depth > MAX_DEPTH) return null;
        output += current + newline();
        break;
      }
      case "}":
      case "]":
        depth--;
        output += newline() + current;
        break;
      case ",":
        output += current + newline();
        break;
      case ":":
        output += ": ";
        break;
      default:
        output += current;
    }
  }
  return output;
}

export type JsonEntry = {
  path: string[];
  type: JsonTokenType;
  value: string;
};

/**
 * Flattens a JSON object into one entry per value, or returns null if `text`
 * isn't a non-empty object. Works from tokens for the same reason formatJson
 * does: numbers and duplicate keys must survive untouched. Strings are
 * decoded, since a single value is copied to be used, not to be re-parsed.
 */
export function jsonEntries(text: string): JsonEntry[] | null {
  if (!text.trimStart().startsWith("{") || formatJson(text) === null) {
    return null;
  }

  const tokens = tokenizeJson(text).filter(
    (token) => token.type !== "whitespace"
  );
  const entries: JsonEntry[] = [];
  // One path segment per open container: the current key, or array index.
  const path: (string | number)[] = [];
  const add = (type: JsonTokenType, value: string) =>
    entries.push({ path: path.map(String), type, value });

  for (let i = 0; i < tokens.length; i++) {
    const { type, text: current } = tokens[i];
    if (type === "key") {
      path[path.length - 1] = JSON.parse(current);
    } else if (type === "string") {
      add(type, JSON.parse(current));
    } else if (type !== "punctuation") {
      add(type, current);
    } else if (current === "{" || current === "[") {
      const next = tokens[i + 1].text;
      if (next === "}" || next === "]") {
        if (path.length > 0) add(type, current + next);
        i++;
      } else {
        path.push(current === "[" ? 0 : "");
      }
    } else if (current === "}" || current === "]") {
      path.pop();
    } else if (current === ",") {
      const last = path[path.length - 1];
      if (typeof last === "number") path[path.length - 1] = last + 1;
    }
  }
  return entries.length > 0 ? entries : null;
}
