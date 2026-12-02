# Audit Report: Stale best_for Prefixes & Compatibility Conflicts (Read-Only)

Generated from data/pilot/remediated-*.json and data/remediation/batch-1..22.json without modifying remaining catalogue records.

## Summary Counts

| Metric | Count |
| --- | --- |
| Total remediated records scanned | 1148 |
| Records containing Works with: in best_for | 1066 |
| Records containing Key topics: in best_for | 1066 |
| Records containing Primary goal: in best_for | 0 |
| Empty compatibility (expected: Directory / Web Application) | 56 |
| Empty compatibility (needs manual review) | 301 |
| Non-empty compatibility with missing/unknown evidence | 0 |
| Actual contradictory compatibility claims (Works with: vs agent_compatibility) | 792 |

## Records With Contradictory Compatibility Claims (792)

| ID | Source File | Works with: Agents | agent_compatibility Agents | Extra Unverified in best_for |
| --- | --- | --- | --- | --- |
| `morluto-rea` | `data/pilot/remediated-sample-20.json` | claude-code | none | claude-code |
| `voltagent-awesome-design-md` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `leonxlnx-taste-skill` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `addyosmani-agent-skills` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, antigravity | claude-code | codex, cursor, antigravity |
| `paperclipai-paperclip` | `data/pilot/remediated-sample-20.json` | claude-code, codex | none | claude-code, codex |
| `nexu-io-open-design` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor | claude-code, codex, opencode | cursor |
| `tt-a1i-archify` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, opencode | none | claude-code, codex, cursor, opencode |
| `career-ops-hq-career-ops` | `data/pilot/remediated-sample-20.json` | claude-code, codex, gemini-cli, opencode | none | claude-code, codex, gemini-cli, opencode |
| `composiohq-awesome-claude-skills` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, gemini-cli, antigravity | none | claude-code, codex, cursor, gemini-cli, antigravity |
| `cloudflare-security-audit-skill` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `mvanhorn-last30days-skill` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `blader-humanizer` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `coreyhaines31-marketingskills` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor | claude-code, codex, cursor, windsurf | none |
| `emilkowalski-skills` | `data/pilot/remediated-sample-20.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `hesreallyhim-awesome-claude-code` | `data/pilot/remediated-pilot-50.json` | claude-code | none | claude-code |
| `voltagent-awesome-openclaw-skills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `cherryhq-cherry-studio` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `github-awesome-copilot` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli, github-copilot | none | claude-code, codex, cursor, gemini-cli, github-copilot |
| `virgiliojr94-book-to-skill` | `data/pilot/remediated-pilot-50.json` | claude-code | claude-code, codex, github-copilot, opencode | none |
| `langfuse-langfuse` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `freestylefly-awesome-gpt-image-2` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `topoteretes-cognee` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `othmanadi-planning-with-files` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, opencode, roo-code | none | claude-code, codex, cursor, opencode, roo-code |
| `agentskills-agentskills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `titanwings-distilly` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | claude-code | codex |
| `pascalorg-editor` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `google-skills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `citrolabs-ego-lite` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | none | claude-code, codex |
| `google-elephant-goldfish-model` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, gemini-cli, antigravity | claude-code, codex, antigravity | gemini-cli |
| `kkkkhazix-khazix-skills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `jnmetacode-agency-agents-zh` | `data/pilot/remediated-pilot-50.json` | claude-code, cursor, github-copilot | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `eclipse-theia-theia` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kubesphere-kubesphere` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nexu-io-openmotion` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | none | claude-code, codex |
| `krillinai-opencreator` | `data/pilot/remediated-pilot-50.json` | codex | none | codex |
| `minimax-ai-skills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kangarooking-cangjie-skill` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli, roo-code | claude-code | codex, cursor, gemini-cli, roo-code |
| `tw93-kami` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | none | claude-code, codex |
| `memtensor-memos` | `data/pilot/remediated-pilot-50.json` | claude-code | none | claude-code |
| `cloudflare-cloudflare-os` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `gamedev-skills-awesome-gamedev-agent-skills` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli, kiro | none | claude-code, codex, cursor, gemini-cli, kiro |
| `aden-hive-hive` | `data/pilot/remediated-pilot-50.json` | claude-code | none | claude-code |
| `agents365-ai-drawio-skill` | `data/pilot/remediated-pilot-50.json` | claude-code | claude-code, codex, cursor, github-copilot | none |
| `tencent-browserskill` | `data/pilot/remediated-pilot-50.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `miqdadbadjuber-anti-slop` | `data/pilot/remediated-pilot-50.json` | claude-code | none | claude-code |
| `erkamyaman-rust-anything` | `data/pilot/remediated-pilot-50.json` | claude-code, codex | none | claude-code, codex |
| `mutonby-openshorts` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `anbeime-skill` | `data/remediation/batch-1.json` | claude-code, codex, gemini-cli, opencode | claude-code | codex, gemini-cli, opencode |
| `gentleman-programming-gentle-ai` | `data/remediation/batch-1.json` | claude-code, codex, cursor, opencode | none | claude-code, codex, cursor, opencode |
| `openclaw-clawhub` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `larashero3-dotcom-lieflat-less-ai-tone` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `jnmetacode-superpowers-zh` | `data/remediation/batch-1.json` | claude-code, cursor, gemini-cli, kiro, windsurf, github-copilot | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline, opencode, kiro, antigravity, aider | none |
| `jetbrains-thinkrail` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `trailofbits-skills` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `yaoapp-yao` | `data/remediation/batch-1.json` | claude-code | none | claude-code |
| `scrapecreators-social-media-research-skills` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf | none |
| `kaankiziltug-logo-design-skill` | `data/remediation/batch-1.json` | claude-code, codex, gemini-cli | claude-code, codex, cursor, github-copilot | gemini-cli |
| `tw93-waza` | `data/remediation/batch-1.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `superdesigndev-superdesign` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `refly-ai-refly` | `data/remediation/batch-1.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `devin-axis-ipollowork` | `data/remediation/batch-1.json` | claude-code, codex, opencode | none | claude-code, codex, opencode |
| `internet-court-internet-court-skill` | `data/remediation/batch-1.json` | claude-code, codex, opencode | claude-code | codex, opencode |
| `heilcheng-awesome-agent-skills` | `data/remediation/batch-1.json` | claude-code, codex | none | claude-code, codex |
| `thinkinaixyz-deepchat` | `data/remediation/batch-1.json` | claude-code, gemini-cli | none | claude-code, gemini-cli |
| `ikaijua-awesome-aitools` | `data/remediation/batch-1.json` | claude-code, gemini-cli | none | claude-code, gemini-cli |
| `dotnet-skills` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | codex, github-copilot | claude-code, cursor, gemini-cli |
| `aiscientists-dev-academic-humanizer` | `data/remediation/batch-1.json` | claude-code, codex | claude-code, codex, opencode | none |
| `awslabs-aidlc-workflows` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot, opencode, kiro | gemini-cli |
| `opensensenova-sensenova-skills` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `antfu-skills` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `0xnyk-awesome-hermes-agent` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `aipoch-open-science` | `data/remediation/batch-1.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `eugeniughelbur-obsidian-second-brain` | `data/remediation/batch-1.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, opencode, antigravity | none |
| `metalbear-co-mirrord` | `data/remediation/batch-1.json` | claude-code | claude-code, codex, cursor, github-copilot, windsurf | none |
| `brycewang-stanford-auto-empirical-research-skills` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `liustack-modlens` | `data/remediation/batch-2.json` | claude-code, codex | none | claude-code, codex |
| `zenstory-ai-drama-skills` | `data/remediation/batch-2.json` | claude-code, codex | claude-code, codex, antigravity | none |
| `inkeep-open-knowledge` | `data/remediation/batch-2.json` | claude-code, codex | claude-code, codex, cursor, opencode | none |
| `charlie947-social-media-skills` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `xixu-me-apds` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `aicodeking-leanrea` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `cloudai-x-threejs-skills` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `antvis-mcp-server-chart` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `plannotator-effective-html` | `data/remediation/batch-2.json` | claude-code, codex | none | claude-code, codex |
| `jangviktor-web-nihaixia` | `data/remediation/batch-2.json` | claude-code, codex | claude-code | codex |
| `muxuuu-serenity-skill` | `data/remediation/batch-2.json` | claude-code, codex | claude-code | codex |
| `scenario-labs-skills` | `data/remediation/batch-2.json` | claude-code, codex | claude-code, codex, cursor, github-copilot | none |
| `oil-oil-oil-ui` | `data/remediation/batch-2.json` | claude-code, codex, cursor | claude-code, codex, cursor, github-copilot, windsurf, cline, opencode, antigravity, roo-code | none |
| `samber-cc-skills-golang` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli, opencode, antigravity | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `evalstate-fast-agent` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `avdlee-swiftui-agent-skill` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `alephaitech-workbuddyguide` | `data/remediation/batch-2.json` | codex | none | codex |
| `foryourhealth111-pixel-vibe-skills` | `data/remediation/batch-2.json` | claude-code, codex | claude-code | codex |
| `geekjourneyx-md2wechat-skill` | `data/remediation/batch-2.json` | claude-code | claude-code, codex | none |
| `ar9av-obsidian-wiki` | `data/remediation/batch-2.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, windsurf | none |
| `bergside-awesome-design-skills` | `data/remediation/batch-2.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `ljagiello-ctf-skills` | `data/remediation/batch-2.json` | claude-code, codex, gemini-cli, opencode | claude-code | codex, gemini-cli, opencode |
| `gotalab-cc-sdd` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli, kiro, opencode, windsurf, github-copilot, antigravity | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, kiro, antigravity | windsurf |
| `lottiefiles-motion-design-skill` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot | gemini-cli |
| `nano-muse-nanomuse` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `himself65-finance-skills` | `data/remediation/batch-2.json` | claude-code | claude-code, codex, cursor | none |
| `reacher-z-awesome-rea` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nanaism-yomiyasu` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli, antigravity | claude-code, codex, cursor | gemini-cli, antigravity |
| `taishi-i-awesome-chatgpt-repositories` | `data/remediation/batch-2.json` | claude-code, codex | none | claude-code, codex |
| `lackeyjb-playwright-skill` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `narratorai-studio-narrator-ai-cli-skill` | `data/remediation/batch-2.json` | claude-code, codex, cursor, windsurf | claude-code, cursor, windsurf | codex |
| `signerlabs-shipswift` | `data/remediation/batch-2.json` | claude-code, codex, cursor | claude-code, cursor, gemini-cli, github-copilot, windsurf | codex |
| `forward-future-loopy` | `data/remediation/batch-2.json` | codex | none | codex |
| `software-mansion-argent` | `data/remediation/batch-2.json` | claude-code, codex | claude-code, codex, cursor | none |
| `bergside-design-md-chrome` | `data/remediation/batch-2.json` | claude-code, codex, gemini-cli | claude-code, codex | gemini-cli |
| `aaron-he-zhu-aaron-marketing-skills` | `data/remediation/batch-2.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `alphagbm-skills` | `data/remediation/batch-3.json` | claude-code, cursor | claude-code, codex, cursor | none |
| `rkiding-awesome-finance-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `addyosmani-web-quality-skills` | `data/remediation/batch-3.json` | claude-code | none | claude-code |
| `pinvou-pinvou-agent` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `chengyi-ai-native-subtitle-quote-image` | `data/remediation/batch-3.json` | codex | claude-code, codex | none |
| `oil-oil-oil-motion` | `data/remediation/batch-3.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `liangdabiao-seedance2-storyboard-generator` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `el4cteo-blender-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli, github-copilot | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `caru-ini-stack-diagram` | `data/remediation/batch-3.json` | claude-code, codex | claude-code, codex, cursor | none |
| `underleveledbuilder-awesome-short-drama-skills` | `data/remediation/batch-3.json` | claude-code, codex | none | claude-code, codex |
| `heshengtao-super-agent-party` | `data/remediation/batch-3.json` | claude-code | none | claude-code |
| `zhuyansen-awesome-claude-video-skills` | `data/remediation/batch-3.json` | claude-code, codex | none | claude-code, codex |
| `digitalsamba-claude-code-video-toolkit` | `data/remediation/batch-3.json` | claude-code | claude-code, codex, opencode | none |
| `cisco-ai-defense-skill-scanner` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `maxrave-dev-kotlin-footguns` | `data/remediation/batch-3.json` | claude-code | none | claude-code |
| `yaojingang-yao-meta-skill` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `softaworks-agent-toolkit` | `data/remediation/batch-3.json` | claude-code | claude-code, codex, cursor | none |
| `amelnagdy-delegate-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, opencode, antigravity | codex, cursor, opencode, aider | claude-code, antigravity |
| `romainsimon-paperasse` | `data/remediation/batch-3.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline, aider | none |
| `apify-agent-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, windsurf | none |
| `amontlabs-lcu` | `data/remediation/batch-3.json` | claude-code, codex | claude-code, codex, antigravity | none |
| `antonbabenko-terraform-skill` | `data/remediation/batch-3.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, kiro | none |
| `wuyoscar-internal-safety-collapse` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `tourmind-com-tourmind-booking-skills` | `data/remediation/batch-3.json` | codex | none | codex |
| `francyjglisboa-agent-skills-platform` | `data/remediation/batch-3.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline | none |
| `morluto-awesome-reverse-engineering` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `sahir619-fable-method` | `data/remediation/batch-3.json` | claude-code | none | claude-code |
| `atomicstrata-llm-wiki-compiler` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `dunhkpcc-claude-guardian` | `data/remediation/batch-3.json` | claude-code, codex | none | claude-code, codex |
| `jesseovo-last30days-skill-cn` | `data/remediation/batch-3.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli | none |
| `zhuyansen-new-term-radar` | `data/remediation/batch-3.json` | claude-code | cursor | claude-code |
| `iart-ai-motion-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `figma-mcp-server-guide` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `leoyeai-agent-master-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `fanzr-arch-numerologist-skills` | `data/remediation/batch-3.json` | claude-code, codex | none | claude-code, codex |
| `illyism-seo-skills` | `data/remediation/batch-3.json` | claude-code, codex, cursor, roo-code | claude-code, codex, cursor, windsurf, cline, opencode, roo-code | none |
| `maxritter-qualitylayer` | `data/remediation/batch-3.json` | claude-code, codex, opencode | none | claude-code, codex, opencode |
| `ai4s-research-open-science` | `data/remediation/batch-3.json` | claude-code | opencode | claude-code |
| `aipoch-medical-research-skills` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `coji-natural-japanese` | `data/remediation/batch-4.json` | claude-code | claude-code, codex, cursor | none |
| `resciencelab-opc-skills` | `data/remediation/batch-4.json` | claude-code | claude-code, codex, cursor | none |
| `a5c-ai-babysitter` | `data/remediation/batch-4.json` | claude-code, codex | none | claude-code, codex |
| `qufei1993-skills-hub` | `data/remediation/batch-4.json` | claude-code, codex, cursor | claude-code, codex, cursor, opencode | none |
| `liangdabiao-ecom-details-image` | `data/remediation/batch-4.json` | codex | claude-code, codex | none |
| `jimliu-baocut` | `data/remediation/batch-4.json` | claude-code, codex | claude-code, codex, cursor | none |
| `mex-memory-mex` | `data/remediation/batch-4.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `agentdock-agentdock` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `pluviobyte-rnskill` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `yuezhiai-jonex` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ericjujianzou-rederive` | `data/remediation/batch-4.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, opencode | none |
| `pedrohcgs-claude-code-my-workflow` | `data/remediation/batch-4.json` | claude-code, codex, antigravity | claude-code | codex, antigravity |
| `avdlee-swift-concurrency-agent-skill` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `agents365-ai-video-podcast-maker` | `data/remediation/batch-4.json` | claude-code | claude-code, codex, opencode | none |
| `bubbuild-bub` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `feiskyer-claude-code-settings` | `data/remediation/batch-4.json` | claude-code, codex | claude-code, codex, github-copilot | none |
| `0xsline-short-drama` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `antvis-ava` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `codeaholicguy-ai-devkit` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli, opencode | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, kiro | none |
| `docker-mcp-gateway` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `mikehasa-golive-skill` | `data/remediation/batch-4.json` | claude-code, codex | none | claude-code, codex |
| `silverstein-minutes` | `data/remediation/batch-4.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, opencode | none |
| `mohitagw15856-pm-claude-skills` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | codex, cursor | claude-code, gemini-cli |
| `ajnart-self-host` | `data/remediation/batch-4.json` | claude-code | none | claude-code |
| `heychengc-vibe-knowledge-film` | `data/remediation/batch-4.json` | claude-code, codex | claude-code | codex |
| `imxv-pretty-mermaid-skills` | `data/remediation/batch-4.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, antigravity | none |
| `hyhmrright-brooks-lint` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli, opencode, github-copilot, roo-code | codex | claude-code, cursor, gemini-cli, opencode, github-copilot, roo-code |
| `michaelshimeles-rstack` | `data/remediation/batch-4.json` | claude-code, codex, cursor, roo-code | claude-code, codex, cursor | roo-code |
| `alexgaoth-awesome-reverse-engineered` | `data/remediation/batch-4.json` | claude-code | none | claude-code |
| `hanzohanzhe-grandet` | `data/remediation/batch-4.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, windsurf, cline, opencode, roo-code | none |
| `nexscope-ai-ecommerce-skills` | `data/remediation/batch-4.json` | claude-code | claude-code, codex, cursor, windsurf | none |
| `huytieu-cog-second-brain` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli, kiro | claude-code, codex, cursor, gemini-cli, kiro, antigravity | none |
| `feichanggege-ecommerce-visual-copywriting-skill` | `data/remediation/batch-4.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `juneyaooo-gpt-image2-ppt-skills` | `data/remediation/batch-4.json` | claude-code | claude-code, codex | none |
| `agentplugins-agent-plugins-spec` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `first-fluke-oh-my-agent` | `data/remediation/batch-4.json` | claude-code, codex, cursor, opencode, antigravity | claude-code, codex, cursor | opencode, antigravity |
| `lilmgenius-paperthin` | `data/remediation/batch-4.json` | claude-code, codex, cursor, roo-code | claude-code, codex, cursor, opencode | roo-code |
| `zjunlp-skillnet` | `data/remediation/batch-4.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `brycewang-stanford-awesome-journal-skills` | `data/remediation/batch-4.json` | claude-code, codex | none | claude-code, codex |
| `nucliweb-webperf-snippets` | `data/remediation/batch-5.json` | claude-code | none | claude-code |
| `ganyuanran-aegis` | `data/remediation/batch-5.json` | claude-code, codex, opencode | none | claude-code, codex, opencode |
| `917dhj-deeppapernote` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `aicodeking-pandacode` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot, cline, opencode, antigravity | gemini-cli |
| `juliobsz-skills` | `data/remediation/batch-5.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `bevibing-tutor-skills` | `data/remediation/batch-5.json` | claude-code | claude-code, cursor, windsurf | none |
| `cloudai-x-claude-workflow-v2` | `data/remediation/batch-5.json` | claude-code, codex, cursor | claude-code, codex, cursor, windsurf, cline | none |
| `noobnooc-agent` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `specstoryai-getspecstory` | `data/remediation/batch-5.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `adithya-s-k-manim-skill` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `hesreallyhim-a-list-of-claude-code-agents` | `data/remediation/batch-5.json` | claude-code | none | claude-code |
| `heychengc-wallstreet-explainer` | `data/remediation/batch-5.json` | claude-code, codex | claude-code | codex |
| `chubbyguan-chubbyskills` | `data/remediation/batch-5.json` | claude-code | none | claude-code |
| `yaojingang-yao-open-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `pashov-skills` | `data/remediation/batch-5.json` | claude-code | claude-code, codex, cursor, github-copilot | none |
| `amelnagdy-guard-skills` | `data/remediation/batch-5.json` | claude-code, codex | claude-code, codex, cursor, opencode | none |
| `dpearson2699-swift-ios-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `ai-builder-club-skills` | `data/remediation/batch-5.json` | claude-code | claude-code, codex, aider | none |
| `uvwt-agentdock` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `aipexstudio-aipex` | `data/remediation/batch-5.json` | claude-code, gemini-cli | none | claude-code, gemini-cli |
| `jaypokale-chisle` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `mememeow-studio-mememeow` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | opencode | claude-code, codex, cursor, gemini-cli |
| `spielewoy-autoprompt-skill` | `data/remediation/batch-5.json` | claude-code, codex, opencode | codex | claude-code, opencode |
| `mmalmi-nostr-vpn` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `zeropointrepo-youtube-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, cline, antigravity | gemini-cli |
| `bagelhole-devops-security-agent-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `creminiai-skillpack` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `abdiraimov-otabek-dashboard-design-skill` | `data/remediation/batch-5.json` | claude-code | claude-code, codex, cursor | none |
| `ctxrs-ctx` | `data/remediation/batch-5.json` | claude-code, codex, cursor | codex | claude-code, cursor |
| `journione-ai-journione-planning-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `tencentcloudbase-cloudbase-ai-toolkit` | `data/remediation/batch-5.json` | claude-code, cursor | claude-code, codex, cursor | none |
| `agenmod-immortal-skill` | `data/remediation/batch-5.json` | cursor | claude-code | cursor |
| `moizibnyousaf-ai-agent-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `rorkai-app-store-connect-cli-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `dodaios-ste80-humanizer` | `data/remediation/batch-5.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `agentworkforce-relay` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `momozi1996-awesome-ai-persona-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kostja94-marketing-skills` | `data/remediation/batch-5.json` | claude-code, cursor | none | claude-code, cursor |
| `yunyoujun-valaxy` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `dabingfy-dot-solo-to-team-skills` | `data/remediation/batch-5.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `light0305-light-science` | `data/remediation/batch-5.json` | claude-code, codex, opencode | none | claude-code, codex, opencode |
| `everyinc-proof-sdk` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli, roo-code | none | claude-code, codex, cursor, gemini-cli, roo-code |
| `chatcut-inc-agent-plugin` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, antigravity | none |
| `dpro-at-tel-agent` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `shang-zhu-violin` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `opensensenova-sensenova-roborsi` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `technomadcode-ai-product-development-toolkit` | `data/remediation/batch-6.json` | claude-code | claude-code, codex | none |
| `doccker-cc-use-exp` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli, antigravity | claude-code, codex, cursor, gemini-cli, github-copilot, antigravity | none |
| `leoyeai-openclaw-marketing-skills` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `w8123-enterpriseagentframework` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `moh4696-cinematic-skill` | `data/remediation/batch-6.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, opencode | none |
| `gulucaptain-best-paper-writing-skill` | `data/remediation/batch-6.json` | claude-code, codex | codex | claude-code |
| `llmquant-awesome-trading-agents` | `data/remediation/batch-6.json` | claude-code | none | claude-code |
| `taishi-i-awesome-japanese-nlp-resources` | `data/remediation/batch-6.json` | claude-code, codex | none | claude-code, codex |
| `aryanutkarsh-seecode` | `data/remediation/batch-6.json` | claude-code, codex | claude-code | codex |
| `dtsola-xiaoyaosearch` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor | codex, gemini-cli |
| `ythx-101-x-tweet-fetcher` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `martindelophy-ai-video-editor` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `limingrui679-design-high-stakes-analytics-decision-lab` | `data/remediation/batch-6.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `joeseesun-qiaomu-opencli-skills` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `ling-stack-org-ling-stack` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `yzlin286-wq-deepscient` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `lawve-ai-awesome-legal-skills` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `dagoste-squadra` | `data/remediation/batch-7.json` | claude-code, codex, cursor, roo-code | claude-code, codex, cursor | roo-code |
| `innei-artideck` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `artokun-comfyui-mcp` | `data/remediation/batch-7.json` | claude-code, gemini-cli | none | claude-code, gemini-cli |
| `russellenvy-three-man-team` | `data/remediation/batch-7.json` | claude-code, cursor | claude-code | cursor |
| `forgecad-forgecad-public-kit` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `anionex-dsh-vision-toolkit` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `retentioneering-retentioneering-tools` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `shy2593666979-agentchat` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `mindscale-noah-mindmemos` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `agiwhitelist-auteur` | `data/remediation/batch-7.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline, opencode, kiro | none |
| `lc044-trailsnap` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `felipebasurto-unslop-ui` | `data/remediation/batch-7.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `alirezarezvani-claude-code-skill-factory` | `data/remediation/batch-7.json` | claude-code | claude-code, codex | none |
| `mankidev-antialgorithm` | `data/remediation/batch-7.json` | claude-code, codex | claude-code, codex, cursor, opencode | none |
| `karanb192-itr-wala` | `data/remediation/batch-7.json` | claude-code, codex, gemini-cli | claude-code, codex | gemini-cli |
| `oxylabs-agent-skills` | `data/remediation/batch-7.json` | claude-code | none | claude-code |
| `boringmarketer-boring-marketing-skills` | `data/remediation/batch-7.json` | claude-code, codex | claude-code, codex, cursor | none |
| `figma-community-resources` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `railly-agentfiles` | `data/remediation/batch-7.json` | claude-code, codex, cursor, windsurf | claude-code, codex, cursor, github-copilot, windsurf, cline, opencode, roo-code | none |
| `23blocks-os-ai-maestro` | `data/remediation/batch-7.json` | claude-code, codex | claude-code, codex, github-copilot | none |
| `asdfgh1445-ctf-super-hub` | `data/remediation/batch-7.json` | codex | none | codex |
| `product-on-purpose-pm-skills` | `data/remediation/batch-7.json` | claude-code, codex | none | claude-code, codex |
| `agnosticui-agnosticui` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | cursor, github-copilot, windsurf, kiro, antigravity, aider | claude-code, codex, gemini-cli |
| `darkrishabh-agent-skills-eval` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `microsoftdocs-agent-skills` | `data/remediation/batch-7.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `phuryn-product-engineering` | `data/remediation/batch-7.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `ar9av-paperorchestra` | `data/remediation/batch-7.json` | claude-code, cursor, cline, antigravity, aider | claude-code, cursor, cline, opencode, antigravity, aider | none |
| `fengzhenfei-carrel` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `optim-agent-optim-agent` | `data/remediation/batch-7.json` | claude-code, codex | claude-code, codex, opencode | none |
| `pskoett-self-improving-agent` | `data/remediation/batch-7.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, github-copilot | cursor, gemini-cli |
| `lifelonglazylearner-qu-ai-wei` | `data/remediation/batch-7.json` | claude-code, codex, cursor, opencode | claude-code | codex, cursor, opencode |
| `countbot-ai-countbot` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `agentenatalie-get-job-skill` | `data/remediation/batch-8.json` | claude-code | claude-code, codex | none |
| `kangarooking-kangarooking-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli, roo-code | claude-code, codex | cursor, gemini-cli, roo-code |
| `smixs-visual-skills` | `data/remediation/batch-8.json` | claude-code, cursor, cline, opencode, windsurf | none | claude-code, cursor, cline, opencode, windsurf |
| `starwind-ui-starwind-ui` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `amazingang-old-coder` | `data/remediation/batch-8.json` | claude-code, codex, cursor | claude-code, codex, cursor, aider | none |
| `mliu98-awesome-human-distillation` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `leonardomso-rust-skills` | `data/remediation/batch-8.json` | claude-code, codex, opencode | claude-code, codex, cursor, github-copilot, windsurf, cline, aider | opencode |
| `open-gitagent-gitagent` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `majiayu000-claude-skill-registry` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `yanhua1010-self-media-content-workflow` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `staruhub-claudeskills` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `partme-ai-full-stack-skills` | `data/remediation/batch-8.json` | claude-code, cursor | claude-code | cursor |
| `lout33-symbiotic-ai` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `sloemo01-diorama` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `hanlulong-awesome-ai-for-economists` | `data/remediation/batch-8.json` | claude-code | none | claude-code |
| `dmmulroy-cloudflare-skill` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | opencode | claude-code, codex, cursor, gemini-cli |
| `pluviobyte-video-production-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `minhnv0807-ai-business-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli, opencode | none | claude-code, codex, cursor, gemini-cli, opencode |
| `varnan-tech-opendirectory` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | codex, opencode | claude-code, cursor, gemini-cli |
| `ai45lab-agentdog` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `huaxialucaicaizi-ai-startup-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor | codex | claude-code, cursor |
| `seanj1ang-design-judge-skills` | `data/remediation/batch-8.json` | claude-code, codex, opencode | claude-code, codex | opencode |
| `win4r-museai-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `zgcagi-zgcm-1` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nishant-tiwari24-skills-for-hackathon` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `hruiccc-ruic-card-skill` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `skillmatic-ai-awesome-agent-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli, antigravity | none | claude-code, codex, cursor, gemini-cli, antigravity |
| `suyuan2022-suyuan-skill` | `data/remediation/batch-8.json` | claude-code | claude-code, codex, antigravity | none |
| `zeropointrepo-awesome-hermes-skills` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nagi-studio-skills` | `data/remediation/batch-8.json` | claude-code, codex | claude-code, codex, cursor, antigravity | none |
| `bybit-exchange-svg-diagram` | `data/remediation/batch-8.json` | claude-code, codex, opencode | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, opencode, kiro, antigravity | none |
| `thinkinaixyz-go-mcp` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `aannoo-hcom` | `data/remediation/batch-8.json` | claude-code, codex, cursor, opencode, antigravity | codex, cursor, github-copilot, opencode | claude-code, antigravity |
| `ericrisco-rsc-harness` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli, cline, windsurf | none | claude-code, codex, cursor, gemini-cli, cline, windsurf |
| `jackyst0-awesome-agent-skills` | `data/remediation/batch-8.json` | claude-code, cursor, github-copilot | none | claude-code, cursor, github-copilot |
| `blader-napkin` | `data/remediation/batch-8.json` | claude-code | claude-code, codex | none |
| `liuhaisi2026212-maker-taishang-laojun` | `data/remediation/batch-8.json` | claude-code, codex | claude-code, codex, cursor | none |
| `uclanlp-openvlharness` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `everyinfra-seo-skills` | `data/remediation/batch-8.json` | claude-code, codex | claude-code, codex, cursor | none |
| `hacker-valley-media-interceptor` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, opencode | none |
| `jaycheng1103-chatgpt-video-editing-skills` | `data/remediation/batch-8.json` | codex | claude-code, codex | none |
| `alphagbm-investment-masters` | `data/remediation/batch-8.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `railly-tinte` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `kingcharleslzy-ai-dsh-spicy` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ecnu-icalk-autoskill` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `abdelstark-awesome-typesafe-jev` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `eclipse-theia-theia-ide` | `data/remediation/batch-9.json` | claude-code, github-copilot | none | claude-code, github-copilot |
| `ilyautov-humanizer-ru` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot, cline | gemini-cli |
| `oxbshw-watch-skill` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `internscience-agents-a1` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `wheelry-deep-skill-finder` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `24kchengye-human-skill-tree` | `data/remediation/batch-9.json` | claude-code, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `sleekdotdesign-agent-skills` | `data/remediation/batch-9.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `code-and-sorts-awesome-copilot-agents` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli, github-copilot | none | claude-code, codex, cursor, gemini-cli, github-copilot |
| `l0ng-ai-papr` | `data/remediation/batch-9.json` | claude-code | claude-code, codex, opencode | none |
| `gitroomhq-postiz-agent` | `data/remediation/batch-9.json` | claude-code, gemini-cli, roo-code | claude-code, codex, cursor, gemini-cli | roo-code |
| `ayi-ai-nie-grassroots-logic` | `data/remediation/batch-9.json` | cursor, roo-code | claude-code, codex, cursor | roo-code |
| `gokayfem-shader-skills` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `heygen-com-skills` | `data/remediation/batch-9.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, cline, opencode | none |
| `actionow-ai-vvv` | `data/remediation/batch-9.json` | claude-code, codex | claude-code | codex |
| `todoist-todoist-mcp` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor | codex, gemini-cli |
| `rizqinrr-viserys-agent` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, windsurf, opencode, antigravity | none |
| `jimmysadek-video-fetcher-to-markdown` | `data/remediation/batch-9.json` | claude-code, codex | claude-code | codex |
| `butterbase-ai-butterbase-skills` | `data/remediation/batch-9.json` | claude-code | claude-code, codex, cursor, gemini-cli | none |
| `udaysharmadev-gravitas` | `data/remediation/batch-9.json` | claude-code, gemini-cli, antigravity | none | claude-code, gemini-cli, antigravity |
| `moh4696-open-3d-skills` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, opencode | none |
| `zhouwei713-luobo-ppt` | `data/remediation/batch-9.json` | codex | github-copilot | codex |
| `evolsb-claude-legal-skill` | `data/remediation/batch-9.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `kyy-logs-code-review-gate-skill` | `data/remediation/batch-9.json` | claude-code, codex | claude-code | codex |
| `shaom-infocard-skills` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `mhfed-vn-law-check` | `data/remediation/batch-9.json` | claude-code, cursor, cline, windsurf, github-copilot | claude-code, codex, cursor, github-copilot, windsurf, cline | none |
| `nuwa-skills-awesome-nuwa` | `data/remediation/batch-9.json` | claude-code | none | claude-code |
| `staryone-motlab` | `data/remediation/batch-9.json` | claude-code | none | claude-code |
| `openaccountants-openaccountants` | `data/remediation/batch-9.json` | claude-code, cursor | none | claude-code, cursor |
| `agentsope-skillalchemy` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `thelunarcompany-lunar` | `data/remediation/batch-9.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `vikashloomba-copilot-mcp` | `data/remediation/batch-9.json` | claude-code, codex, github-copilot | codex, github-copilot | claude-code |
| `diego3g-craft` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, opencode | none |
| `lzwme-finance-quant-skills` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `agihunt-blurt` | `data/remediation/batch-10.json` | claude-code, codex | claude-code, codex, cursor | none |
| `trina-app-trina-ax` | `data/remediation/batch-10.json` | claude-code, codex | claude-code | codex |
| `juyterman1000-entroly` | `data/remediation/batch-10.json` | claude-code, codex | claude-code, codex, cursor, github-copilot, aider | none |
| `lllllllama-rigorpilot-skills` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `zhixiangluo-10xproductivity` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot | gemini-cli |
| `rollingsirius-equity-research-skill` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `fatihaydost-brand-identity-skill` | `data/remediation/batch-10.json` | claude-code, codex | claude-code | codex |
| `yan-labs-serenity-aleabitoreddit` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `geekjourneyx-hyperframes-motion-director` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `educlopez-ui-craft` | `data/remediation/batch-10.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `guangshu100-bidmaster-pro` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `talsiach-take-one` | `data/remediation/batch-10.json` | claude-code, roo-code | claude-code | roo-code |
| `kazupon-gunshi` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `yibie-skills-manager` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli, github-copilot | claude-code, codex, cursor, gemini-cli, opencode, roo-code | github-copilot |
| `redfox-data-redfox-community` | `data/remediation/batch-10.json` | claude-code | claude-code, cursor | none |
| `jabrena-plinth` | `data/remediation/batch-10.json` | claude-code, codex, cursor | claude-code, codex, cursor, github-copilot | none |
| `dy-2026-gamedesignos` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `sanjay3290-ai-skills` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, antigravity | none |
| `danjdewhurst-story-skills` | `data/remediation/batch-10.json` | claude-code, codex | none | claude-code, codex |
| `xjli360-sealeap-amazon-skills` | `data/remediation/batch-10.json` | codex | none | codex |
| `computerlovetech-agr` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, cursor | none |
| `pranshuchittora-simvyn` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `prekuter-dryforge` | `data/remediation/batch-10.json` | claude-code, codex | claude-code, codex, github-copilot, antigravity | none |
| `chengyi-ai-cy-carousel-skill` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `onewave-ai-claude-skills` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, cursor, gemini-cli | none |
| `bam-bam-2-solo-skills` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, opencode | none |
| `ghostsecurity-skills` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `tmchow-illo-skill` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `activeing123-mcptoon` | `data/remediation/batch-10.json` | claude-code, codex, cursor, windsurf | claude-code, codex, cursor | windsurf |
| `shinpr-mcp-local-rag` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, opencode | cursor, gemini-cli |
| `skydashnet-material-design-3-ui-skill` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, opencode, kiro, antigravity | cursor, gemini-cli |
| `erpipe-org-mcp-odoo` | `data/remediation/batch-10.json` | claude-code | none | claude-code |
| `social-media-skills-skills` | `data/remediation/batch-10.json` | claude-code, cursor, gemini-cli | claude-code | cursor, gemini-cli |
| `dmmulroy-skills` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `basecamp-hey-cli` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `earthtojake-step-parts` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `odevio-odevio-cli` | `data/remediation/batch-10.json` | claude-code | none | claude-code |
| `jfarcand-mirroir-mcp` | `data/remediation/batch-10.json` | claude-code | claude-code, codex, cursor | none |
| `kimtth-azure-openai-llm-notes` | `data/remediation/batch-10.json` | claude-code, codex, cursor, gemini-cli | github-copilot | claude-code, codex, cursor, gemini-cli |
| `swotatmk-infinite-creation` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `gotalab-skillport` | `data/remediation/batch-11.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `wesammustafa-opencode-primer` | `data/remediation/batch-11.json` | claude-code, opencode | opencode | claude-code |
| `glebis-claude-skills` | `data/remediation/batch-11.json` | claude-code, codex | claude-code | codex |
| `eyadkelleh-awesome-skills-security` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kukemc-bili-cli` | `data/remediation/batch-11.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli | none |
| `alexwtlf-agentic-product-demo` | `data/remediation/batch-11.json` | claude-code | claude-code, cursor | none |
| `cotal-ai-cotal` | `data/remediation/batch-11.json` | claude-code | claude-code, codex, opencode | none |
| `vueuse-skills` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `leokemp223-nextboard` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `minara-ai-minara-skills` | `data/remediation/batch-11.json` | codex | claude-code, codex | none |
| `bruc3van-agent-skills-guard` | `data/remediation/batch-11.json` | claude-code | claude-code, codex, opencode, antigravity | none |
| `cosmoblk-email-marketing-bible` | `data/remediation/batch-11.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli | none |
| `evalstate-mcp-hfspace` | `data/remediation/batch-11.json` | claude-code | none | claude-code |
| `dougtrajano-pydantic-ai-skills` | `data/remediation/batch-11.json` | claude-code | none | claude-code |
| `yoli-mi-good-learning` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `codepawl-creator-generalist` | `data/remediation/batch-11.json` | claude-code | claude-code, codex, cursor, gemini-cli, opencode | none |
| `neeeophytee-finding-unknowns-skills` | `data/remediation/batch-11.json` | claude-code, codex, cursor | claude-code, codex | cursor |
| `superagents-lab-xcode27-skills` | `data/remediation/batch-11.json` | claude-code | claude-code, codex | none |
| `trackersnailgrip-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `toppatronweave-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `yunshenwuchuxun-smart-drawio-next` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `lovisdotio-motion2code` | `data/remediation/batch-11.json` | claude-code | claude-code, codex, cursor, github-copilot | none |
| `trapbladesmith-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `tarantulacorrect-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `turquoiseconsultant-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `topconstableinlet67-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `trapkrostride-github-copilot-app` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli, github-copilot | github-copilot | claude-code, codex, cursor, gemini-cli |
| `utopai-research-pai-code` | `data/remediation/batch-11.json` | claude-code | none | claude-code |
| `kitlangton-skills` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nishant-tiwari24-cracked` | `data/remediation/batch-11.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `instruktlabs-kiln` | `data/remediation/batch-11.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `blackbelttechnology-pi-agent-dashboard` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `milady-ai-milady` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `tubelabhq-youtube-research-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf | none |
| `skydoves-android-testing-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `langfuse-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor | codex, gemini-cli |
| `sweetcornna-mathodology` | `data/remediation/batch-12.json` | claude-code, codex | claude-code, codex, cursor, github-copilot, opencode, antigravity | none |
| `xiaomoboy-pi-bluebook` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `jdubois-dr-jskill` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code, github-copilot | codex, cursor, gemini-cli |
| `faviovazquez-showtime` | `data/remediation/batch-12.json` | claude-code, codex, cursor | claude-code, codex, cursor, opencode | none |
| `kennyzir-7deer-skills` | `data/remediation/batch-12.json` | codex | none | codex |
| `metadist-synaplan-desktop` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `zhouwei713-seedance-prompt` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `codelytv-agent-harness` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `aidevgtm-gtm-cofounder` | `data/remediation/batch-12.json` | claude-code | claude-code, codex, cursor, windsurf | none |
| `originaleric-digcrawl` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `jdubois-boot-ui` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `pskoett-pskoett-ai-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | codex, github-copilot | claude-code, cursor, gemini-cli |
| `pbakaus-agent-reviews` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot | gemini-cli |
| `alvinunreal-lazyskills` | `data/remediation/batch-12.json` | claude-code, opencode | claude-code, codex, cursor, gemini-cli, opencode | none |
| `mirzaaghazadeh-iphone-duo-skills` | `data/remediation/batch-12.json` | claude-code | claude-code, cursor, github-copilot | none |
| `underleveledbuilder-awesome-social-media-skills` | `data/remediation/batch-12.json` | claude-code, codex | none | claude-code, codex |
| `vishalsachdev-canvas-mcp` | `data/remediation/batch-12.json` | claude-code, codex, cursor | claude-code, codex, cursor, windsurf | none |
| `supercmohq-supercmo-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `squirrelscan-squirrelscan` | `data/remediation/batch-12.json` | claude-code | claude-code, codex, cursor, opencode | none |
| `skilld-dev-skilld` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `corespeed-io-zypher-agent` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kaomei-hand-drawn-video-prompts` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `li-evan-bloomtutor` | `data/remediation/batch-12.json` | claude-code | none | claude-code |
| `yucezerey-turkish-anti-ai-skill` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `hexiaofeier-hehe-industry-research-skill-pack` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `aboudjem-humanizer-skill` | `data/remediation/batch-12.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `naodeng-awesome-qa-skills` | `data/remediation/batch-12.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `ai-sns-ai-sns` | `data/remediation/batch-12.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `arvindrk-extract-design-system` | `data/remediation/batch-12.json` | claude-code, codex, cursor | codex, cursor | claude-code |
| `swiftlysingh-excalidraw-cli` | `data/remediation/batch-12.json` | claude-code, codex, gemini-cli | claude-code, codex, cursor, gemini-cli | none |
| `uucz-moyu` | `data/remediation/batch-13.json` | claude-code, codex, cursor | claude-code, codex, cursor, github-copilot, windsurf, cline, opencode, kiro, antigravity | none |
| `jsonbored-awesome-claude` | `data/remediation/batch-13.json` | claude-code | none | claude-code |
| `talkstream-ru-text` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline, antigravity | none |
| `kwalus-canopy` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ohad6k-emulo` | `data/remediation/batch-13.json` | claude-code, codex, cursor, opencode | claude-code, codex, cursor, github-copilot, opencode, antigravity | none |
| `gosuda-portal-tunnel` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `meet-miyani-compose-skill` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli, opencode, github-copilot, roo-code | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | roo-code |
| `daleseo-korean-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf | none |
| `sepehr071-iran-mcp` | `data/remediation/batch-13.json` | claude-code, cursor | claude-code, codex, cursor, github-copilot, antigravity | none |
| `basecamp-basecamp-cli` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, github-copilot | cursor, gemini-cli |
| `leopiney-linus-torvalds-skills` | `data/remediation/batch-13.json` | claude-code, cursor | none | claude-code, cursor |
| `vikashloomba-mcp-server-playwright` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `vyralcontent-content-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `nicepkg-ai-workflow` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | codex, cursor, opencode | claude-code, gemini-cli |
| `haorantang97-labart` | `data/remediation/batch-13.json` | codex | none | codex |
| `1105216375-alt-resimind` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ashutoshsinghpr7-wikiskill` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, github-copilot, opencode | cursor, gemini-cli |
| `index-login-mobilere-skill` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `owoevan-dev-music-skill` | `data/remediation/batch-13.json` | claude-code, codex | none | claude-code, codex |
| `misaka-mikoto-tech-agent-skills` | `data/remediation/batch-13.json` | codex | none | codex |
| `samber-cc-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli, opencode, antigravity | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | antigravity |
| `kyure-a-agent-skills-nix` | `data/remediation/batch-13.json` | claude-code | none | claude-code |
| `heyixuan2-bambu-studio-ai` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `google-health-api-google-health-cli` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `advai-x-advai-cli` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `backtrue-thinkwithblack-skill` | `data/remediation/batch-13.json` | claude-code, cursor, gemini-cli | none | claude-code, cursor, gemini-cli |
| `hyperb1iss-unifly` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `yunshenwuchuxun-latex-paper-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `ai4s-research-ai4s-skills` | `data/remediation/batch-13.json` | claude-code, opencode | claude-code, codex, cursor, aider | opencode |
| `atlascloudai-awesome-seedance-2-5-prompts-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `bowenliang123-markdown-exporter` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `santosomar-ai-agents-for-cybersecurity` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `fangx-ai-geo-doctor` | `data/remediation/batch-13.json` | claude-code | none | claude-code |
| `membranedev-application-skills` | `data/remediation/batch-13.json` | claude-code | claude-code, cursor, gemini-cli, github-copilot | none |
| `alephaitech-doubaoworkguide` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `agent-ecosystem-skill-validator` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `osovv-grace-marketplace` | `data/remediation/batch-13.json` | claude-code, codex | none | claude-code, codex |
| `qdrant-skills` | `data/remediation/batch-13.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `kewang0622-kaogong-skill` | `data/remediation/batch-13.json` | claude-code | claude-code, codex | none |
| `shaom-svg-hand-drawn-skill` | `data/remediation/batch-13.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `smokeeaasd-flawless-ui-ux` | `data/remediation/batch-14.json` | codex, opencode | codex, cursor, opencode, kiro, antigravity | none |
| `wellwelwel-lagune` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli, github-copilot | none | claude-code, codex, cursor, gemini-cli, github-copilot |
| `hezaohezao-poirot` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `seb1n-awesome-ai-agent-skills` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli, windsurf, github-copilot | none | claude-code, codex, cursor, gemini-cli, windsurf, github-copilot |
| `shouldnotappearcalm-a-share-skill` | `data/remediation/batch-14.json` | claude-code | none | claude-code |
| `kael-odin-awesome-academic-research-skills` | `data/remediation/batch-14.json` | claude-code, codex, opencode | none | claude-code, codex, opencode |
| `lornshrimp-lorn-novelwriteskills` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | github-copilot | claude-code, codex, cursor, gemini-cli |
| `quailyquaily-aqua` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `tsonglew-dutis` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ilindaniel-ponytail-lite` | `data/remediation/batch-14.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot, cline, antigravity, aider | none |
| `aaron-he-zhu-seo-geo-claude-skills` | `data/remediation/batch-14.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, antigravity | none |
| `svd-ai-lab-sim-cli` | `data/remediation/batch-14.json` | claude-code, codex | none | claude-code, codex |
| `meta-quest-agentic-tools` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot | gemini-cli |
| `hazenix-interview-prep-skills` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `codedrobe-skills` | `data/remediation/batch-14.json` | claude-code, codex | codex | claude-code |
| `pramoddutta-qaskills` | `data/remediation/batch-14.json` | claude-code, cursor, github-copilot | none | claude-code, cursor, github-copilot |
| `amal-david-awesome-jev` | `data/remediation/batch-14.json` | claude-code, codex | none | claude-code, codex |
| `hubeiqiao-apple-bento-grid` | `data/remediation/batch-14.json` | claude-code, codex | claude-code, codex, cursor | none |
| `software-mansion-legion` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `vixues-leagent` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `btsouth-toolport` | `data/remediation/batch-14.json` | claude-code, codex, cursor | claude-code, codex, cursor, opencode | none |
| `workersio-skills` | `data/remediation/batch-14.json` | claude-code | claude-code, codex, cursor, github-copilot | none |
| `marvae-douban-cli` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `feiskyer-codex-settings` | `data/remediation/batch-14.json` | codex | claude-code, codex, github-copilot | none |
| `fluxcd-agent-skills` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, github-copilot | cursor, gemini-cli |
| `shenysun-skills-manager` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli, opencode | claude-code, codex, cursor | gemini-cli, opencode |
| `petergyang-video-short` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `wind-alice-alicemarket` | `data/remediation/batch-14.json` | claude-code | none | claude-code |
| `zhen-bo-smell-check` | `data/remediation/batch-14.json` | claude-code, opencode | claude-code | opencode |
| `bookleme-bookleme` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `oliver-zehentleitner-keep-the-why` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `yibie-jev-engineering-zh` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `jdrhyne-agent-skills` | `data/remediation/batch-14.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `dembrandt-dembrandt-skills` | `data/remediation/batch-14.json` | claude-code, codex, cursor | claude-code, codex, cursor, github-copilot | none |
| `reinamaccredy-maestro` | `data/remediation/batch-14.json` | claude-code, codex | codex | claude-code |
| `forward-future-relay` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `jiabaobei-skills-constitution` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor, windsurf, cline | codex, gemini-cli |
| `superior-trade-superior-skills` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `antopolskiy-kanban-md` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `christos-antono-npctalk` | `data/remediation/batch-15.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `jmagly-aiwg` | `data/remediation/batch-15.json` | claude-code, codex, cursor, github-copilot | codex, cursor, github-copilot | claude-code |
| `withqwerty-football-docs` | `data/remediation/batch-15.json` | claude-code | claude-code, codex, cursor, github-copilot, opencode | none |
| `cathrynlavery-openclaw-ops` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `shenli-distributed-system-testing` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `marketcalls-vectorbt-backtesting-skills` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, cline, opencode, roo-code | none |
| `biotender-max-awesome-bio-agent-skills` | `data/remediation/batch-15.json` | claude-code | none | claude-code |
| `joonghyun-lee-frieren-oh-my-antigravity` | `data/remediation/batch-15.json` | gemini-cli, antigravity | antigravity | gemini-cli |
| `dean9703111-ai-agent-skill-for-video-workflow` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli, antigravity | cursor | claude-code, codex, gemini-cli, antigravity |
| `odradekai-bundles-forge` | `data/remediation/batch-15.json` | claude-code, cursor | claude-code, codex, cursor, gemini-cli, opencode | none |
| `glifxyz-glif-mcp-server` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `mblode-agent-skills` | `data/remediation/batch-15.json` | claude-code | claude-code, codex | none |
| `socai-io-jev-social` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `bubblebrainbb-bb-video` | `data/remediation/batch-15.json` | claude-code | none | claude-code |
| `gokapso-agent-skills` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `tencentmusic-modus` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `fy-agent-fyagent` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, opencode | cursor, gemini-cli |
| `howznguyen-shorts-kit` | `data/remediation/batch-15.json` | claude-code | claude-code, codex, opencode | none |
| `kayforkind-reimagine-it` | `data/remediation/batch-15.json` | claude-code, cursor, gemini-cli | none | claude-code, cursor, gemini-cli |
| `liguozheng-ac-lingbo-desk` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `gazmagik-iso-24495` | `data/remediation/batch-15.json` | claude-code, codex | claude-code | codex |
| `seranking-seo-skills` | `data/remediation/batch-15.json` | claude-code | claude-code, cursor | none |
| `wenziai-wenzi-xiaohongshu-workflow` | `data/remediation/batch-15.json` | codex | claude-code, codex, cursor | none |
| `golbin-agent-skills` | `data/remediation/batch-15.json` | codex | claude-code, codex | none |
| `techygarg-lattice` | `data/remediation/batch-15.json` | claude-code, codex, cursor | claude-code, cursor | codex |
| `jahrome907-minecraft-agent-skills` | `data/remediation/batch-15.json` | claude-code, codex | claude-code, codex, gemini-cli, antigravity | none |
| `evol-ai-skillcompass` | `data/remediation/batch-15.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, cline | none |
| `pattern-ai-labs-agentcall` | `data/remediation/batch-15.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf | none |
| `aleksandr-alhoff-seo-landing` | `data/remediation/batch-15.json` | claude-code, codex, cursor, gemini-cli, opencode | claude-code, codex, cursor, gemini-cli, github-copilot, antigravity | opencode |
| `skrun-dev-skrun` | `data/remediation/batch-16.json` | claude-code | none | claude-code |
| `llm-xiaoye-douyin-to-obsidian` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `vladimir-human-ru-marketplace-mcp` | `data/remediation/batch-16.json` | claude-code, cursor | cursor | claude-code |
| `skyworkai-skywork-skills` | `data/remediation/batch-16.json` | claude-code, codex | claude-code, codex, opencode | none |
| `duoasa-duoasa-skill` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `hruiccc-ruic-motion-reel` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `tianfuzhibuyuci-readme-visual-kit` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `csthink-dashmotion` | `data/remediation/batch-16.json` | claude-code | none | claude-code |
| `simbajigege-book2skills` | `data/remediation/batch-16.json` | claude-code | claude-code, cursor | none |
| `tlgrcli-tlgr` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `epsilon617-codex-academic-skills` | `data/remediation/batch-16.json` | codex | none | codex |
| `pc-style-x-md` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `refly-ai-refly-skills` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor | codex, gemini-cli |
| `azhi-ss-academic-figure-skills` | `data/remediation/batch-16.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli | none |
| `pablonax-ultracode-skill` | `data/remediation/batch-16.json` | claude-code, codex, gemini-cli | claude-code, codex, antigravity | gemini-cli |
| `ayi-ai-ayi-nonviolent-communication` | `data/remediation/batch-16.json` | claude-code, cursor | claude-code, codex, cursor | none |
| `cxuu-golang-skills` | `data/remediation/batch-16.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `hqhq1025-skill-optimizer` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli, opencode | claude-code, codex | cursor, gemini-cli, opencode |
| `sivaprasadreddy-sivalabs-agent-skills` | `data/remediation/batch-16.json` | claude-code | none | claude-code |
| `ystemsrx-sql-to-er` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `bino5150-lumina` | `data/remediation/batch-16.json` | opencode | none | opencode |
| `magnus919-agent-skills` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `arpahls-skillware` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `bonigarcia-context-engineering` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kalarislabs-research-agent-skills` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `ryuxdsgn-design-intelligence` | `data/remediation/batch-16.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot, cline, opencode, antigravity | none |
| `astrmira-varin` | `data/remediation/batch-16.json` | claude-code, codex | none | claude-code, codex |
| `karanjot786-agent-skills-cli` | `data/remediation/batch-16.json` | claude-code, cursor, antigravity | claude-code, cursor, github-copilot, windsurf | antigravity |
| `kostja94-bricks` | `data/remediation/batch-16.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `amal-david-pagecast` | `data/remediation/batch-16.json` | claude-code, codex | none | claude-code, codex |
| `genexis-ai-gpt-image-skill` | `data/remediation/batch-16.json` | claude-code, codex | claude-code, codex, antigravity | none |
| `sparkofspike-brain4agent` | `data/remediation/batch-16.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `blotato-contentskills` | `data/remediation/batch-16.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `dojocodinglabs-remotion-superpowers` | `data/remediation/batch-16.json` | claude-code, codex, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `dynatrace-dynatrace-for-ai` | `data/remediation/batch-16.json` | claude-code | claude-code, cursor, gemini-cli, github-copilot, cline, opencode, antigravity | none |
| `metaevo-ai-meta-context-engineering` | `data/remediation/batch-17.json` | claude-code | none | claude-code |
| `qcri-codebadger` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `skilld-dev-vue-ecosystem-skills` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `szymdzum-browser-debugger-cli` | `data/remediation/batch-17.json` | claude-code, codex | claude-code, codex, gemini-cli | none |
| `wycocoyu-cococv` | `data/remediation/batch-17.json` | claude-code, codex | none | claude-code, codex |
| `vuk97-forward-implementation-first` | `data/remediation/batch-17.json` | claude-code, codex | claude-code | codex |
| `7waysecurity-ai-osint` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code, github-copilot, windsurf | codex, cursor, gemini-cli |
| `fangx-ai-cut-director` | `data/remediation/batch-17.json` | codex | claude-code, codex | none |
| `liuliu667-cram-engine` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `kairyou-agent-tools` | `data/remediation/batch-17.json` | claude-code, codex, opencode | claude-code | codex, opencode |
| `aelfproject-aelf-skills` | `data/remediation/batch-17.json` | claude-code, codex, cursor, opencode | claude-code, codex, cursor | opencode |
| `cometchat-cometchat-skills` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli, cline, kiro, windsurf, github-copilot | claude-code, codex, cursor, github-copilot, windsurf, cline, kiro | gemini-cli |
| `nagi-ovo-dsh-find-plugins` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `manavmishra-zeroslop` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `win-hao-music-mv` | `data/remediation/batch-17.json` | claude-code | claude-code, codex | none |
| `goldziher-ai-rulez` | `data/remediation/batch-17.json` | claude-code | claude-code, codex, cursor, gemini-cli, github-copilot | none |
| `margelo-react-native-skills` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `miaoqichuan-new-litigation-visualization` | `data/remediation/batch-17.json` | claude-code, codex | none | claude-code, codex |
| `vaibhavarora14-job-application-agent` | `data/remediation/batch-17.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `xjli360-sealeap-ecommerce-skills` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `brenoepics-video-to-skill` | `data/remediation/batch-17.json` | claude-code | claude-code, codex, cursor, github-copilot | none |
| `frankxai-awesome-motion-design-agent-skills` | `data/remediation/batch-17.json` | claude-code, codex, github-copilot | none | claude-code, codex, github-copilot |
| `miint-sunny-nai5-prompting` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `baidu-netdisk-mcp` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `cuic19053-hue-stardust-agent` | `data/remediation/batch-17.json` | claude-code, codex, cursor | none | claude-code, codex, cursor |
| `dceoy-speckit-agent-skills` | `data/remediation/batch-17.json` | claude-code, codex, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `kingselyjoe-video-shotcraft-dsh` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `flop-labs-technocore-chat` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `beyondtahir-beyondwords` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `minorun365-agent-book` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `atlanai-analytics-playbook` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `huaxialucaicaizi-business-plan-skill` | `data/remediation/batch-17.json` | codex | codex, cursor | none |
| `jesseovo-papercash` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `specstoryai-specflow` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `eigent-ai-toolathlon-gym` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `llm-xiaoye-cc-connect-obsidian-knowledge-import` | `data/remediation/batch-17.json` | claude-code | claude-code, codex | none |
| `jangviktor-web-likeskill` | `data/remediation/batch-17.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `luochang212-skill-zoo` | `data/remediation/batch-17.json` | codex, opencode | claude-code, codex, cursor | opencode |
| `odradekai-harness-engineering-guide` | `data/remediation/batch-17.json` | claude-code, opencode | none | claude-code, opencode |
| `trina-app-trina-ax-cp` | `data/remediation/batch-18.json` | claude-code, codex | claude-code | codex |
| `fanzr-arch-phil-design-skills` | `data/remediation/batch-18.json` | claude-code | claude-code, codex | none |
| `avivsinai-langfuse-mcp` | `data/remediation/batch-18.json` | claude-code, codex | claude-code, codex, cursor | none |
| `squirrelscan-skills` | `data/remediation/batch-18.json` | claude-code, codex | claude-code, codex, cursor, github-copilot | none |
| `pascalorg-skills` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `agentii-ai-docmeld` | `data/remediation/batch-18.json` | claude-code | none | claude-code |
| `resciencelab-super-prototyping` | `data/remediation/batch-18.json` | claude-code, codex | claude-code | codex |
| `avivsinai-agent-message-queue` | `data/remediation/batch-18.json` | claude-code, codex | claude-code, codex, antigravity | none |
| `foryourhealth111-pixel-research-innovation-explorer` | `data/remediation/batch-18.json` | claude-code, codex | claude-code | codex |
| `innei-skill` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `azhi-ss-cursorcli2api` | `data/remediation/batch-18.json` | cursor | claude-code, codex, cursor, gemini-cli | none |
| `coralogix-canopy` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | claude-code, aider | codex, cursor, gemini-cli |
| `paperclipai-clipmart` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `davila7-aixp` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `neeeophytee-agent-stylebooks` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `golbin-agents-md` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `nuwa-skills-montessori-skill` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `pc-style-skill-view` | `data/remediation/batch-18.json` | claude-code | claude-code, codex | none |
| `xixu-me-skills` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `boringmarketer-meta-ads-skill` | `data/remediation/batch-18.json` | claude-code | claude-code, cursor | none |
| `withqwerty-nutmeg` | `data/remediation/batch-18.json` | claude-code | claude-code, codex, cursor, gemini-cli, opencode | none |
| `ecnu-icalk-ell-stulife` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `linklyai-linkly-ai-skills` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `beyondtahir-beyondartist` | `data/remediation/batch-18.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `othmanadi-plandeck` | `data/remediation/batch-18.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `telagod-pi-agent-colony` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `tmchow-agent-skills` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `kgraph57-paper-writer-skill` | `data/remediation/batch-19.json` | claude-code | claude-code, codex, cursor | none |
| `win-hao-knowledge-video` | `data/remediation/batch-19.json` | claude-code | none | claude-code |
| `jeremylongshore-excel-analyst-pro-skill-md` | `data/remediation/batch-19.json` | claude-code | codex | claude-code |
| `krillinai-aigateway` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `gokapso-whatsapp-support-agent` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `magnus919-hermes-council` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `michael-denyer-agent-formal-verify` | `data/remediation/batch-19.json` | claude-code, codex, opencode, antigravity, roo-code | claude-code, codex, opencode, antigravity | roo-code |
| `owoevan-dev-sfx-skill` | `data/remediation/batch-19.json` | claude-code, codex | none | claude-code, codex |
| `raymondhou0917-ai-level-check` | `data/remediation/batch-19.json` | claude-code | claude-code, codex, cursor, antigravity | none |
| `dojocodinglabs-hacienda-cr` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `glebis-humane-agentic-design` | `data/remediation/batch-19.json` | claude-code, codex | none | claude-code, codex |
| `maxritter-open-claude-artifacts` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli, opencode | claude-code | codex, cursor, gemini-cli, opencode |
| `tsonglew-adhd-md` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, opencode | none |
| `uvwt-nexusdock` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `danielwh2-compact-landing-skill` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `meta-quest-unity-mcp-extensions` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `danium-practicaltypography` | `data/remediation/batch-19.json` | claude-code | none | claude-code |
| `shinyobjectz-raea-skills` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `moizibnyousaf-marketing-cli` | `data/remediation/batch-19.json` | claude-code | codex, opencode | claude-code |
| `kyure-a-mcp-svakom-samneo` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `pablonax-premortem-skill` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `sivaprasadreddy-sdd-skills` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `agentworkforce-trajectories` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `backtrue-budget-review-skill` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `aboudjem-solidity-style-guide` | `data/remediation/batch-19.json` | claude-code | none | claude-code |
| `gosuda-dalgona` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | cursor, github-copilot, antigravity | claude-code, codex, gemini-cli |
| `chrichuang218-awesome-ui-design` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `guangshu100-wellhealth` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `metalbear-co-skills` | `data/remediation/batch-19.json` | claude-code, codex, cursor | claude-code, codex, cursor, github-copilot, cline, opencode | none |
| `santosomar-mitre-attack-agent-skills` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ayushrajsinghparihar-apple-human-interface-skills` | `data/remediation/batch-19.json` | claude-code, codex | claude-code, cursor | codex |
| `epoko77-ai-korean-bill-debate-mcp` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `varnan-tech-meta-ads-skill` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, opencode | cursor, gemini-cli |
| `liustack-pptwise` | `data/remediation/batch-19.json` | claude-code, codex | none | claude-code, codex |
| `product-on-purpose-thinking-framework-skills` | `data/remediation/batch-19.json` | claude-code, codex | none | claude-code, codex |
| `shouldnotappearcalm-a-share-mcp` | `data/remediation/batch-19.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `eigent-ai-agent-skills` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `nucliweb-webperf-debugging-devtools-mcp` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `theplannerivan-planners-form` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `amazingang-skilldb` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `ilindaniel-impeccable-lite` | `data/remediation/batch-20.json` | claude-code, codex, cursor | claude-code, codex, cursor, gemini-cli, github-copilot, opencode, kiro, antigravity | none |
| `scrapecreators-agent-skills` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf | none |
| `hazenix-ai-dev-interview-simulator` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `komako-workshop-stringers` | `data/remediation/batch-20.json` | claude-code | claude-code, codex, cursor | none |
| `nanaism-yomiyasu-mini` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli, antigravity | claude-code, codex, github-copilot | cursor, gemini-cli, antigravity |
| `hyhmrright-logic-lens` | `data/remediation/batch-20.json` | claude-code, codex, gemini-cli | codex | claude-code, gemini-cli |
| `liuhaisi2026212-maker-motion-palette-15` | `data/remediation/batch-20.json` | claude-code, codex | claude-code, codex, cursor | none |
| `virgiliojr94-book-to-skill-use-cases` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `feichanggege-pderr-short-video-skill` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `silverstein-claude-scientific-skills-desktop` | `data/remediation/batch-20.json` | claude-code | none | claude-code |
| `lovisdotio-skills-fal-ai` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `minara-ai-crypto-skill-benchmark` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | github-copilot | claude-code, codex, cursor, gemini-cli |
| `haorantang97-personal-ontology` | `data/remediation/batch-20.json` | claude-code, codex | codex | claude-code |
| `vast-ai-pyworker` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `gabberflast-prose-revision-skill-ht-anthony-lee-zhang` | `data/remediation/batch-20.json` | claude-code, roo-code | claude-code | roo-code |
| `romainsimon-skills-for-decision-making` | `data/remediation/batch-20.json` | claude-code | claude-code, codex, cursor, windsurf, cline, aider | none |
| `linzzzzzz-zhuzi-skill` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `mvschwarz-openrig-world` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `vieeeeeee-skills-gallery` | `data/remediation/batch-20.json` | claude-code | claude-code, codex, cursor, antigravity | none |
| `antongulin-coolify-paperclip-deployer` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | cursor, opencode | claude-code, codex, gemini-cli |
| `dean9703111-ig-card-generator` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `goul4rt-mcp-discord` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor | codex, gemini-cli |
| `jal-co-agent-plugin-sdk` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, gemini-cli, github-copilot, windsurf, opencode | none |
| `jal-co-pi-skills-sh` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `johell1ns-drinks-sommelier` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | claude-code, cursor, opencode | codex, gemini-cli |
| `kalarislabs-skill-doctor` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `marktechpost-ai-media-inc-ai-guides-reports` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `marvae-hk-ipo-research-assistant` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `earthtojake-remotehost-skill` | `data/remediation/batch-20.json` | claude-code, codex | codex | claude-code |
| `pramoddutta-aitesterblueprint4x` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `tencentmusic-qqmusic-skills` | `data/remediation/batch-20.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `thevibeworks-awesome-pi-agent` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `mxyhi-always-on-memory-agent` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `redfox-data-redfox-community-dsh` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `biotender-max-drugui` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `mmalmi-hashtree` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `rollingsirius-tradegit` | `data/remediation/batch-21.json` | claude-code, codex | claude-code | codex |
| `adithya-s-k-eurekaagent` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `eatmoreduck-yaya-skills` | `data/remediation/batch-21.json` | claude-code | none | claude-code |
| `feimacode-copilot-alternatives` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli, github-copilot | none | claude-code, codex, cursor, gemini-cli, github-copilot |
| `galleonlabs-crypto-defi-skills` | `data/remediation/batch-21.json` | claude-code, codex, gemini-cli | claude-code, codex, cursor, gemini-cli | none |
| `patch-gg-cloud-blender-skills` | `data/remediation/batch-21.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, github-copilot, opencode | none |
| `wellwelwel-skills` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | github-copilot | claude-code, codex, cursor, gemini-cli |
| `hubeiqiao-og-video-preview` | `data/remediation/batch-21.json` | claude-code, codex | claude-code, codex, cursor | none |
| `mohitagw15856-professional-gpt-library` | `data/remediation/batch-21.json` | claude-code | none | claude-code |
| `sloemo01-hermes-skills-bundle` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `kingselyjoe-awesome-legal-dsh` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `openqa-cn-jev-browser` | `data/remediation/batch-21.json` | codex | codex, cursor | none |
| `agenmod-okr-skill` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `bubbuild-bub-walkman` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `cosmoblk-email-design` | `data/remediation/batch-21.json` | claude-code | claude-code, cursor, cline | none |
| `diego3g-design-skills` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `jfarcand-mirroir-skills` | `data/remediation/batch-21.json` | claude-code | none | claude-code |
| `yikart-aitoearn-mcp-server-deprecated` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `zanwei-skiller` | `data/remediation/batch-21.json` | claude-code | claude-code, cursor | none |
| `agentsope-smartbuy-skill` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `billy-enrizky-job-seeker-ai-agent` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `indranilbanerjee-neels-plugins` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor, github-copilot, antigravity | gemini-cli |
| `nicholasspisak-openclaw-prime-skill` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | codex | claude-code, cursor, gemini-cli |
| `svd-ai-lab-cae-bench` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `arvindrk-deep-research-agents` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `eatmoreduck-skillmanager` | `data/remediation/batch-21.json` | claude-code, codex | claude-code, codex, cursor, gemini-cli, windsurf | none |
| `fy-agent-humanize-chinese-writing` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code | codex, cursor, gemini-cli |
| `pliablepixels-slop-mop` | `data/remediation/batch-21.json` | claude-code, codex, cursor | claude-code | codex, cursor |
| `plmbr-nbi-ai-agent-example` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `rebelytics-peec-ai-mcp` | `data/remediation/batch-21.json` | claude-code | codex, cursor | claude-code |
| `coco-research-coco-research` | `data/remediation/batch-21.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `coldteadotai-agent-sync` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex | cursor, gemini-cli |
| `coralogix-cx-skills` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, cursor | gemini-cli |
| `evo-hq-autoresearch-novelty-bench-scaffold` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | claude-code, codex, gemini-cli | cursor |
| `gbessoni-keyword-seo-agent` | `data/remediation/batch-22.json` | claude-code, codex | claude-code | codex |
| `lornshrimp-lorn-openagenticai` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
| `swotatmk-fuck-u-code-mcp` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | cursor | claude-code, codex, gemini-cli |
| `yuezhiai-jonex-wiki` | `data/remediation/batch-22.json` | claude-code, codex, cursor, gemini-cli | none | claude-code, codex, cursor, gemini-cli |
