param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot 'html')
)

$ErrorActionPreference = 'Stop'

$reports = @(
    [pscustomobject]@{
        File = 'current-state.md'
        Label = 'Engineering audit'
        Description = 'Architecture, validation results, runtime flows, constraints, and technical debt at the audited baseline.'
        Metrics = @(
            @('3,106', 'unit + integration tests', 'good'),
            @('8 / 8', 'Docker-backed e2e', 'good'),
            @('94', 'parity planning items', 'info'),
            @('3,555', 'Webatrice lint errors', 'bad')
        )
    },
    [pscustomobject]@{
        File = 'cockatrice-parity-matrix.md'
        Label = 'Functional parity'
        Description = 'A searchable, filterable comparison of Webatrice with the Cockatrice desktop reference client.'
        Metrics = @(
            @('29', 'Complete', 'complete'),
            @('35', 'Partial', 'partial'),
            @('22', 'Missing', 'missing'),
            @('6 + 2', 'Divergent + unverified', 'divergent')
        )
    },
    [pscustomobject]@{
        File = 'agent-onboarding.md'
        Label = 'Contributor guide'
        Description = 'Verified setup, architecture, workflow, debugging, and change-validation guidance for future agents.'
        Metrics = @(
            @('Node 24', 'verified runtime', 'info'),
            @('npm 10.9.4', 'declared package manager', 'info'),
            @('Docker', 'e2e verified', 'good'),
            @('Chromium', 'browser gate', 'good')
        )
    },
    [pscustomobject]@{
        File = 'audit-limitations.md'
        Label = 'Evidence boundaries'
        Description = 'What was not exercised, where conclusions rely on static evidence, and which questions remain open.'
        Metrics = @(
            @('8', 'focused e2e scenarios', 'good'),
            @('Chromium', 'runtime browser scope', 'partial'),
            @('Static', 'Cockatrice evidence', 'unverified'),
            @('10', 'unresolved questions', 'missing')
        )
    },
    [pscustomobject]@{
        File = 'architecture-implementation-review.md'
        Label = 'Architecture review'
        Description = 'Prioritized architecture, implementation, maintainability, reliability, and agent-development findings for Webatrice.'
        Metrics = @(
            @('11', 'prioritized findings', 'info'),
            @('6', 'P1 findings', 'bad'),
            @('5', 'P2 findings', 'partial'),
            @('6', 'proposed Codex skills', 'good')
        )
    }
)

$style = @'
:root {
  color-scheme: light;
  --ink: #162033;
  --muted: #5c687b;
  --faint: #8893a5;
  --paper: #ffffff;
  --canvas: #f2f5fa;
  --line: #dce3ed;
  --line-strong: #c8d2e0;
  --navy: #101c35;
  --navy-2: #182947;
  --blue: #2563eb;
  --blue-soft: #e8f0ff;
  --green: #147a51;
  --green-soft: #ddf5e9;
  --amber: #9a5a08;
  --amber-soft: #fff0ce;
  --red: #b4232d;
  --red-soft: #ffe1e3;
  --pink: #a02f68;
  --pink-soft: #fbe2ef;
  --slate: #526176;
  --slate-soft: #e9edf3;
  --shadow: 0 20px 55px rgba(28, 43, 71, .10);
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 92px; }
body { margin: 0; color: var(--ink); background: var(--canvas); line-height: 1.62; }
a { color: #1758c7; text-decoration-thickness: 1px; text-underline-offset: 3px; }
a:hover { color: #0b3e98; }

.report-bar {
  position: sticky; top: 0; z-index: 50; height: 64px;
  display: flex; align-items: center; justify-content: space-between; gap: 24px;
  padding: 0 max(24px, calc((100vw - 1540px) / 2));
  color: #eaf1ff; background: rgba(16, 28, 53, .97); border-bottom: 1px solid rgba(255,255,255,.12);
  backdrop-filter: blur(14px);
}
.brand { display: flex; align-items: center; gap: 12px; min-width: 220px; color: white; text-decoration: none; }
.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; background: linear-gradient(145deg,#69a6ff,#2563eb); font-weight: 900; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.brand-copy { line-height: 1.15; }
.brand-copy strong { display: block; font-size: .9rem; letter-spacing: .02em; }
.brand-copy span { color: #aebbd2; font-size: .72rem; }
.report-nav { display: flex; align-items: center; gap: 5px; }
.report-nav a { padding: 8px 10px; border-radius: 7px; color: #cbd6e9; text-decoration: none; font-size: .82rem; white-space: nowrap; }
.report-nav a:hover, .report-nav a[aria-current="page"] { color: #fff; background: rgba(255,255,255,.1); }
.source-link { color: #dce8ff; border: 1px solid rgba(255,255,255,.2); border-radius: 7px; padding: 7px 10px; text-decoration: none; font-size: .78rem; white-space: nowrap; }

.shell { width: min(1540px, calc(100% - 48px)); margin: 34px auto 64px; display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 30px; align-items: start; }
.toc { position: sticky; top: 94px; max-height: calc(100vh - 120px); overflow: auto; padding: 18px 14px; color: var(--muted); }
.toc-title { margin: 0 8px 10px; color: var(--faint); text-transform: uppercase; letter-spacing: .11em; font-size: .68rem; font-weight: 800; }
.toc a { display: block; padding: 6px 9px; border-left: 2px solid transparent; color: var(--muted); text-decoration: none; font-size: .78rem; line-height: 1.25; }
.toc a.depth-3 { padding-left: 20px; color: #748094; font-size: .73rem; }
.toc a:hover, .toc a.active { color: #194fae; border-left-color: var(--blue); background: var(--blue-soft); border-radius: 0 5px 5px 0; }

.paper { min-width: 0; overflow: hidden; background: var(--paper); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--shadow); }
.hero { padding: 42px 48px 34px; color: white; background:
  radial-gradient(circle at 88% 14%, rgba(91,148,255,.24), transparent 27%),
  linear-gradient(135deg, var(--navy) 0%, var(--navy-2) 72%, #1f3e70 100%); }
.eyebrow { margin: 0 0 10px; color: #8fb9ff; font-size: .73rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
.hero h1 { max-width: 990px; margin: 0; color: #fff; font-size: clamp(2rem, 3.2vw, 3.45rem); line-height: 1.06; letter-spacing: -.035em; }
.hero-description { max-width: 820px; margin: 18px 0 0; color: #c7d3e7; font-size: 1.03rem; }
.hero-meta { display: flex; flex-wrap: wrap; gap: 10px 20px; margin-top: 23px; color: #9fb0cb; font-size: .75rem; }
.hero-meta strong { color: #e4ebf7; font-weight: 650; }
.metrics { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 12px; padding: 18px 48px; background: #f8faff; border-bottom: 1px solid var(--line); }
.metric { min-height: 78px; padding: 13px 15px; border: 1px solid var(--line); border-left: 4px solid #5f82ba; border-radius: 9px; background: white; }
.metric-value { display: block; color: var(--navy); font-size: 1.35rem; line-height: 1.15; font-weight: 800; letter-spacing: -.02em; }
.metric-label { display: block; margin-top: 5px; color: var(--muted); font-size: .72rem; line-height: 1.25; }
.metric.good, .metric.complete { border-left-color: var(--green); }
.metric.bad, .metric.missing { border-left-color: var(--red); }
.metric.partial { border-left-color: #d18a13; }
.metric.divergent { border-left-color: var(--pink); }
.metric.unverified { border-left-color: var(--slate); }
.metric.info { border-left-color: var(--blue); }

.article { padding: 30px 48px 58px; }
.article > h1:first-child { display: none; }
.article > p:first-of-type, .article > p:nth-of-type(2) { color: var(--muted); font-size: .88rem; }
h2 { margin: 48px 0 16px; padding-top: 3px; color: var(--navy); font-size: 1.48rem; line-height: 1.22; letter-spacing: -.015em; }
h2::after { content: ""; display: block; width: 42px; height: 3px; margin-top: 10px; border-radius: 4px; background: var(--blue); }
h3 { margin: 32px 0 10px; color: #233858; font-size: 1.08rem; line-height: 1.3; }
p { margin: 0 0 14px; }
ul, ol { padding-left: 1.35rem; }
li { margin: 6px 0; }
strong { color: #101a2e; }
hr { border: 0; border-top: 1px solid var(--line); margin: 32px 0; }
code { padding: .13em .38em; border: 1px solid #dbe3ee; border-radius: 5px; color: #274164; background: #f4f7fb; font-family: "Cascadia Code", "SFMono-Regular", Consolas, monospace; font-size: .83em; overflow-wrap: anywhere; }
pre { position: relative; overflow: auto; padding: 18px 20px; border: 1px solid #293b5d; border-radius: 10px; color: #dce7fb; background: #13213a; box-shadow: inset 0 1px 0 rgba(255,255,255,.06); line-height: 1.55; }
pre code { padding: 0; border: 0; color: inherit; background: transparent; overflow-wrap: normal; }
blockquote { margin: 20px 0; padding: 14px 18px; border-left: 4px solid var(--blue); color: #3e526f; background: var(--blue-soft); }

.table-shell { width: 100%; margin: 18px 0 26px; overflow: auto; border: 1px solid var(--line-strong); border-radius: 10px; background: white; }
table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .78rem; line-height: 1.42; }
th { position: sticky; top: 0; z-index: 2; padding: 11px 12px; color: #eef4ff; background: #203554; border-right: 1px solid rgba(255,255,255,.13); text-align: left; vertical-align: bottom; font-size: .7rem; letter-spacing: .025em; }
td { padding: 10px 12px; border-top: 1px solid var(--line); border-right: 1px solid #edf1f6; vertical-align: top; }
tbody tr:nth-child(even) > td { background: #fafbfd; }
tbody tr:hover > td { background: #eff5ff; }
th:last-child, td:last-child { border-right: 0; }
.table-shell.wide table { min-width: 1120px; }

.badge { display: inline-flex; align-items: center; width: max-content; padding: 3px 8px; border: 1px solid currentColor; border-radius: 99px; font-weight: 800; font-size: .67rem; letter-spacing: .02em; white-space: nowrap; }
.status-complete { color: var(--green); background: var(--green-soft); }
.status-partial { color: var(--amber); background: var(--amber-soft); }
.status-missing, .result-fail { color: var(--red); background: var(--red-soft); }
.status-divergent { color: var(--pink); background: var(--pink-soft); }
.status-unverified { color: var(--slate); background: var(--slate-soft); }
.priority-p0, .priority-p1 { color: #a31824; background: #ffe0e3; }
.priority-p2 { color: #8c5709; background: #fff0cf; }
.priority-p3 { color: #42516a; background: #e9eef5; }
.result-pass { color: var(--green); background: var(--green-soft); }
.result-warn { color: var(--amber); background: var(--amber-soft); }

.matrix-tools { position: sticky; top: 76px; z-index: 15; display: grid; grid-template-columns: minmax(220px,1.4fr) repeat(2,minmax(120px,.5fr)) auto; gap: 9px; align-items: center; margin: 18px 0 14px; padding: 12px; border: 1px solid #cbd8ea; border-radius: 10px; background: rgba(247,250,255,.97); box-shadow: 0 8px 22px rgba(27,45,74,.08); backdrop-filter: blur(10px); }
.matrix-tools input, .matrix-tools select, .view-toggle button { min-height: 38px; border: 1px solid #bdcadd; border-radius: 7px; color: var(--ink); background: white; font: inherit; font-size: .78rem; }
.matrix-tools input { width: 100%; padding: 8px 11px; }
.matrix-tools select { padding: 7px 28px 7px 9px; }
.view-toggle { display: flex; }
.view-toggle button { padding: 7px 10px; border-radius: 0; cursor: pointer; }
.view-toggle button:first-child { border-radius: 7px 0 0 7px; }
.view-toggle button:last-child { margin-left: -1px; border-radius: 0 7px 7px 0; }
.view-toggle button.active { position: relative; color: white; border-color: var(--blue); background: var(--blue); }
.matrix-count { grid-column: 1/-1; color: var(--muted); font-size: .72rem; }
.matrix-table { min-width: 1180px; }
.matrix-table th:nth-child(1), .matrix-table td:nth-child(1) { position: sticky; left: 0; z-index: 1; width: 92px; min-width: 92px; font-weight: 800; }
.matrix-table th:nth-child(1) { z-index: 4; background: #203554; }
.matrix-table td:nth-child(1) { background: white; box-shadow: 1px 0 0 var(--line); }
.matrix-table tr:nth-child(even) td:nth-child(1) { background: #fafbfd; }
.matrix-table tr:hover td:nth-child(1) { background: #eff5ff; }
.matrix-table td:nth-child(3) { font-weight: 700; color: #213859; }
.matrix-table tbody tr { cursor: pointer; }
.matrix-table tbody tr:focus { outline: 3px solid #78a7ff; outline-offset: -3px; }
.matrix-table tbody tr.row-complete td:first-child { border-left: 4px solid var(--green); }
.matrix-table tbody tr.row-partial td:first-child { border-left: 4px solid #d18a13; }
.matrix-table tbody tr.row-missing td:first-child { border-left: 4px solid var(--red); }
.matrix-table tbody tr.row-divergent td:first-child { border-left: 4px solid var(--pink); }
.matrix-table tbody tr.row-unverified td:first-child { border-left: 4px solid var(--slate); }
.matrix-overview th:nth-child(4), .matrix-overview td:nth-child(4),
.matrix-overview th:nth-child(5), .matrix-overview td:nth-child(5),
.matrix-overview th:nth-child(7), .matrix-overview td:nth-child(7),
.matrix-overview th:nth-child(8), .matrix-overview td:nth-child(8),
.matrix-overview th:nth-child(9), .matrix-overview td:nth-child(9),
.matrix-overview th:nth-child(11), .matrix-overview td:nth-child(11),
.matrix-overview th:nth-child(13), .matrix-overview td:nth-child(13),
.matrix-overview th:nth-child(14), .matrix-overview td:nth-child(14) { display: none; }
.matrix-overview { min-width: 980px; }
.detail-row { cursor: default !important; }
.detail-row > td { position: static !important; padding: 20px !important; background: #f3f7fd !important; border-left: 4px solid var(--blue); box-shadow: inset 0 1px 0 #cfdaea, inset 0 -1px 0 #cfdaea; }
.detail-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 13px 24px; margin: 0; }
.detail-grid > div { min-width: 0; }
.detail-grid dt { margin-bottom: 3px; color: #66758b; font-size: .65rem; font-weight: 850; letter-spacing: .07em; text-transform: uppercase; }
.detail-grid dd { margin: 0; color: #243651; font-size: .78rem; }
.detail-close { float: right; margin: 0 0 10px 18px; padding: 5px 9px; border: 1px solid #b8c7dc; border-radius: 6px; color: #294466; background: white; cursor: pointer; }
.is-filtered-out { display: none !important; }

.architecture-figure { margin: 22px 0 28px; padding: 18px; overflow: auto; border: 1px solid var(--line); border-radius: 12px; background: #f7faff; }
.architecture-figure figcaption { margin: 0 0 12px; color: var(--muted); font-size: .75rem; }
.architecture-figure svg { display: block; min-width: 920px; width: 100%; height: auto; }

.footer { display: flex; justify-content: space-between; gap: 20px; padding: 22px 48px; color: #748197; border-top: 1px solid var(--line); background: #f9fbfe; font-size: .72rem; }
.skip-link { position: fixed; z-index: 100; left: 12px; top: -60px; padding: 8px 12px; color: white; background: var(--blue); border-radius: 5px; }
.skip-link:focus { top: 10px; }

@media (max-width: 1050px) {
  .report-nav { display: none; }
  .shell { grid-template-columns: 1fr; width: min(100% - 28px, 1040px); }
  .toc { display: none; }
  .hero, .article { padding-left: 28px; padding-right: 28px; }
  .metrics { grid-template-columns: repeat(2,1fr); padding-left: 28px; padding-right: 28px; }
  .matrix-tools { grid-template-columns: 1fr 1fr; }
  .detail-grid { grid-template-columns: 1fr; }
}

@media print {
  @page { size: landscape; margin: 12mm; }
  body { background: white; font-size: 9pt; }
  .report-bar, .toc, .matrix-tools, .source-link { display: none !important; }
  .shell { display: block; width: 100%; margin: 0; }
  .paper { border: 0; border-radius: 0; box-shadow: none; overflow: visible; }
  .hero { padding: 18px 20px; background: var(--navy) !important; print-color-adjust: exact; }
  .hero h1 { font-size: 24pt; }
  .metrics { padding: 10px 20px; }
  .article { padding: 12px 20px; }
  .table-shell { overflow: visible; break-inside: auto; }
  table { font-size: 6.5pt; }
  th { position: static; }
  tr { break-inside: avoid; }
  .matrix-overview th, .matrix-overview td { display: table-cell !important; }
  .matrix-table { min-width: 0; }
  .matrix-table th:nth-child(1), .matrix-table td:nth-child(1) { position: static; min-width: 0; width: auto; }
  .detail-row { display: none; }
  .footer { padding: 12px 20px; }
}
'@

$script = @'
(() => {
  const article = document.querySelector('.article');
  const toc = document.querySelector('.toc-links');
  const headings = [...article.querySelectorAll('h2, h3')];
  headings.forEach((heading) => {
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    link.className = `depth-${heading.tagName === 'H2' ? 2 : 3}`;
    toc.append(link);
  });

  const tocLinks = [...toc.querySelectorAll('a')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).at(-1);
      if (!visible) return;
      tocLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${visible.target.id}`));
    }, { rootMargin: '-80px 0px -72% 0px', threshold: 0 });
    headings.forEach((heading) => observer.observe(heading));
  }

  article.querySelectorAll('a[href$=".md"], a[href*=".md#"]').forEach((link) => {
    link.setAttribute('href', link.getAttribute('href').replace('.md', '.html'));
  });

  article.querySelectorAll('table').forEach((table) => {
    const shell = document.createElement('div');
    shell.className = 'table-shell';
    const headerCount = table.querySelectorAll('thead th').length;
    if (headerCount > 6) shell.classList.add('wide');
    table.parentNode.insertBefore(shell, table);
    shell.append(table);
  });

  const badgeMap = {
    Complete: 'status-complete', Partial: 'status-partial', Missing: 'status-missing',
    Divergent: 'status-divergent', Unverified: 'status-unverified',
    P0: 'priority-p0', P1: 'priority-p1', P2: 'priority-p2', P3: 'priority-p3',
    Pass: 'result-pass', Fail: 'result-fail', 'Pass with warnings': 'result-warn'
  };
  document.querySelectorAll('td').forEach((cell) => {
    const value = cell.textContent.trim().replace(/\*+/g, '');
    if (badgeMap[value]) {
      const badge = document.createElement('span');
      badge.className = `badge ${badgeMap[value]}`;
      badge.textContent = value;
      cell.replaceChildren(badge);
    }
  });

  const matrixTables = [...article.querySelectorAll('table')].filter((table) => {
    const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    return headers.length >= 14 && headers[0] === 'ID' && headers.includes('Status') && headers.includes('Priority');
  });
  if (matrixTables.length) setupMatrix(matrixTables);

  function setupMatrix(tables) {
    const rows = tables.flatMap((table) => {
      table.classList.add('matrix-table', 'matrix-overview');
      const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
      return [...table.querySelectorAll('tbody tr')].map((row) => {
        const cells = [...row.cells];
        const status = cells[5].textContent.trim();
        const priority = cells[9].textContent.trim();
        row.dataset.status = status;
        row.dataset.priority = priority;
        row.dataset.search = row.textContent.toLocaleLowerCase();
        row.classList.add(`row-${status.toLocaleLowerCase()}`);
        row.tabIndex = 0;
        row.setAttribute('role', 'button');
        row.setAttribute('aria-expanded', 'false');
        row.setAttribute('aria-label', `${cells[0].textContent.trim()}: ${cells[2].textContent.trim()}. Open details.`);
        cells.forEach((cell, index) => cell.dataset.label = headers[index]);
        row.addEventListener('click', (event) => {
          if (event.target.closest('a, button')) return;
          toggleDetails(row, headers);
        });
        row.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggleDetails(row, headers);
          }
        });
        return row;
      });
    });

    const tools = document.createElement('div');
    tools.className = 'matrix-tools';
    tools.setAttribute('aria-label', 'Matrix filters');
    tools.innerHTML = `
      <input id="matrix-search" type="search" placeholder="Search ID, capability, evidence, or notes…" aria-label="Search matrix">
      <select id="status-filter" aria-label="Filter by parity status"><option value="">All statuses</option>${['Complete','Partial','Missing','Divergent','Unverified'].map(v => `<option>${v}</option>`).join('')}</select>
      <select id="priority-filter" aria-label="Filter by priority"><option value="">All priorities</option>${['P1','P2','P3'].map(v => `<option>${v}</option>`).join('')}</select>
      <div class="view-toggle" aria-label="Matrix view">
        <button type="button" class="active" data-view="overview" aria-pressed="true">Overview</button>
        <button type="button" data-view="full" aria-pressed="false">All fields</button>
      </div>
      <div class="matrix-count" aria-live="polite"></div>`;
    matrixTables[0].closest('.table-shell').before(tools);

    const search = tools.querySelector('#matrix-search');
    const status = tools.querySelector('#status-filter');
    const priority = tools.querySelector('#priority-filter');
    const count = tools.querySelector('.matrix-count');
    const applyFilters = () => {
      closeDetails();
      const query = search.value.trim().toLocaleLowerCase();
      let shown = 0;
      rows.forEach((row) => {
        const show = (!query || row.dataset.search.includes(query)) &&
          (!status.value || row.dataset.status === status.value) &&
          (!priority.value || row.dataset.priority === priority.value);
        row.classList.toggle('is-filtered-out', !show);
        if (show) shown++;
      });
      tables.forEach((table) => {
        const visibleInGroup = [...table.querySelectorAll('tbody tr[role="button"]')]
          .some((row) => !row.classList.contains('is-filtered-out'));
        const shell = table.closest('.table-shell');
        shell.classList.toggle('is-filtered-out', !visibleInGroup);
        let heading = shell.previousElementSibling;
        while (heading && heading.tagName !== 'H2') heading = heading.previousElementSibling;
        heading?.classList.toggle('is-filtered-out', !visibleInGroup);
      });
      count.textContent = `Showing ${shown} of ${rows.length} planning items. Select a row for all evidence and acceptance details.`;
    };
    [search, status, priority].forEach((control) => control.addEventListener('input', applyFilters));
    tools.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
      const overview = button.dataset.view === 'overview';
      matrixTables.forEach((table) => table.classList.toggle('matrix-overview', overview));
      tools.querySelectorAll('[data-view]').forEach((candidate) => {
        const active = candidate === button;
        candidate.classList.toggle('active', active);
        candidate.setAttribute('aria-pressed', String(active));
      });
    }));
    applyFilters();
  }

  function closeDetails() {
    const open = document.querySelector('.detail-row');
    if (!open) return;
    open.previousElementSibling?.setAttribute('aria-expanded', 'false');
    open.remove();
  }

  function toggleDetails(row, headers) {
    const wasOpen = row.getAttribute('aria-expanded') === 'true';
    closeDetails();
    if (wasOpen) return;
    const detail = document.createElement('tr');
    detail.className = 'detail-row';
    const cell = document.createElement('td');
    cell.colSpan = row.cells.length;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'detail-close';
    close.textContent = 'Close details';
    close.addEventListener('click', (event) => { event.stopPropagation(); closeDetails(); row.focus(); });
    cell.append(close);
    const list = document.createElement('dl');
    list.className = 'detail-grid';
    [...row.cells].forEach((source, index) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = headers[index];
      const definition = document.createElement('dd');
      [...source.childNodes].forEach((node) => definition.append(node.cloneNode(true)));
      group.append(term, definition);
      list.append(group);
    });
    cell.append(list);
    detail.append(cell);
    row.after(detail);
    row.setAttribute('aria-expanded', 'true');
  }
})();
'@

$architectureFigure = @'
<figure class="architecture-figure" aria-labelledby="architecture-caption">
  <figcaption id="architecture-caption"><strong>Runtime architecture.</strong> Browser UI commands flow to Servatrice through Sockatrice; protocol events return through Datatrice into Redux. Persistent browser state remains separate.</figcaption>
  <svg viewBox="0 0 1160 460" role="img" aria-label="Webatrice runtime architecture diagram">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#52719f"/></marker>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#243a5c" flood-opacity=".13"/></filter>
      <style>
        .box{fill:#fff;stroke:#aabbd2;stroke-width:1.5;rx:9;filter:url(#soft)}
        .ui{fill:#e7f0ff;stroke:#4d7fd1}.server{fill:#e0f5e9;stroke:#2d9164}.store{fill:#fff0d1;stroke:#c38220}.persist{fill:#f0e9fb;stroke:#8062ae}
        .label{font:700 15px Inter,Segoe UI,sans-serif;fill:#1b2c47;text-anchor:middle}.sub{font:12px Inter,Segoe UI,sans-serif;fill:#5f6f86;text-anchor:middle}
        .edge{fill:none;stroke:#52719f;stroke-width:2;marker-end:url(#arrow)}.edge2{fill:none;stroke:#8062ae;stroke-width:2;marker-start:url(#arrow);marker-end:url(#arrow)}
        .edge-label{font:11px Inter,Segoe UI,sans-serif;fill:#52657f;text-anchor:middle}
      </style>
    </defs>
    <rect class="box ui" x="24" y="174" width="170" height="74"/><text class="label" x="109" y="205">React UI</text><text class="sub" x="109" y="225">routes · hooks · components</text>
    <rect class="box" x="245" y="174" width="158" height="74"/><text class="label" x="324" y="205">WebClient</text><text class="sub" x="324" y="225">Sockatrice singleton</text>
    <rect class="box" x="454" y="82" width="158" height="68"/><text class="label" x="533" y="111">Commands</text><text class="sub" x="533" y="130">protobuf builders</text>
    <rect class="box" x="454" y="177" width="158" height="68"/><text class="label" x="533" y="206">ProtobufService</text><text class="sub" x="533" y="225">cmdId correlation</text>
    <rect class="box" x="454" y="274" width="158" height="68"/><text class="label" x="533" y="303">Event registry</text><text class="sub" x="533" y="322">extension dispatch</text>
    <rect class="box" x="664" y="177" width="158" height="68"/><text class="label" x="743" y="206">WebSocketService</text><text class="sub" x="743" y="225">binary ws / wss</text>
    <rect class="box server" x="874" y="177" width="158" height="68"/><text class="label" x="953" y="206">Servatrice</text><text class="sub" x="953" y="225">Cockatrice server</text>
    <rect class="box" x="664" y="294" width="158" height="68"/><text class="label" x="743" y="323">Datatrice</text><text class="sub" x="743" y="342">response implementations</text>
    <rect class="box store" x="874" y="294" width="158" height="68"/><text class="label" x="953" y="323">Redux</text><text class="sub" x="953" y="342">server · rooms · games</text>
    <rect class="box persist" x="48" y="326" width="150" height="62"/><text class="label" x="123" y="353">IndexedDB</text><text class="sub" x="123" y="372">Dexie DTO services</text>
    <rect class="box persist" x="245" y="326" width="150" height="62"/><text class="label" x="320" y="353">localStorage</text><text class="sub" x="320" y="372">tabs · last route</text>
    <path class="edge" d="M194 201 H245"/><text class="edge-label" x="219" y="189">request</text>
    <path class="edge" d="M403 201 C430 201 429 116 454 116"/>
    <path class="edge" d="M533 150 V177"/>
    <path class="edge" d="M612 211 H664"/>
    <path class="edge2" d="M822 211 H874"/><text class="edge-label" x="848" y="198">protobuf</text>
    <path class="edge" d="M743 245 C743 263 612 264 612 308"/>
    <path class="edge" d="M612 308 H664"/>
    <path class="edge" d="M822 328 H874"/>
    <path class="edge" d="M953 294 C953 269 109 285 109 248"/><text class="edge-label" x="883" y="274">selectors</text>
    <path class="edge2" d="M109 248 V326"/>
    <path class="edge2" d="M154 248 C154 290 320 282 320 326"/>
  </svg>
</figure>
'@

New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null

foreach ($report in $reports) {
    $sourcePath = Join-Path $PSScriptRoot $report.File
    if (-not (Test-Path -LiteralPath $sourcePath)) {
        throw "Missing source document: $sourcePath"
    }

    $markdown = Get-Content -LiteralPath $sourcePath -Raw
    $converted = ($markdown | ConvertFrom-Markdown).Html
    $titleMatch = [regex]::Match($converted, '<h1[^>]*>(.*?)</h1>')
    if (-not $titleMatch.Success) { throw "No H1 found in $sourcePath" }
    $title = [System.Net.WebUtility]::HtmlDecode(($titleMatch.Groups[1].Value -replace '<[^>]+>', ''))
    $converted = $converted -replace '\.md(?=(?:#[^\"]*)?\")', '.html'
    $converted = [regex]::Replace($converted, '<pre class="mermaid">.*?</pre>', $architectureFigure, [System.Text.RegularExpressions.RegexOptions]::Singleline)

    $metricHtml = ($report.Metrics | ForEach-Object {
        '<div class="metric {0}"><span class="metric-value">{1}</span><span class="metric-label">{2}</span></div>' -f $_[2], $_[0], $_[1]
    }) -join "`n"

    $baseName = [System.IO.Path]::GetFileNameWithoutExtension($report.File)
    $navigation = ($reports | ForEach-Object {
        $navBase = [System.IO.Path]::GetFileNameWithoutExtension($_.File)
        $current = if ($navBase -eq $baseName) { ' aria-current="page"' } else { '' }
        '<a href="{0}.html"{1}>{2}</a>' -f $navBase, $current, $_.Label
    }) -join "`n"

    $html = @"
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="$($report.Description)">
  <title>$title · Webatrice audit</title>
  <style>$style</style>
</head>
<body data-report="$baseName">
  <a class="skip-link" href="#report-content">Skip to report</a>
  <header class="report-bar">
    <a class="brand" href="current-state.html"><span class="brand-mark">W</span><span class="brand-copy"><strong>Webatrice audit</strong><span>Point-in-time engineering report</span></span></a>
    <nav class="report-nav" aria-label="Audit reports">$navigation</nav>
    <a class="source-link" href="../$($report.File)">Markdown source</a>
  </header>
  <div class="shell">
    <aside class="toc" aria-label="On this page"><p class="toc-title">On this page</p><nav class="toc-links"></nav></aside>
    <main class="paper" id="report-content">
      <header class="hero">
        <p class="eyebrow">$($report.Label)</p>
        <h1>$title</h1>
        <p class="hero-description">$($report.Description)</p>
        <div class="hero-meta"><span>Audit date <strong>24 August 2026</strong></span><span>Webatrice <strong>cfdf276</strong></span><span>Cockatrice / Servatrice <strong>a571a9a</strong></span></div>
      </header>
      <section class="metrics" aria-label="Report highlights">$metricHtml</section>
      <article class="article">$converted</article>
      <footer class="footer"><span>Generated from <a href="../$($report.File)">$($report.File)</a></span><span>Audited 24 August 2026 · self-contained · print-ready</span></footer>
    </main>
  </div>
  <script>$script</script>
</body>
</html>
"@

    $outputPath = Join-Path $OutputDirectory "$baseName.html"
    [System.IO.File]::WriteAllText($outputPath, $html, [System.Text.UTF8Encoding]::new($false))
    Write-Host "Generated $outputPath"
}
