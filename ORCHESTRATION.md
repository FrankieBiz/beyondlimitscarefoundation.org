# Orca Multi-Model Orchestration Guide — Beyond Limits

This guide outlines how to coordinate frontier AI models using Orca Orchestration to perfect and maintain the **Beyond Limits Care Foundation** website.

---

## 🏛️ System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      ANTIGRAVITY (Gemini Frontier)                     │
│                Orchestrator & Digital Asset Generator                  │
│                                                                        │
│  - Decomposes high-level objectives into tasks & dependency DAGs      │
│  - Synthesizes authentic digital assets (photographs, graphics, icons) │
│  - Enforces design gates, review thresholds, and quality checks        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Orca Orchestration Protocol
                  ┌─────────────────┴─────────────────┐
                  ▼                                   ▼
┌───────────────────────────────────┐ ┌──────────────────────────────────┐
│   CLAUDE WORKER (Opus / 3.7 Sonnet)│ │ CODEX WORKER (GPT-6.1-sol xhigh)│
│       Lead UI/UX & Web Design     │ │  Systems, SEO & Performance      │
│                                   │ │                                  │
│ - Semantic HTML & Typography      │ │ - JSON-LD Schema.org Validation  │
│ - CSS3 / Responsive Layouts       │ │ - DreamHost Apache .htaccess     │
│ - Fluid Micro-interactions (WAAPI)│ │ - Security Headers & CSP Rules   │
│ - WCAG 2.1 AA/AAA Accessibility   │ │ - Quality Scripts & Benchmarks   │
└───────────────────────────────────┘ └──────────────────────────────────┘
```

---

## 🚀 Orchestration Runbook

### 1. Initialize or Bind an Orchestration Run
```bash
# Create a dedicated run for a web iteration
orca orchestration run-create --objective "Website Modernization & Asset Integration" --json
```

### 2. Launch Supervised Frontier Workers
Launch supervised workers targeting the active worktree with frontier models:

```bash
# Launch Claude for UI/UX & Web Design
orca orchestration worker-start \
  --agent claude \
  --model opus \
  --worktree current \
  --task-title "Refine About & Programs Layout with authentic imagery" \
  --json

# Launch Codex for Schema, Performance & Accessibility Verification
orca orchestration worker-start \
  --agent codex \
  --model gpt-6.1-sol \
  --effort xhigh \
  --worktree current \
  --task-title "Verify Schema.org NGO data and audit .htaccess CSP" \
  --json
```

### 3. Dispatch Tasks & Monitor Workers
```bash
# Inspect worker status
orca orchestration worker-list --json

# Read bounded worker output
orca orchestration worker-read --worker <dispatch_id> --source auto --json

# Send coordination message / steering follow-up
orca orchestration send --to <worker_handle> --text "Ensure contrast ratio on hero text meets WCAG AAA" --json

# Respond to blocking worker questions (ask/reply)
orca orchestration reply --message-id <msg_id> --text "Proceed with 2-column responsive layout" --json
```

### 4. Release Settled Workers
Once a worker finishes with `worker_done`:
```bash
# Release the settled worker terminal
orca orchestration worker-release --worker <dispatch_id> --json
```

---

## 🎨 Asset Generation Workflow (Gemini Antigravity)
Whenever the site needs photography, banners, or brand graphics:
1. Worker scouts the UI, establishes layout dimensions and CSS classes, and requests the asset using the `gemini-asset-handoff` protocol.
2. The Orchestrator (Antigravity) invokes its image generator:
   - e.g., warm equine therapy sessions, tactile sensory room visuals, volunteer portraits.
3. The asset is saved to `/images/<name>.[jpg|png|webp]` and verified with `python3 scripts/verify_site.py`.
4. Worker hot-reloads the page and reviews in the Orca browser:
   ```bash
   orca tab create --url "http://localhost:3000/about"
   orca snapshot
   ```
