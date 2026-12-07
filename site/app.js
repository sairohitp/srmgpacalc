// Project page: renders manifest.json (written by scripts/build_site.py).
const COLORS = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#663399", SCSS: "#c6538c",
  Python: "#3572A5", C: "#555555", "C++": "#f34b7d", Swift: "#F05138", "Objective-C": "#438eff",
  Shell: "#89e051", Makefile: "#427819", Dockerfile: "#384d54", Astro: "#ff5a03", Java: "#b07219",
  Kotlin: "#A97BFF", SQL: "#e38c00", Ruby: "#701516", "Jupyter Notebook": "#DA5B0B", Go: "#00ADD8",
  Rust: "#dea584", PHP: "#4F5D95", Vue: "#41b883", Svelte: "#ff3e00", Dart: "#00B4AB",
};
const EXT = {
  js: "JavaScript", mjs: "JavaScript", cjs: "JavaScript", jsx: "JavaScript", ts: "TypeScript", tsx: "TypeScript",
  html: "HTML", htm: "HTML", css: "CSS", scss: "SCSS", py: "Python", c: "C", h: "C", cpp: "C++", cc: "C++",
  hpp: "C++", swift: "Swift", m: "Objective-C", mm: "Objective-C", sh: "Shell", astro: "Astro", java: "Java",
  kt: "Kotlin", sql: "SQL", rb: "Ruby", ipynb: "Jupyter Notebook", go: "Go", rs: "Rust", php: "PHP",
  vue: "Vue", svelte: "Svelte", dart: "Dart",
};
const TEXT = /\.(md|txt|json|ya?ml|toml|xml|csv|ini|cfg|gitignore|env\.example|lock)$|(^|\/)(Makefile|Dockerfile|LICENSE)$/i;
const $ = (s) => document.querySelector(s);
let manifest;

function language(path) {
  const name = path.split("/").pop();
  if (name === "Makefile") return "Makefile";
  if (name === "Dockerfile") return "Dockerfile";
  return EXT[name.split(".").pop().toLowerCase()];
}

function esc(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>');
}

// shortcut: covers the Markdown these READMEs use (headings, lists, tables, code, links); swap in a library for full CommonMark.
function markdown(src) {
  const lines = src.replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const code = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
      i++;
    } else if (/^#{1,6}\s/.test(line)) {
      const level = Math.max(2, line.match(/^#+/)[0].length); // the page title is the only h1
      out.push(`<h${level}>${inline(line.replace(/^#+\s*/, ""))}</h${level}>`);
      i++;
    } else if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-+/.test(lines[i + 1] || "")) {
      const row = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
      const head = row(line);
      const body = [];
      for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]); i++) body.push(row(lines[i]));
      out.push(`<table><thead><tr>${head.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${body
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i]); i++) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s/, ""));
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</${tag}>`);
    } else if (line.trim() === "") {
      i++;
    } else {
      const para = [];
      for (; i < lines.length && lines[i].trim() && !/^(#|```|\s*[-*]\s|\s*\d+\.\s|\s*\|)/.test(lines[i]); i++) para.push(lines[i]);
      if (!para.length) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
  }
  return out.join("\n");
}

function size(n) {
  return n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
}

function renderLanguages(files) {
  const totals = {};
  for (const f of files) {
    const lang = language(f.p);
    if (lang) totals[lang] = (totals[lang] || 0) + f.s;
  }
  const sum = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  $("#langbar").innerHTML = rows
    .map(([l, n]) => `<span title="${l}" style="width:${(n / sum) * 100}%;background:${COLORS[l] || "#8b949e"}"></span>`).join("");
  $("#langs").innerHTML = rows
    .map(([l, n]) => `<li><i style="background:${COLORS[l] || "#8b949e"}"></i><b>${l}</b>${((n / sum) * 100).toFixed(1)}%</li>`).join("");
}

function renderTree(filter = "") {
  const q = filter.toLowerCase();
  const shown = manifest.files.filter((f) => f.p.toLowerCase().includes(q));
  $("#count").textContent = `${shown.length} of ${manifest.files.length}`;
  $("#tree").innerHTML = shown.length
    ? shown.map((f) => `<li><button type="button" data-path="${esc(f.p)}"><span class="path">${esc(f.p)}</span><span class="size">${size(f.s)}</span></button></li>`).join("")
    : '<li class="state">No files match this filter.</li>';
}

function showReadme() {
  $("#readme").className = "panel readme";
  $("#readme").innerHTML = manifest.readme ? markdown(manifest.readme) : '<p class="state">This repository has no README yet.</p>';
  document.querySelectorAll("#tree [aria-current]").forEach((b) => b.removeAttribute("aria-current"));
}

async function showFile(path, button) {
  const raw = `https://raw.githubusercontent.com/${manifest.repo}/${manifest.branch}/${path.split("/").map(encodeURIComponent).join("/")}`;
  const panel = $("#readme");
  panel.className = "panel viewer";
  document.querySelectorAll("#tree [aria-current]").forEach((b) => b.removeAttribute("aria-current"));
  button?.setAttribute("aria-current", "true");
  const head = `<div class="viewer-head"><h2>${esc(path)}</h2><button type="button" class="btn" id="back">Back to README</button></div>`;
  if (!language(path) && !TEXT.test(path)) {
    panel.innerHTML = `${head}<p class="state">This file type is not previewed here. <a href="${raw}">Download it from GitHub</a>.</p>`;
    return;
  }
  panel.innerHTML = `${head}<p class="state">Loading ${esc(path)}.</p>`;
  try {
    const res = await fetch(raw);
    if (!res.ok) throw new Error(res.status);
    panel.innerHTML = `${head}<pre><code>${esc(await res.text())}</code></pre>`;
  } catch {
    panel.innerHTML = `${head}<p class="state error">Could not load this file. <a href="${raw}">Open it on GitHub</a>.</p>`;
  }
}

async function main() {
  try {
    const res = await fetch("manifest.json");
    if (!res.ok) throw new Error(res.status);
    manifest = await res.json();
  } catch {
    $("#readme").innerHTML = '<p class="state error">The project manifest is missing. Run <code>make site</code> to build it.</p>';
    return;
  }
  const m = manifest;
  document.title = `${m.title} | sairohitp`;
  document.querySelector('meta[name="description"]').content = m.description;
  if (m.accent) document.documentElement.style.setProperty("--accent", m.accent);
  $("#title").textContent = m.title;
  $("#tagline").textContent = m.description;
  const source = `https://github.com/${m.repo}`;
  $("#actions").innerHTML = (m.app ? `<a class="btn primary" href="${esc(m.app)}">Open the app</a>` : "") +
    `<a class="btn${m.app ? "" : " primary"}" href="${source}">View the source on GitHub</a>`;
  $("#links").innerHTML = `<a href="${source}">Repository</a><a href="${source}/archive/refs/heads/${m.branch}.zip">Download ZIP</a>`;
  renderLanguages(m.files);
  renderTree();
  showReadme();
}

document.addEventListener("click", (e) => {
  const file = e.target.closest("#tree button");
  if (file) showFile(file.dataset.path, file);
  if (e.target.id === "back") showReadme();
});
document.addEventListener("input", (e) => e.target.id === "filter" && renderTree(e.target.value));
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); $("#filter").focus(); }
});

main();
