// Find tx()/uiText() calls whose options inject short English literals (plural suffixes, nouns) via placeholders.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ts = require("/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/node_modules/typescript/lib/typescript.js");
const REPO="/Users/m97/Desktop/Paperclip AR/paperclip-ar";
function walk(d,o){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){if(e.name!=="node_modules")walk(p,o)}else if(/\.tsx?$/.test(e.name)&&!/\.(test|spec|stories)\./.test(e.name))o.push(p)}return o}
const out=[];
for(const f of walk(path.join(REPO,"ui/src"),[])){
  const src=fs.readFileSync(f,"utf8"); if(!/\b(tx|uiText)\(/.test(src)) continue;
  const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,f.endsWith("x")?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const visit=(n)=>{
    if(ts.isCallExpression(n)){const c=n.expression;const name=ts.isIdentifier(c)?c.text:ts.isPropertyAccessExpression(c)?c.name.text:"";
      if((name==="tx"||name==="uiText")&&n.arguments.length>1&&ts.isObjectLiteralExpression(n.arguments[1])&&ts.isStringLiteral(n.arguments[0])){
        for(const p of n.arguments[1].properties){ if(!ts.isPropertyAssignment(p)) continue;
          const lits=[]; const collect=(x)=>{ if(ts.isStringLiteral(x)||ts.isNoSubstitutionTemplateLiteral(x)) lits.push(x.text); else if(ts.isConditionalExpression(x)){collect(x.whenTrue);collect(x.whenFalse);} else if(ts.isParenthesizedExpression(x)) collect(x.expression); else if(ts.isBinaryExpression(x)) {collect(x.left);collect(x.right);} };
          collect(p.initializer);
          const eng=lits.filter(t=>/[A-Za-z]/.test(t)&&!/^\s*$/.test(t));
          if(ts.isConditionalExpression(p.initializer)&&lits.length>=1&&(eng.length>0||lits.includes(""))&&lits.every(t=>t.length<=40)){
            const {line}=sf.getLineAndCharacterOfPosition(n.getStart(sf));
            out.push({loc:`${path.relative(REPO,f)}:${line+1}`,key:n.arguments[0].text,prop:p.name.getText(sf),lits});
          }
        }
      }
    }
    ts.forEachChild(n,visit);
  }; visit(sf);
}
fs.writeFileSync("plural-sites.json",JSON.stringify(out,null,1));
console.log("sites:",out.length);
for(const o of out) console.log(o.loc,"|",JSON.stringify(o.key).slice(0,80),"|",o.prop,"=",JSON.stringify(o.lits));
