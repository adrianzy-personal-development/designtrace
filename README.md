# DesignTrace — Design Scanner

Next.js App Router tool for scanning a public website or project ZIP and generating an evidence-based `DESIGN.md`.

## EdgeOne-ready project root

This archive is intentionally packaged with the **project files at the ZIP root**. Do not wrap this project inside another folder when creating the deployment archive.

EdgeOne configuration is included in `edgeone.json`:

- Install: `npm install`
- Build: `npm run build`
- Output: `.next`
- Node: `22.11.0`

Note: `outputDirectory` is intentionally omitted so EdgeOne's Next.js preset decides it. If the build step ever complains about the output dir, set it in the console, not here.

EdgeOne supports Next.js App Router, SSR, and Route Handlers. The scanner API routes explicitly use the Node.js runtime.

## Local run

```bash
npm install
npm run dev
```

Production check:

```bash
npm run build
npm start
```

## Deploy to EdgeOne

### Recommended: Import Git repository

Push this project to GitHub/GitLab, then create an EdgeOne project from the repository. The included `edgeone.json` supplies the build configuration.

### CLI

```bash
npm install -g edgeone
edgeone login
edgeone pages init
edgeone pages link
edgeone pages deploy
```

### ZIP/direct upload

If the EdgeOne UI offers a source ZIP upload for your project, upload the generated ZIP **as-is**. The archive must contain `package.json`, `edgeone.json`, `next.config.ts`, `src/`, etc. directly at its root.

## Current MVP

- Dark minimalist/premium SaaS visual language from the supplied design specification.
- Scan Website: fetches a public HTML page + linked CSS, extracts visual evidence, and generates `DESIGN.md`.
- Scan ZIP: inspects text-based project files while skipping `node_modules`, `.next`, and macOS metadata.
- SSRF protections for URL scanner: blocks localhost, private/internal IPs (incl. IPv6 and IPv4-mapped), credentials in URLs, and non-http protocols. Redirects are followed manually (max 5) and every hop is re-validated.
- ZIP size/file-count limits and no code execution.
- Copy/download generated `DESIGN.md`.

## Important

The scanner is currently heuristic/evidence-based. The detailed logic document supplied later should be applied as the next logic layer for crawl depth, route discovery, rendered-browser audit, asset inspection, UX/technical scoring, and model-backed synthesis.

## Visual direction

The interface follows the Dark Minimalist / Premium SaaS direction: restrained surfaces, strong typography, subtle borders, focused hierarchy, responsive spacing, and minimal motion. Existing scanner behavior and security boundaries remain unchanged.
