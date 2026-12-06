#!/usr/bin/env python3
"""Validate a translation batch output: usage validate.py batches/batch-NN.json out/batch-NN.json"""
import json,re,sys
b=json.load(open(sys.argv[1],encoding='utf8'))
try:
    o=json.load(open(sys.argv[2],encoding='utf8'))
except Exception as e:
    print("INVALID JSON:",e); sys.exit(1)
keys={it["key"] for it in b["items"]}
tr=o.get("translations",{}); keep=o.get("keep",[]); unsure=o.get("unsure",[])
seen=set(tr)|{x["key"] for x in keep}|{x["key"] for x in unsure}
errs=[]
missing=keys-seen; extra=seen-keys
if missing: errs.append(f"{len(missing)} keys missing from output, e.g. {list(missing)[:5]}")
if extra: errs.append(f"{len(extra)} keys not in batch (typo/altered key?), e.g. {list(extra)[:5]}")
ph=lambda s:sorted(re.findall(r'{{\s*[^}]+?\s*}}',s))
for k,v in tr.items():
    if not isinstance(v,str) or not v.strip(): errs.append(f"empty translation: {k!r}")
    elif ph(k)!=ph(v): errs.append(f"placeholder mismatch: {k!r} -> {v!r}")
    elif v.strip()==k.strip(): errs.append(f"identical to source (put in keep instead): {k!r}")
    elif not re.search(r'[؀-ۿ]',v): errs.append(f"no Arabic letters (put in keep instead?): {k!r} -> {v!r}")
dups=[k for k in tr if any(k==x["key"] for x in keep+unsure)]
if dups: errs.append(f"keys in more than one list: {dups[:5]}")
print(f"translations={len(tr)} keep={len(keep)} unsure={len(unsure)} total={len(seen)}/{len(keys)}")
if errs:
    print("ERRORS:"); [print(" -",e) for e in errs[:40]]; sys.exit(1)
print("OK")
