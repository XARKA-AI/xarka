import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { CAREERS_META, JOBS, faqSchema, jobPath, jobPostingSchema } from "../src/content/careers";

/*
 * The site is one index.html whose <head> describes the home page, including a canonical link that points
 * at it, so a crawler opening /careers would be told it is a copy of the home page. After the build this
 * writes dist/careers/index.html and one file per role with their own title, description, canonical link
 * and job data. Vercel serves a real file before the catch-all rewrite in vercel.json.
 *
 * data-rh="true" hands the tags over to react-helmet-async, which then replaces them as the visitor moves
 * between pages instead of adding a second copy.
 */

const SITE_URL = "https://www.xarka.in";

type PageMeta = { path: string; title: string; description: string; structuredData?: object };

const pages: PageMeta[] = [
  { ...CAREERS_META, structuredData: faqSchema },
  ...JOBS.map((job) => ({
    path: jobPath(job),
    title: job.metaTitle,
    description: job.metaDescription,
    structuredData: jobPostingSchema(job, SITE_URL),
  })),
];

const escapeAttribute = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const replaceOnce = (html: string, pattern: RegExp, replacement: string) => {
  const found = html.match(new RegExp(pattern.source, "g"))?.length ?? 0;
  if (found !== 1) throw new Error(`static-page-meta: expected one ${pattern} in index.html, found ${found}`);
  return html.replace(pattern, () => replacement);
};

export const renderPageHtml = (indexHtml: string, page: PageMeta) => {
  const url = `${SITE_URL}${page.path}`;
  const title = escapeAttribute(page.title);
  const description = escapeAttribute(page.description);

  let html = replaceOnce(indexHtml, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = replaceOnce(html, /<link rel="canonical"[^>]*>/, `<link data-rh="true" rel="canonical" href="${url}" />`);
  html = replaceOnce(html, /<meta name="description"[^>]*>/, `<meta data-rh="true" name="description" content="${description}" />`);
  html = replaceOnce(html, /<meta name="robots"[^>]*>/, `<meta data-rh="true" name="robots" content="index, follow" />`);
  html = replaceOnce(html, /<meta property="og:title"[^>]*>/, `<meta data-rh="true" property="og:title" content="${title}" />`);
  html = replaceOnce(html, /<meta property="og:description"[^>]*>/, `<meta data-rh="true" property="og:description" content="${description}" />`);
  html = replaceOnce(html, /<meta property="og:url"[^>]*>/, `<meta data-rh="true" property="og:url" content="${url}" />`);

  if (page.structuredData) {
    const json = JSON.stringify(page.structuredData).replace(/</g, "\\u003c");
    html = replaceOnce(html, /<\/head>/, `<script data-rh="true" type="application/ld+json">${json}</script>\n</head>`);
  }
  return html;
};

export const staticPageMeta = (): Plugin => {
  let outDir = "dist";
  return {
    name: "static-page-meta",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexHtml = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      for (const page of pages) {
        const dir = path.join(outDir, page.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), renderPageHtml(indexHtml, page));
      }
    },
  };
};
