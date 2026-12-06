// AST-driven wrapper: wraps unwrapped English UI text in ui/src with tx()/uiText().
// Usage: node wrap-residual.mjs [--apply]   (default: dry run, writes wrap-plan.json)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const REPO = "/Users/m97/Desktop/Paperclip AR/paperclip-ar";
const UI = path.join(REPO, "ui");
const require = createRequire(import.meta.url);
const ts = require("/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/node_modules/typescript/lib/typescript.js");
const APPLY = process.argv.includes("--apply");
const SKIP_FILES = (process.env.WRAP_SKIP_FILES || "").split(",").filter(Boolean);
const SKIP_KEYS = new Set(fs.existsSync("wrap-skip-keys.json") ? JSON.parse(fs.readFileSync("wrap-skip-keys.json", "utf8")) : []);

const EXCLUDE = /\.(test|spec|stories)\.|__tests__|\.d\.ts$|\/fixtures?\/|[.-]fixtures?\.tsx?$|test-support|artifact-directions|UxLab|DesignGuide|DesignSandbox|Lab\.tsx$|preview-main|\/storybook\/|\/i18n\//;
const TEXT_ATTRS = new Set(["rightLabel","leftLabel","emptyLabel","ariaLabel","valueLabel","placeholder","title","aria-label","aria-description","label","description","alt","tooltip","helperText","hint","emptyMessage","emptyText","subtitle","heading","caption","summary","confirmLabel","cancelLabel","actionLabel","buttonLabel","successMessage","errorMessage","message","text","eyebrow","tagline"]);
const TEXT_PROPS = new Set(["label","title","description","placeholder","message","tooltip","hint","helperText","emptyMessage","emptyText","subtitle","heading","caption","summary","text","detail","body","eyebrow","shortLabel","longLabel","successMessage","errorMessage"]);

// ---- tsconfig / program (for type info) ----
const cfgPath = path.join(UI, "tsconfig.json");
const cfg = ts.readConfigFile(cfgPath, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, UI);
const rootFiles = parsed.fileNames.filter((f) => f.includes("/ui/src/"));
const program = ts.createProgram(rootFiles, { ...parsed.options, noEmit: true });
const checker = program.getTypeChecker();

function decodeEntities(s) {
  return s.replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lsquo;/g, "‘").replace(/&rsquo;/g, "’").replace(/&ldquo;/g, "“").replace(/&rdquo;/g, "”").replace(/&hellip;/g, "…").replace(/&middot;/g, "·").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&rarr;/g, "→").replace(/&larr;/g, "←").replace(/&times;/g, "×").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&rsaquo;/g, "›").replace(/&lsaquo;/g, "‹").replace(/&laquo;/g, "«").replace(/&raquo;/g, "»").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function norm(s) { return decodeEntities(s).replace(/\s+/g, " ").trim(); }
function looksEnglish(t) {
  t = norm(t);
  if (t.length < 2) return false;
  if (!/[A-Za-z]{2,}/.test(t)) return false;
  if (/^[a-z0-9_./:#@%+-]+$/.test(t)) return false;               // tokens, class names, ids, urls
  if (/^(https?:|mailto:|\/|\.\/|~\/|#|\$|--|-{1,2}[a-z])/.test(t)) return false; // urls, paths, flags
  if (/^[A-Z][A-Z0-9_]*$/.test(t) && t.length > 1 && !/^(OK|ON|OFF|AND|OR|ALL|NEW|API|URL|ID|CPU|RAM)$/.test(t)) return false; // CONSTANTS
  if (/^[A-Z]+ \/\S*$/.test(t)) return false;                         // HTTP method + path
  if (/^\S+@\S+\.\S+$/.test(t)) return false;                         // email
  if (/^[\{\[]/.test(t)) return false;                               // json
  if (/^(\d+(\.\d+)*|v\d[\w.-]*|[\d.,:%\s/-]+)$/.test(t)) return false;
  if (/^\w+(\.\w+)+$/.test(t)) return false;                          // dotted identifiers / file names
  if (/^[A-Za-z]+\(\)$/.test(t)) return false;                        // fn()
  if (/^<\/?[a-zA-Z]+>$/.test(t)) return false;
  if (/^[a-z]+([A-Z][a-z0-9]+)+$/.test(t)) return false;              // camelCase
  if (/^[a-z]+(_[a-z0-9]+)+$/.test(t)) return false;                  // snake_case
  if (/^[A-Za-z]+-[A-Za-z0-9-]+$/.test(t) && !/\s/.test(t) && /^[a-z]/.test(t)) return false; // kebab-case
  if (/^(YYYY|HH:mm|MM-DD)/.test(t)) return false;
  return true;
}
function insideTranslation(node) {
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
function txInScope(node) {
  let n = node.parent;
  while (n) {
    if (ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n)) {
      const body = n.body;
      if (body && ts.isBlock(body)) {
        for (const st of body.statements) {
          if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) {
            if (ts.isIdentifier(d.name) && d.name.text === "tx" && d.initializer && ts.isCallExpression(d.initializer)) return true;
          }
        }
      }
    }
    n = n.parent;
  }
  return false;
}
function isStringy(expr) {
  try {
    const t = checker.getTypeAtLocation(expr);
    const ok = (ty) => (ty.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike)) !== 0;
    if (t.isUnion()) return t.types.every((u) => ok(u) || (u.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) !== 0) && t.types.some(ok);
    return ok(t);
  } catch { return false; }
}
function simpleExpr(e) {
  if (ts.isBinaryExpression(e) && [ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken].includes(e.operatorToken.kind)) return (ts.isNumericLiteral(e.left) || simpleExpr(e.left)) && (ts.isNumericLiteral(e.right) || simpleExpr(e.right));
  return ts.isIdentifier(e) || ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e) || ts.isCallExpression(e) || ts.isNonNullExpression(e) || (ts.isParenthesizedExpression(e) && simpleExpr(e.expression)) || ts.isNumericLiteral(e) || (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken);
}
function placeholderName(e, used) {
  let base = "value";
  const strip = (s) => s.replace(/^(format|render|get|to|display)([A-Z])/, (_, __, c) => c.toLowerCase());
  if (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e)) return placeholderName(e.expression, used);
  if (ts.isIdentifier(e)) base = e.text;
  else if (ts.isPropertyAccessExpression(e)) base = e.name.text;
  else if (ts.isElementAccessExpression(e)) base = ts.isIdentifier(e.expression) ? e.expression.text : "value";
  else if (ts.isCallExpression(e)) { const c = e.expression; const callee = ts.isIdentifier(c) ? c.text : ts.isPropertyAccessExpression(c) ? c.name.text : ""; base = strip(callee || "value");
    if (callee === "tx" || callee === "uiText") base = "text";
    else if (/^(String|Number|Boolean|round|floor|ceil|trunc|abs|format\w*|render\w*|display\w*|to\w+|humanize\w*|describe\w*)$/.test(callee) && e.arguments.length) { const a = e.arguments[0]; if (ts.isIdentifier(a)) base = a.text; else if (ts.isPropertyAccessExpression(a)) base = a.name.text; else if (ts.isCallExpression(a) && ts.isPropertyAccessExpression(a.expression) && ts.isIdentifier(a.expression.expression)) base = a.expression.expression.text; }
  }
  else if (ts.isBinaryExpression(e)) return placeholderName(e.left, used);
  base = base.replace(/[^A-Za-z0-9_]/g, "") || "value";
  if (/^\d/.test(base)) base = "v" + base;
  let name = base, i = 2; while (used.has(name)) name = base + i++;
  return name;
}


const isStrLit = (x) => ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x);
function condPair(e) { // ConditionalExpression with two string-literal branches, or null
  let x = e; while (ts.isParenthesizedExpression(x)) x = x.expression;
  return ts.isConditionalExpression(x) && isStrLit(x.whenTrue) && isStrLit(x.whenFalse) ? x : null;
}
// parts: [{kind:'text', text} | {kind:'lit', text} | {kind:'cond', node} | {kind:'expr', node}]
function buildPluralRun(parts, sf, f) {
  const conds = parts.filter((p) => p.kind === "cond");
  if (conds.length < 1 || conds.length > 2) return null;
  const used = new Set(); const vars = [];
  const keyFor = (branches) => {
    let key = ""; let ci = 0;
    for (const p of parts) {
      if (p.kind === "text") { const raw = decodeEntities(p.text); const lead = /^\s/.test(raw) ? " " : ""; const trail = /\s$/.test(raw) ? " " : ""; key += lead + raw.replace(/\s+/g, " ").trim() + trail; }
      else if (p.kind === "lit") key += p.text;
      else if (p.kind === "cond") { key += branches[ci++] ? p.node.whenTrue.text : p.node.whenFalse.text; }
      else { const exprText = p.node.getText(sf); let found = vars.find((v) => v.exprText === exprText); if (!found) { const name = placeholderName(p.node, used); used.add(name); found = { name, exprText }; vars.push(found); } key += `{{${found.name}}}`; }
    }
    return key.replace(/\s+/g, " ").trim();
  };
  const keys = conds.length === 1 ? [keyFor([true]), keyFor([false])] : [keyFor([true, true]), keyFor([true, false]), keyFor([false, true]), keyFor([false, false])];
  if (keys.some((k) => !/[A-Za-z]{2,}/.test(k.replace(/\{\{[^}]*\}\}/g, "")))) return null;
  const opts = vars.length ? `, { ${vars.map((v) => (v.name === v.exprText ? v.name : `${v.name}: ${v.exprText}`)).join(", ")} }` : "";
  const call = (k) => `${f}(${q(k)}${opts})`;
  const c1 = `(${conds[0].node.condition.getText(sf)})`;
  let text;
  if (conds.length === 1) text = `${c1} ? ${call(keys[0])} : ${call(keys[1])}`;
  else { const c2 = `(${conds[1].node.condition.getText(sf)})`; text = `${c1} ? (${c2} ? ${call(keys[0])} : ${call(keys[1])}) : (${c2} ? ${call(keys[2])} : ${call(keys[3])})`; }
  return { text, keys };
}

const edits = new Map(); // file -> [{start,end,text,key,kind}]
const importsNeeded = new Map(); // file -> true
const allKeys = new Map(); // key -> [loc]
const skipped = []; // things we chose not to wrap
function junkKey(key) {
  const noPh = key.replace(/\{\{[^}]*\}\}/g, "");
  if (!/[A-Za-z]{2,}/.test(noPh)) return "no words";
  if (/^[a-z][a-z0-9:\/\[\]._-]*( [a-z][a-z0-9:\/\[\]._-]*)+$/.test(key) && key.includes("-") && !/[A-Z]/.test(key)) return "css classes";
  if (/^(bash|cd|pnpm|npm run|npx|git|curl|docker|export|echo|sudo|brew|python3?|node|ssh|chmod|mkdir|rm|cp|mv)\s/.test(key)) return "shell command";
  if (/^(\{\{\w+\}\}|\S+) (exec|run) --/.test(key)) return "cli example";
  if (/^(arn:|secretsmanager:|updated:|\/task@|_[^_]+_$|~\{\{\w+\}\} \w+$)/.test(key)) return "code token";
  if (/^<[^>]+>$/.test(key)) return "angle token";
  if (/^(const|let|var|router\.|await |if \(|return |import |export )/.test(key) || /=> \{$/.test(key)) return "js code";
  return null;
}
function addEditMulti(sf, file, start, end, text, keys, kind) {
  for (const k of keys) { const junk = junkKey(k); if (junk || SKIP_KEYS.has(k)) { skipped.push({ file: path.relative(REPO, file), key: k, reason: junk || "skip-list" }); return; } }
  if (!edits.has(file)) edits.set(file, []);
  const list = edits.get(file);
  for (const e of list) if (start < e.end && end > e.start) return;
  list.push({ start, end, text, key: keys[0], kind });
  const { line } = sf.getLineAndCharacterOfPosition(start);
  const loc = `${path.relative(REPO, file)}:${line + 1}`;
  for (const k of keys) { if (!allKeys.has(k)) allKeys.set(k, []); allKeys.get(k).push(loc); }
}
function addEdit(sf, file, start, end, text, key, kind) {
  const junk = junkKey(key);
  if (junk) { skipped.push({ file: path.relative(REPO, file), key, reason: junk }); return; }
  if (SKIP_KEYS.has(key)) { skipped.push({ file: path.relative(REPO, file), key, reason: "skip-list" }); return; }
  if (!edits.has(file)) edits.set(file, []);
  const list = edits.get(file);
  for (const e of list) if (start < e.end && end > e.start) return; // overlap: keep first
  list.push({ start, end, text, key, kind });
  const { line } = sf.getLineAndCharacterOfPosition(start);
  const loc = `${path.relative(REPO, file)}:${line + 1}`;
  if (!allKeys.has(key)) allKeys.set(key, []);
  allKeys.get(key).push(loc);
}
const q = (s) => JSON.stringify(s);

for (const sf of program.getSourceFiles()) {
  const file = sf.fileName;
  if (!file.includes("/ui/src/") || !/\.tsx?$/.test(file) || file.includes("node_modules") || EXCLUDE.test(file) || SKIP_FILES.some((f) => file.endsWith(f))) continue;
  const src = sf.getFullText();
  let needsUiText = false;
  const fn = (node) => (txInScope(node) ? "tx" : (needsUiText = true, "uiText"));

  const visit = (node) => {
    // ---- children runs of JSX elements / fragments ----
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      const children = node.children;
      const nonWs = children.filter((c) => !(ts.isJsxText(c) && /^\s*$/.test(c.text)));
      const singleWordOk = (c) => nonWs.length >= 2 && /^\s*[a-z]{2,}[.,:;!?]?\s*$/.test(c.text) && !/^\s*(px|em|rem|ms|vs|id|ok|px)\b/.test(c.text);
      const texts = children.filter((c) => ts.isJsxText(c) && (looksEnglish(c.text) || singleWordOk(c)) && !/^\s*$/.test(c.text));
      if (texts.length && !insideTranslation(node)) {
        const exprs = children.filter((c) => ts.isJsxExpression(c));
        const hasElement = children.some((c) => ts.isJsxElement(c) || ts.isJsxSelfClosingElement(c) || ts.isJsxFragment(c));
        const exprOk = exprs.every((c) => c.expression && !c.dotDotDotToken && ((ts.isStringLiteral(c.expression) && !/[{}]/.test(c.expression.text)) || (simpleExpr(c.expression) && isStringy(c.expression))));
        const wordy = (s) => /[A-Za-z]{2,}/.test(s);
        // plural / alternation runs: {n} item{n === 1 ? "" : "s"} ...
        const condExprs = exprs.filter((c) => c.expression && condPair(c.expression));
        if (condExprs.length >= 1 && condExprs.length <= 2 && !hasElement && exprs.every((c) => c.expression && !c.dotDotDotToken && (condPair(c.expression) || (ts.isStringLiteral(c.expression) && !/[{}]/.test(c.expression.text)) || (simpleExpr(c.expression) && isStringy(c.expression))))) {
          const parts = children.map((c) => ts.isJsxText(c) ? { kind: "text", text: src.slice(c.pos, c.end) } : ts.isStringLiteral(c.expression) ? { kind: "lit", text: c.expression.text } : condPair(c.expression) ? { kind: "cond", node: condPair(c.expression) } : { kind: "expr", node: c.expression });
          const built = buildPluralRun(parts, sf, fn(node));
          if (built) {
            addEditMulti(sf, file, children[0].getFullStart(), children[children.length - 1].getEnd(), `{${built.text}}`, built.keys, "plural-run");
            if (ts.isJsxElement(node)) ts.forEachChild(node.openingElement, visit);
            return;
          }
        }
        const combinable = !hasElement && exprOk && exprs.some((c) => c.expression && !ts.isStringLiteral(c.expression)) && children.filter((c) => ts.isJsxText(c) && wordy(c.text)).length >= 1;
        if (combinable) {
          const used = new Set(); const vars = []; let key = "";
          for (const c of children) {
            if (ts.isJsxText(c)) { const raw = decodeEntities(src.slice(c.pos, c.end)); const lead = /^\s/.test(raw) ? " " : ""; const trail = /\s$/.test(raw) ? " " : ""; key += lead + raw.replace(/\s+/g, " ").trim() + trail; }
            else if (ts.isJsxExpression(c) && c.expression) {
              const e = c.expression;
              if (ts.isStringLiteral(e)) key += e.text;
              else { const exprText = e.getText(sf); let found = vars.find((v) => v.exprText === exprText); if (!found) { const name = placeholderName(e, used); used.add(name); found = { name, exprText }; vars.push(found); } key += `{{${found.name}}}`; }
            }
          }
          key = key.replace(/\s+/g, " ").trim();
          const start = children[0].getFullStart(); const end = children[children.length - 1].getEnd();
          const f = fn(node);
          const opts = vars.length ? `, { ${vars.map((v) => (v.name === v.exprText ? v.name : `${v.name}: ${v.exprText}`)).join(", ")} }` : "";
          addEdit(sf, file, start, end, `{${f}(${q(key)}${opts})}`, key, "combined");
          // still visit expressions? they are simple; nothing nested. Visit attributes of opening element:
          if (ts.isJsxElement(node)) ts.forEachChild(node.openingElement, visit);
          return;
        }
        // fragment-wise wrapping of each text child
        for (const c of texts) {
          const raw = src.slice(c.pos, c.end); const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
          const key = norm(m[2]); if (!key) continue;
          const start = c.pos + m[1].length; const end = c.end - m[3].length;
          // keep an explicit space when the text touched a sibling on the same line
          const leadSpace = m[1].length && !m[1].includes("\n") ? "" : ""; // whitespace stays outside the edit anyway
          addEdit(sf, file, start, end, `{${fn(c)}(${q(key)})}`, key, "jsx-text");
        }
      }
    }
    // ---- string literals in JSX expression children: {cond ? "A" : "B"}, {x && "A"}, {`tpl ${v}`} ----
    if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)) && !insideTranslation(node)) {
      const lits = []; const tpls = [];
      const collect = (x) => {
        if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) lits.push(x);
        else if (ts.isTemplateExpression(x)) tpls.push(x);
        else if (ts.isConditionalExpression(x)) { collect(x.whenTrue); collect(x.whenFalse); }
        else if (ts.isBinaryExpression(x) && [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(x.operatorToken.kind)) { collect(x.right); if (x.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) collect(x.left); }
        else if (ts.isParenthesizedExpression(x)) collect(x.expression);
      };
      collect(node.expression);
      for (const l of lits) if (looksEnglish(l.text) && !insideTranslation(l)) addEdit(sf, file, l.getStart(sf), l.getEnd(), `${fn(l)}(${q(norm(l.text))})`, norm(l.text), "jsx-expr-literal");
      for (const t of tpls) {
        const plain = t.head.text + t.templateSpans.map((s) => s.literal.text).join(" ");
        if (!/[A-Za-z]{3,}/.test(plain) || !looksEnglish(plain.trim())) continue;
        if (t.templateSpans.some((s) => condPair(s.expression)) && t.templateSpans.every((s) => condPair(s.expression) || (simpleExpr(s.expression) && isStringy(s.expression)))) {
          const parts = [{ kind: "lit", text: t.head.text }];
          for (const s of t.templateSpans) { parts.push(condPair(s.expression) ? { kind: "cond", node: condPair(s.expression) } : { kind: "expr", node: s.expression }); parts.push({ kind: "lit", text: s.literal.text }); }
          const built = buildPluralRun(parts, sf, fn(t));
          if (built) addEditMulti(sf, file, t.getStart(sf), t.getEnd(), built.text, built.keys, "plural-template");
          else skipped.push({ file: path.relative(REPO, file), key: t.getText(sf).slice(0, 120), reason: "template plural >2 conds" });
          continue;
        }
        if (!t.templateSpans.every((s) => simpleExpr(s.expression) && isStringy(s.expression))) { skipped.push({ file: path.relative(REPO, file), key: t.getText(sf).slice(0, 120), reason: "template with non-string expr" }); continue; }
        const used = new Set(); const vars = []; let key = t.head.text;
        for (const s of t.templateSpans) { const e = s.expression; const exprText = e.getText(sf); let found = vars.find((v) => v.exprText === exprText); if (!found) { const name = placeholderName(e, used); used.add(name); found = { name, exprText }; vars.push(found); } key += `{{${found.name}}}` + s.literal.text; }
        key = decodeEntities(key).replace(/\s+/g, " ").trim();
        const opts = `, { ${vars.map((v) => (v.name === v.exprText ? v.name : `${v.name}: ${v.exprText}`)).join(", ")} }`;
        addEdit(sf, file, t.getStart(sf), t.getEnd(), `${fn(t)}(${q(key)}${opts})`, key, "jsx-template");
      }
    }
    // ---- JSX attributes ----
    if (ts.isJsxAttribute(node) && node.initializer && ts.isIdentifier(node.name) && TEXT_ATTRS.has(node.name.text) && !insideTranslation(node)) {
      const init = node.initializer;
      const lit = ts.isStringLiteral(init) ? init : (ts.isJsxExpression(init) && init.expression && (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))) ? init.expression : null;
      if (lit && looksEnglish(lit.text)) {
        const key = norm(lit.text);
        addEdit(sf, file, init.getStart(sf), init.getEnd(), `{${fn(node)}(${q(key)})}`, key, `attr:${node.name.text}`);
      } else if (ts.isJsxExpression(init) && init.expression && !ts.isTemplateExpression(init.expression) && !ts.isStringLiteral(init.expression)) {
        const lits = []; const collect = (x) => { if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) lits.push(x); else if (ts.isConditionalExpression(x)) { collect(x.whenTrue); collect(x.whenFalse); } else if (ts.isBinaryExpression(x) && [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(x.operatorToken.kind)) { collect(x.left); collect(x.right); } else if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) collect(x.right); else if (ts.isParenthesizedExpression(x)) collect(x.expression); };
        collect(init.expression);
        for (const l of lits) if (looksEnglish(l.text) && !insideTranslation(l)) addEdit(sf, file, l.getStart(sf), l.getEnd(), `${fn(l)}(${q(norm(l.text))})`, norm(l.text), `attr-literal:${node.name.text}`);
      } else if (ts.isJsxExpression(init) && init.expression && ts.isTemplateExpression(init.expression)) {
        const t = init.expression;
        const plain = t.head.text + t.templateSpans.map((s) => s.literal.text).join(" ");
        if (/[A-Za-z]{3,}/.test(plain) && looksEnglish(plain.trim()) && t.templateSpans.some((s) => condPair(s.expression)) && t.templateSpans.every((s) => condPair(s.expression) || (simpleExpr(s.expression) && isStringy(s.expression)))) {
          const parts = [{ kind: "lit", text: t.head.text }];
          for (const sp of t.templateSpans) { parts.push(condPair(sp.expression) ? { kind: "cond", node: condPair(sp.expression) } : { kind: "expr", node: sp.expression }); parts.push({ kind: "lit", text: sp.literal.text }); }
          const built = buildPluralRun(parts, sf, fn(node));
          if (built) addEditMulti(sf, file, init.getStart(sf), init.getEnd(), `{${built.text}}`, built.keys, `attr-plural:${node.name.text}`);
        } else if (/[A-Za-z]{3,}/.test(plain) && looksEnglish(plain.trim()) && t.templateSpans.every((s) => simpleExpr(s.expression) && isStringy(s.expression))) {
          const used = new Set(); const vars = []; let key = t.head.text;
          for (const s of t.templateSpans) { const e = s.expression; const exprText = e.getText(sf); let found = vars.find((v) => v.exprText === exprText); if (!found) { const name = placeholderName(e, used); used.add(name); found = { name, exprText }; vars.push(found); } key += `{{${found.name}}}` + s.literal.text; }
          key = decodeEntities(key).replace(/\s+/g, " ").trim();
          const opts = `, { ${vars.map((v) => (v.name === v.exprText ? v.name : `${v.name}: ${v.exprText}`)).join(", ")} }`;
          addEdit(sf, file, init.getStart(sf), init.getEnd(), `{${fn(node)}(${q(key)}${opts})}`, key, `attr-template:${node.name.text}`);
        }
      }
    }
    // ---- object literal props (label/title/description/...) with prose ----
    if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) && TEXT_PROPS.has(node.name.text) && !insideTranslation(node)) {
      const init = node.initializer;
      if ((ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) && looksEnglish(init.text) && /\s/.test(init.text.trim())) {
        const key = norm(init.text);
        addEdit(sf, file, init.getStart(sf), init.getEnd(), `${fn(node)}(${q(key)})`, key, `prop:${node.name.text}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (needsUiText && edits.has(file)) importsNeeded.set(file, true);
}

// ---- apply ----
let filesChanged = 0, editCount = 0;
for (const [file, list] of edits) {
  list.sort((a, b) => b.start - a.start);
  let src = fs.readFileSync(file, "utf8");
  for (const e of list) { src = src.slice(0, e.start) + e.text + src.slice(e.end); editCount++; }
  if (importsNeeded.get(file) && !/import\s*\{[^}]*\buiText\b[^}]*\}\s*from\s*["'][^"']*i18n\/ui-text["']/.test(src)) {
    const m = src.match(/import\s*\{([^}]*)\}\s*from\s*(["'][^"']*i18n\/ui-text["'])\s*;?/);
    if (m) src = src.replace(m[0], `import {${m[1].trimEnd().replace(/,\s*$/, "")}, uiText } from ${m[2]};`);
    else {
      const rel = path.relative(path.dirname(file), path.join(UI, "src/i18n/ui-text")).replace(/\\/g, "/");
      const line = `import { uiText } from "${rel.startsWith(".") ? rel : "./" + rel}";\n`;
      // insert after the last top-level import
      const sf2 = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      let pos = 0; for (const st of sf2.statements) { if (ts.isImportDeclaration(st)) pos = st.getEnd(); else break; }
      src = pos ? src.slice(0, pos) + "\n" + line.trimEnd() + src.slice(pos) : line + src;
    }
  }
  if (APPLY) fs.writeFileSync(file, src);
  filesChanged++;
}
fs.writeFileSync("wrap-plan.json", JSON.stringify({ keys: Object.fromEntries([...allKeys].sort()), skipped }, null, 1));
const kinds = {}; for (const l of edits.values()) for (const e of l) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
console.log(`${APPLY ? "APPLIED" : "DRY RUN"}: files=${filesChanged} edits=${editCount} distinct keys=${allKeys.size} skipped=${skipped.length}`, kinds);
