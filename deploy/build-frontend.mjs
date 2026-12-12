import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.env.FRONTEND_TARGET;
if (target !== "website" && target !== "cms") {
  throw new Error("Set FRONTEND_TARGET to either 'website' or 'cms'.");
}

function requiredHttpsUrl(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Set ${name} in the Vercel project environment.`);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid HTTPS URL.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`${name} must use HTTPS.`);
  }
  return value.replace(/\/+$/, "");
}

function escapeHtmlAttribute(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const apiBaseUrl = requiredHttpsUrl("API_BASE_URL");
const websiteUrl = target === "cms" ? requiredHttpsUrl("WEBSITE_URL") : "/";
const outputDir = path.join(repoRoot, "dist");

async function renderTemplate(relativePath) {
  let html = await readFile(path.join(repoRoot, relativePath), "utf8");
  html = html
    .replace(/{%\s*load\s+static\s*%}/g, "")
    .replace(/{%\s*static\s+['"]([^'"]+)['"]\s*%}/g, "/static/$1");

  const apiAssignment = 'window.API_BASE = "{{ API_BASE }}";';
  if (!html.includes(apiAssignment)) {
    throw new Error(`Expected API_BASE template marker in ${relativePath}.`);
  }
  html = html.replace(apiAssignment, `window.API_BASE = ${JSON.stringify(apiBaseUrl)};`);
  html = html.replace(
    'window.CMS_BASE = "/cms";',
    `window.CMS_BASE = ${JSON.stringify(target === "cms" ? "" : "/cms")};`,
  );
  html = html.replace("{{ WEBSITE_URL }}", escapeHtmlAttribute(websiteUrl));

  if (/{%|{{\s*[^}]+\s*}}/.test(html)) {
    throw new Error(`Unprocessed Django template syntax remains in ${relativePath}.`);
  }
  return html;
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(
  path.join(repoRoot, target, "static", target),
  path.join(outputDir, "static", target),
  { recursive: true },
);

if (target === "website") {
  const html = await renderTemplate("website/templates/website/index.html");
  await writeFile(path.join(outputDir, "index.html"), html);
} else {
  const dashboard = await renderTemplate("cms/templates/cms/dashboard.html");
  const login = await renderTemplate("cms/templates/cms/login.html");
  await mkdir(path.join(outputDir, "login"), { recursive: true });
  await writeFile(path.join(outputDir, "index.html"), dashboard);
  await writeFile(path.join(outputDir, "login", "index.html"), login);
}

console.log(`Built ${target} frontend into dist/.`);
