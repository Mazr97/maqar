// Find English UI text in ui/src that is NOT wrapped in tx()/uiText().
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const REPO = "/Users/m97/Desktop/Paperclip AR/paperclip-ar";
const require = createRequire(import.meta.url);
const ts = require("/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/node_modules/typescript/lib/typescript.js");

const TEXT_ATTRS = new Set(["placeholder","title","aria-label","aria-description","label","description","alt","tooltip","helperText","hint","emptyMessage","emptyText","subtitle","heading","caption","summary","confirmLabel","cancelLabel","actionLabel","buttonLabel","successMessage","errorMessage","message","text","prefix","suffix","badge","eyebrow","tagline"]);
const TEXT_PROPS = new Set(["label","title","description","placeholder","message","tooltip","hint","helperText","emptyMessage","emptyText","subtitle","heading","caption","summary","text","detail","body","eyebrow","name","shortLabel","longLabel","successMessage","errorMessage","reason","explanation"]);
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p, out); }
    else if (/\.(tsx?)$/.test(e.name) && !/\.(test|spec|stories)\.|__tests__|\.d\.ts$|fixtures?\.|test-support|\/fixtures\//.test(p)) out.push(p);
  }
  return out;
}
const files = walk(path.join(REPO, "ui/src"), []);
// English prose heuristic: at least one word of 3+ letters, and either a space or a capitalised word; not a code-ish token.
function looksEnglish(s) {
  const t = s.trim();
  if (t.length < 2) return false;
  if (!/[A-Za-z]{2,}/.test(t)) return false;
  if (/^[a-z0-9_./:#@%-]+$/.test(t)) return false; // tokens, class names, urls, ids
  if (/^(https?:|mailto:|\/|\.\/|#|\.|[A-Z0-9_]+$)/.test(t)) return false; // urls, paths, CONSTANTS
  if (/^[\w-]+(\s[\w-]+)*$/.test(t) && /^[a-z]/.test(t) && !/\s/.test(t)) return false; // single lowercase word
  if (/^(\d+|[^A-Za-z]*)$/.test(t)) return false;
  return true;
}
function insideTranslation(node) {
  // skip if any ancestor is a call to tx()/uiText()
  let n = node.parent;
  while (n) {
    if (ts.isCallExpression(n)) {
      const c = n.expression; const name = ts.isIdentifier(c) ? c.text : ts.isPropertyAccessExpression(c) ? c.name.text : "";
      if (name === "tx" || name === "uiText" || name === "t") return true;
    }
    n = n.parent;
  }
  return false;
}
const findings = [];
for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rel = path.relative(REPO, file);
  const report = (node, kind, text) => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    findings.push({ loc: `${rel}:${line + 1}`, kind, text: text.trim().replace(/\s+/g, " ").slice(0, 140) });
  };
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      const t = node.getText(sf);
      if (looksEnglish(t) && !insideTranslation(node)) report(node, "jsx-text", t);
    } else if (ts.isJsxAttribute(node) && node.initializer && ts.isIdentifier(node.name) && TEXT_ATTRS.has(node.name.text)) {
      const init = node.initializer;
      const lit = ts.isStringLiteral(init) ? init : (ts.isJsxExpression(init) && init.expression && (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))) ? init.expression : null;
      if (lit && looksEnglish(lit.text) && !insideTranslation(node)) report(node, `attr:${node.name.text}`, lit.text);
    } else if (ts.isJsxExpression(node) && node.expression && ts.isParenthesizedExpression(node.parent) === false) {
      const e = node.expression;
      // {"Literal text"} or {cond ? "A" : "B"} inside JSX children
      if (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)) {
        const lits = [];
        const collect = (x) => { if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) lits.push(x); else if (ts.isConditionalExpression(x)) { collect(x.whenTrue); collect(x.whenFalse); } else if (ts.isBinaryExpression(x) && (x.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || x.operatorToken.kind === ts.SyntaxKind.BarBarToken || x.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)) { collect(x.right); } else if (ts.isParenthesizedExpression(x)) collect(x.expression); };
        collect(e);
        for (const l of lits) if (looksEnglish(l.text) && !insideTranslation(l)) report(l, "jsx-expr-literal", l.text);
      }
    } else if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) && TEXT_PROPS.has(node.name.text)) {
      const init = node.initializer;
      if ((ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) && looksEnglish(init.text) && /\s/.test(init.text.trim()) && !insideTranslation(node)) report(init, `prop:${node.name.text}`, init.text);
    } else if (ts.isTemplateExpression(node) && (ts.isJsxExpression(node.parent)) && !insideTranslation(node)) {
      const t = node.getText(sf);
      if (/[A-Za-z]{3,}\s[A-Za-z]{2,}/.test(t.replace(/\$\{[^}]*\}/g, ""))) report(node, "jsx-template", t);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
fs.writeFileSync("residual.json", JSON.stringify(findings, null, 1));
const byKind = {}; for (const f of findings) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
console.log("findings:", findings.length, byKind);
