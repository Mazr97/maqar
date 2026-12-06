#!/usr/bin/env python3
"""Merge validated out/batch-*.json translations into ar.json (sorted, case-insensitive) and collect keep/unsure lists."""
import json,glob,re,sys,collections
AR="/Users/m97/Desktop/Paperclip AR/paperclip-ar/ui/src/i18n/ui-messages/ar.json"
ar=json.load(open(AR,encoding='utf8'))
allkeys=set(json.load(open('all-keys.json')))
added=0; keep=[]; unsure=[]; latin=collections.Counter(); latin_examples={}
PROPER=set("""Paperclip Claude Codex OpenAI Anthropic ChatGPT Gemini Grok Cursor OpenCode Hermes Pi Slack Discord Telegram GitHub Google AWS Vercel Railway Tailscale Zapier PostHog Speko Photon Muse Honcho AgentMail Ollama JetBrains Daytona E2B Docker Linux Windows macOS Chrome Node npm pnpm MCP ACP PRP OAuth HTTP HTTPS URL API JSON CSV SSH SHA ARN PID CLI SDK JWT RPC DNS TLS CPU RAM GiB MB KB GB Bash Shell Python Rust JavaScript TypeScript JSX TSX CSS SQL TSV TXT MD IMG MOV BIN WASM YAML Bot Teams Microsoft Composio Kimi Bedrock Azure Vertex Gateway Webhook Markdown Git git Enter Esc Shift Tab Meta Control Cloud Pro Honeycomb Antigravity Dot Coach Reflection Kubernetes Finder CloudFormation BotFather Funnel Serve Responses WHAM Labs Review Connect ID IDs Studio Smoke Lab CEO HMAC UTC USD ms s m h d w x v PR PRs Sheets Drive Gmail Notion Linear Jira Stripe Twilio HubSpot Salesforce Figma Datadog Sentry Supabase Postgres Redis Mongo SQLite Prisma Vite React Zod Lexical Radix Tailwind Vitest Playwright Storybook Turbo Node.js Deno Bun Go Java Ruby PHP Swift Kotlin C C++ C# Perl Lua R Scala Elixir Erlang Haskell OCaml Zig Nix Homebrew brew Ubuntu Debian Fedora Arch Alpine Mac iOS Android Safari Firefox Edge Opera Brave Vivaldi Arc Electron VS Code VSCode Zed JetBrains IntelliJ WebStorm PyCharm Xcode""".split())
for f in sorted(glob.glob('out/batch-*.json')):
    o=json.load(open(f,encoding='utf8'))
    for k,v in o['translations'].items():
        if k in ar and ar[k]!=v: pass  # existing wins
        if k not in ar:
            ar[k]=v; added+=1
        for w in re.findall(r"[A-Za-z][A-Za-z0-9+.'’-]*",re.sub(r'\{\{[^}]*\}\}','',v)):
            if w not in PROPER and not re.match(r'^[A-Z0-9_]+$',w): latin[w]+=1; latin_examples.setdefault(w,(k,v))
    for x in o.get('keep',[]): keep.append({**x,'batch':f})
    for x in o.get('unsure',[]): unsure.append({**x,'batch':f})
out=json.dumps(dict(sorted(ar.items(),key=lambda kv:(kv[0].lower(),kv[0]))),ensure_ascii=False,indent=2)
open(AR,'w',encoding='utf8').write(out+"\n")
json.dump({'keep':keep,'unsure':unsure},open('review-lists.json','w'),ensure_ascii=False,indent=1)
print(f"added {added}; ar.json now {len(ar)} keys; keep={len(keep)} unsure={len(unsure)}")
print("Latin residue words (top 80):")
for w,n in latin.most_common(80): print(f"  {n:3d} {w}  e.g. {latin_examples[w][1][:70]!r}")
