import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("css", css);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("python", python);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);

const detectableLanguages = [
  "bash",
  "css",
  "javascript",
  "json",
  "python",
  "sql",
  "typescript",
  "xml"
];

export function detectSnippetLanguage(code: string): string {
  if (!code.trim()) return "text";
  const result = hljs.highlightAuto(code, detectableLanguages);
  if (!result.language || result.relevance === 0) return "text";
  return result.language === "xml" ? "html" : result.language;
}
