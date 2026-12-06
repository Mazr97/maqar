#!/usr/bin/env python3
"""Re-apply source-anchored exceptions after any wrapper run: test-anchored snippets, literal-typed labels, toast title."""
import re,json,os,difflib,subprocess
S=os.path.dirname(os.path.abspath(__file__)); REPO="/Users/m97/Desktop/Paperclip AR/paperclip-ar"; PRE=f"{S}/prewrap"; UI="ui/src/"
test=open(f"{REPO}/ui/src/lib/analytics/replay-masking.test.tsx").read()
anchors=[(UI+m.group(1),json.loads(m.group(2))) for m in re.finditer(r'\{\s*file:\s*"([^"]+)",\s*content:\s*("(?:[^"\\]|\\.)*")\s*\}',test)]
anchors.append((UI+"pages/apps/chat/ChatEndpointSetup.tsx","ordinary\n          mentions are not delivered to bots"))
def revert(rel,needle):
    cur_p=f"{REPO}/{rel}"; pre=open(f"{PRE}/{rel}").read(); cur=open(cur_p).read()
    if needle in cur: return None
    if needle not in pre: return "ANCHOR NOT IN PREWRAP"
    idx=pre.index(needle); a1=pre.count("\n",0,idx); a2=pre.count("\n",0,idx+len(needle))
    pl=pre.splitlines(keepends=True); cl=cur.splitlines(keepends=True); out=[]; n=0
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,pl,cl,autojunk=False).get_opcodes():
        if tag=="equal": out+=cl[j1:j2]
        elif i2>=a1-1 and i1<=a2+1: out+=pl[i1:i2]; n+=1
        else: out+=cl[j1:j2]
    new="".join(out)
    if needle not in new: return f"STILL MISSING ({n} hunks)"
    open(cur_p,"w").write(new); return f"reverted {n}"
for rel,needle in anchors:
    r=revert(rel,needle)
    if r: print(f"{rel}: {needle[:50]!r} -> {r}")
for p in subprocess.run(["grep","-rl","Run retry failed",f"{REPO}/ui/src"],capture_output=True,text=True).stdout.splitlines():
    s=open(p).read(); n=re.sub(r'title: (?:uiText|tx)\("Run retry failed"\)','title: "Run retry failed"',s)
    if n!=s: open(p,"w").write(n); print("literal title:",os.path.relpath(p,REPO))
p=f"{REPO}/ui/src/pages/IssueDetail.tsx"; s=open(p).read(); n=s.replace('<AttributionAvatar label={tx("Assignee")} actor={assignee} />','<AttributionAvatar label="Assignee" actor={assignee} />').replace('label={tx("Originating")}','label="Originating"')
if n!=s: open(p,"w").write(n); print("IssueDetail labels restored")
p=f"{REPO}/ui/src/pages/apps/Connections.tsx"; s=open(p).read()
n=re.sub(r'label: (?:uiText|tx)\("(Not connected|Needs attention|Healthy|Paused|Retired)"\)',r'label: "\1"',s)
if n!=s: open(p,"w").write(n); print("Connections labels restored")
print("post-wrap fixes done")
