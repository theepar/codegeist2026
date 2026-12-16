# Codegeist 2026 — Atlassian Forge App

Repository for **Atlassian Codegeist 2026** (`https://codegeist2026.devpost.com/`).

> **Status:** Initialized with an officially registered Atlassian Forge `blank` app scaffold (`manifest.yml` + `src/index.js`). Feature modules, React UI, and final product concept are still to be defined and built.

---

## 1. Hackathon Context (For Developers & AI Assistants)

* **Theme:** *"Build with context. Ship with confidence."* — Build context-aware applications inside Atlassian that turn fragmented team signals into confident decisions and actions.
* **Submission Deadline:** **December 22, 2026, 12:00 PM PT** (~Dec 23, 03:00 WIB).
* **Judging Window:** January 5 – February 3, 2027.
* **Tracks (pick one):**
  1. `Apps for Software Teams`
  2. `Apps for Business Teams`
  3. `Apps for Specialized Industries`
* **Bonus Tracks ($1,500 each):** Best Agents (Rovo / Assignable Agents), Best App with Atlassian MCP (`rovo:mcp`), Best Teamwork Graph Integration, Best Marketplace Published App.
* **Required Deliverables:**
  * Working Forge **Installation Link** (judges must be able to install and test end-to-end).
  * Public YouTube demo video (**under 5 minutes**).
  * Project description & technical documentation on Devpost.
* **Judging Criteria (Stage 2, equal weight):** Technological Implementation (genuine, non-trivial, not hardcoded/thin wrapper), Design, Potential Impact, Innovation/Idea, Presentation.

---

## 2. Technical Architecture & Guardrails

* **Platform:** Atlassian Forge (`nodejs26.x`, registered `app.id` in [manifest.yml](manifest.yml)).
* **Frontend:** React via Forge **UI Kit (`@forge/react`)** or **Custom UI** (`@forge/bridge`). See [AGENTS.md](AGENTS.md) for strict UI Kit rules (never use raw HTML tags like `<div>` or deprecated `@forge/ui` in UI Kit; use `DynamicTable` instead of `Table`).
* **Data & Storage Strategy ("Runs on Atlassian"):**
  * Consume native Atlassian data directly via `@forge/api` (Jira, Confluence, JSM, Bitbucket, Teamwork Graph) using `.asUser()` where appropriate, with least-privilege scopes in `manifest.yml`.
  * Store app-specific state/config/cache in Forge-managed storage (`@forge/kvs` or `@forge/sql`).
  * Avoid unnecessary external backends or `permissions.external.fetch` egress so the app retains **Runs on Atlassian** eligibility and requires zero external server maintenance during judging.
* **AI Capabilities (Native Forge):** Prefer `rovo:agent`, `rovo:skill`, and `rovo:mcp` modules over external LLM API wrappers.

---

## 3. Current Repository Structure

```text
.
├── AGENTS.md       # Forge engineering rules & UI Kit constraints for AI agents
├── README.md       # Hackathon & architecture context
├── manifest.yml    # Forge app manifest (registered app.id, runtime, modules, scopes)
├── src/
│   └── index.js    # Starter Forge function handler (blank template)
└── .gitignore      # Excludes node_modules, .idea, .forge, and .env files
```

---

## 4. Local Setup & Forge CLI Workflow

Prerequisites: **Node.js** (v22.23.4+, v24.22.1+, or v26.12.1+) and `@forge/cli` (`npm install -g @forge/cli`).

1. **Authenticate Forge CLI** (using an Atlassian API scoped token):
   ```powershell
   forge login
   ```
2. **Provision a free Atlassian Cloud Developer Site** (Jira / Confluence / JSM / Rovo test instance) in the Atlassian Developer Console.
3. **Validate manifest & code before deploying:**
   ```powershell
   forge lint
   ```
4. **Deploy & install to your dev site:**
   ```powershell
   forge deploy --non-interactive -e development
   forge install --non-interactive --site <your-site>.atlassian.net --product jira --environment development
   ```
   *(Use `--upgrade` on `forge install` whenever scopes or permissions in `manifest.yml` change.)*
5. **Live local debugging:**
   ```powershell
   forge tunnel
   ```

---

## 5. Next Steps for Team / AI

- [ ] Lock in the hackathon track & multi-module app concept.
- [ ] Initialize `package.json` and install required Forge packages (`@forge/api`, `@forge/react` / `@forge/bridge`, `@forge/kvs`, etc.).
- [ ] Add product/AI modules (`jira:issuePanel`, `jira:projectPage`, `confluence:*`, `rovo:agent`, `rovo:mcp`) and minimal scopes to `manifest.yml`.
- [ ] Build end-to-end MVP, validate with `forge lint`, deploy, and verify on dev site.
- [ ] Generate shareable Installation Link and record `< 5 min` YouTube demo before Dec 22, 2026.
