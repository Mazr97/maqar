// Extract tx()/uiText() keys from ui/src with the TypeScript AST and diff against ar.json.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const REPO = "/Users/m97/Desktop/Paperclip AR/paperclip-ar";
const require = createRequire(path.join(REPO, "package.json"));
const ts = require("/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/node_modules/typescript/lib/typescript.js");
const AR = JSON.parse(fs.readFileSync(path.join(REPO, "ui/src/i18n/ui-messages/ar.json"), "utf8"));

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p, out); }
    else if (/\.(tsx?|mts|cts)$/.test(e.name) && !/\.(test|spec|stories)\.|__tests__|\.d\.ts$/.test(p)) out.push(p);
  }
  return out;
}
const files = walk(path.join(REPO, "ui/src"), []);
const keys = new Map(); // key -> Set(locations)
const dynamic = []; // non-literal first args
function add(key, loc) { if (!keys.has(key)) keys.set(key, new Set()); keys.get(key).add(loc); }
for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  if (!/\b(tx|uiText)\s*\(/.test(src)) continue;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rel = path.relative(REPO, file);
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : null;
      if ((name === "tx" || name === "uiText") && node.arguments.length > 0) {
        const a0 = node.arguments[0];
        const { line } = sf.getLineAndCharacterOfPosition(a0.getStart(sf));
        const loc = `${rel}:${line + 1}`;
        if (ts.isStringLiteral(a0) || ts.isNoSubstitutionTemplateLiteral(a0)) {
          let key = a0.text;
          const a1 = node.arguments[1];
          if (a1 && ts.isObjectLiteralExpression(a1)) {
            for (const prop of a1.properties) {
              if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name) && prop.name.text === "context" && ts.isStringLiteral(prop.initializer)) {
                key = `${key}_${prop.initializer.text}`;
              }
            }
          }
          add(key, loc);
        } else {
          dynamic.push({ loc, text: a0.getText(sf).slice(0, 160) });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
const all = [...keys.keys()].sort();
const missing = all.filter((k) => !(k in AR));
const unused = Object.keys(AR).filter((k) => !keys.has(k));
fs.writeFileSync("all-keys.json", JSON.stringify(all, null, 0));
fs.writeFileSync("missing.json", JSON.stringify(Object.fromEntries(missing.map((k) => [k, [...keys.get(k)].slice(0, 3)])), null, 1));
fs.writeFileSync("unused.json", JSON.stringify(unused, null, 1));
fs.writeFileSync("dynamic.json", JSON.stringify(dynamic, null, 1));
console.log(`files scanned: ${files.length}`);
console.log(`distinct keys: ${all.length}`);
console.log(`translated (in ar.json): ${all.length - missing.length}`);
console.log(`missing: ${missing.length}`);
console.log(`ar.json keys unused in code: ${unused.length}`);
console.log(`dynamic first args: ${dynamic.length}`);
