import { describe, expect, it } from "vitest";
import { formatJson, jsonEntries, tokenizeJson } from "./json-view";

describe("formatJson", () => {
  it("indents a minified object", () => {
    expect(formatJson('{"user":"demo","port":5432}')).toBe(
      '{\n  "user": "demo",\n  "port": 5432\n}'
    );
  });

  it("indents nested arrays and objects", () => {
    expect(formatJson('[{"a":[1,2]},null]')).toBe(
      '[\n  {\n    "a": [\n      1,\n      2\n    ]\n  },\n  null\n]'
    );
  });

  it("normalises input that is already indented, and ignores outer whitespace", () => {
    expect(formatJson('\n{\n\t"a" :\t1\r\n}\n')).toBe('{\n  "a": 1\n}');
  });

  it("keeps empty containers on one line", () => {
    expect(formatJson('{"a":{ },"b":[\n]}')).toBe(
      '{\n  "a": {},\n  "b": []\n}'
    );
  });

  // A JSON.parse -> JSON.stringify round trip silently corrupts all of these,
  // which would hand the recipient a wrong credential.
  it("never alters values", () => {
    expect(formatJson('{"id":12345678901234567890}')).toContain(
      "12345678901234567890"
    );
    expect(formatJson('{"v":1.0}')).toContain("1.0");
    expect(formatJson('{"v":1e400}')).toContain("1e400");
    expect(formatJson('{"v":"\\u00e9\\/"}')).toContain('"\\u00e9\\/"');
  });

  it("keeps duplicate keys and key order", () => {
    expect(formatJson('{"b":1,"2":2,"1":3,"b":4}')).toBe(
      '{\n  "b": 1,\n  "2": 2,\n  "1": 3,\n  "b": 4\n}'
    );
  });

  it("leaves punctuation inside strings alone", () => {
    expect(formatJson('{"p":"a{b}[c],d:\\"e\\\\"}')).toBe(
      '{\n  "p": "a{b}[c],d:\\"e\\\\"\n}'
    );
  });

  it.each([
    ["a plain password", "hunter2"],
    ["a bare number", "123456"],
    ["a bare keyword", "true"],
    ["a quoted string", '"token"'],
    ["an empty string", ""],
    ["whitespace", "  \n"],
    ["malformed JSON", '{"a":1,}'],
    ["JSON followed by text", '{"a":1} note'],
  ])("does not treat %s as JSON", (_name, input) => {
    expect(formatJson(input)).toBeNull();
  });

  it("falls back to null, not a crash, on extreme nesting", () => {
    const depth = 16_000;
    expect(formatJson("[".repeat(depth) + "]".repeat(depth))).toBeNull();
  });
});

describe("tokenizeJson", () => {
  it("distinguishes keys from string values", () => {
    expect(tokenizeJson('{"a": "b"}')).toEqual([
      { type: "punctuation", text: "{" },
      { type: "key", text: '"a"' },
      { type: "punctuation", text: ":" },
      { type: "whitespace", text: " " },
      { type: "string", text: '"b"' },
      { type: "punctuation", text: "}" },
    ]);
  });

  it("classifies numbers, booleans and null", () => {
    const types = tokenizeJson("[-1.5e+3,true,false,null]")
      .filter((token) => token.type !== "punctuation")
      .map((token) => token.type);
    expect(types).toEqual(["number", "keyword", "keyword", "keyword"]);
  });

  it("loses nothing: joined tokens equal the input", () => {
    const text = formatJson('{"k":[1,"x: y",{"n":null}],"e":{}}')!;
    expect(
      tokenizeJson(text)
        .map((token) => token.text)
        .join("")
    ).toBe(text);
  });
});

describe("jsonEntries", () => {
  it("lists one entry per value, with the full path to it", () => {
    expect(
      jsonEntries('{"db":{"user":"demo","port":5432},"hosts":["a",{"b":true}],"x":null}')
    ).toEqual([
      { path: ["db", "user"], type: "string", value: "demo" },
      { path: ["db", "port"], type: "number", value: "5432" },
      { path: ["hosts", "0"], type: "string", value: "a" },
      { path: ["hosts", "1", "b"], type: "keyword", value: "true" },
      { path: ["x"], type: "keyword", value: "null" },
    ]);
  });

  it("decodes strings and keys, so a PEM key copies with real newlines", () => {
    expect(jsonEntries('{"k\\"1":"-----BEGIN-----\\nabc"}')).toEqual([
      { path: ['k"1'], type: "string", value: "-----BEGIN-----\nabc" },
    ]);
  });

  it("keeps large numbers and duplicate keys exactly", () => {
    expect(jsonEntries('{"a":12345678901234567890,"a":1.0}')).toEqual([
      { path: ["a"], type: "number", value: "12345678901234567890" },
      { path: ["a"], type: "number", value: "1.0" },
    ]);
  });

  it("shows empty containers instead of hiding their key", () => {
    expect(jsonEntries('{"a":{},"b":[ ],"c":1}')).toEqual([
      { path: ["a"], type: "punctuation", value: "{}" },
      { path: ["b"], type: "punctuation", value: "[]" },
      { path: ["c"], type: "number", value: "1" },
    ]);
  });

  it.each([
    ["a top-level array", "[1,2]"],
    ["an empty object", "{}"],
    ["plain text", "hunter2"],
    ["malformed JSON", '{"a":}'],
  ])("returns null for %s", (_name, input) => {
    expect(jsonEntries(input)).toBeNull();
  });
});
