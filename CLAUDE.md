# Beyond Limits Care Foundation — Developer Guidelines

## 🌟 Mission & Organization Context
**Beyond Limits Care Foundation** is a registered 501(c)(3) nonprofit based in Bucks County, Pennsylvania, founded by Francis Bisignano and Dariel Rozinsky.
- **Core Mission**: Providing 100% free equine and sensory therapy for children with special needs (e.g., autism spectrum disorders, sensory processing disorder, cerebral palsy, physical rehabilitation).
- **Guiding Principle**: *"Cost should never decide who gets care."*
- **Primary Stakeholders**: Families seeking therapeutic care, individual and corporate donors, volunteers, and equine partners (e.g., Village Farm).

---

## 🤖 Frontier Multi-Model Orchestration Architecture (Orca)
This project is orchestrated using **Orca Orchestration** with specialized roles distributed among frontier models:

| Role | Model / Agent | Core Responsibilities |
| :--- | :--- | :--- |
| **Lead Orchestrator & Asset Generator** | **Antigravity (Gemini Frontier)** | Global task DAG management, QA decision gates, visual and digital asset generation (photographs, 3D renders, vector marks). |
| **Lead UI/UX & Web Designer** | **Claude (Opus / Claude 3.7 Sonnet)** | High-end visual design, typography, responsive layouts, accessible interactions (WCAG 2.1 AA/AAA), fluid micro-animations, copy polish. |
| **Systems, SEO & Performance** | **Codex / GPT (GPT-6.1-sol / Frontier)** | Semantic SEO, JSON-LD Schema.org validation, Apache `.htaccess` security hardening, form processing, performance budgets, and audit scripts. |

---

## 🎨 Digital Asset Protocol (`gemini-asset-handoff`)
- **NO Broken Placeholders**: Never insert external placeholder URLs (`via.placeholder.com`, `unsplash.it`, `picsum.photos`) or bloated 300-line SVG clip-art.
- **Scaffold Deterministic Paths**: Wire up HTML/CSS to expect assets in `/images/<name>.[jpg|png|webp|svg]`.
- **Handoff to Antigravity**: When an asset is required, output an art-directed asset brief for Antigravity (Gemini), which generates the asset directly into the workspace.

---

## 🛠️ Tech Stack & Architecture
- **Markup**: Clean, semantic HTML5.
- **Styling**: Vanilla CSS3 (`css/v2-theme.css`) with CSS custom properties.
- **Scripting**: Lightweight Vanilla JS (`js/v2-main.js`, `js/contact-form.js`, `js/font-loader.js`, `js/gtag.js`).
- **Server**: Apache on DreamHost with `.htaccess`.
  - **Clean URLs**: Navigation links MUST use clean paths without `.html` extension (`/`, `/about`, `/programs`, `/donate`, `/financials`, `/contact`, `/privacy`, `/terms`).
  - `.htaccess` automatically routes `/about` to `about.html` and enforces HTTPS.

### Design System Tokens
- **Typography**:
  - Headings / Editorial: `'Playfair Display', serif`
  - Body / UI: `'Outfit', sans-serif`
- **Color Palette**:
  - Deep Forest Brand: `#2d6a4f` (`--color-brand-dark`), `#1f4f38` (`--color-brand-deeper`)
  - Soft Sage Brand: `#8dd0bc` (`--color-brand`), `#e8f5ee` (`--color-brand-light`)
  - Warm Earth Accent: `#e07a2f` (`--color-accent`), `#d06820` (`--color-accent-hover`)
  - Background Warmth: `#fdfaf6` (`--color-bg`), `#f1ebd9` (`--color-bg-alt`)
  - Typography Dark: `#1b2e28` (`--color-text-main`), `#5e7368` (`--color-text-muted`)

---

## ⚡ Available Skills & Capabilities
Make full use of the active agent skills:
- **Design & UI**: `frontend-design`, `ui-ux-pro-max`, `design-taste-frontend`, `emil-design-eng`, `animate`, `animation-performance`, `web-design-guidelines`, `apple-design`, `brandkit`.
- **Accessibility & SEO**: `accessibility-audit`, `accessibility-fix`, `accessibility-scan`, `schema`, `seo-audit`, `site-architecture`.
- **Quality & Workflow**: `systematic-debugging`, `anti-time-wasting`, `verification-before-completion`, `orchestration`, `orca-cli`.

---

## 🧪 Verification & Quality Control
Always run verification before completing any task:
```bash
npm run verify
# or: python3 scripts/verify_site.py
```
- Ensure zero broken internal links.
- Ensure all images exist and are non-empty valid image formats.
- Ensure all pages include meta viewport, descriptions, and valid structured data.
