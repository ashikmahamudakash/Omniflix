#!/usr/bin/env node
/**
 * Generate sitemap.xml from pre-rendered pages in /pages/
 * Run with: node generate-sitemap.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const PAGES_DIR = path.join(process.cwd(), 'pages');
const OUTPUT_FILE = path.join(process.cwd(), 'public', 'sitemap.xml');
const BASE_URL = 'https://hdmovie2facts.com';

const ROUTE_MAPPING = [
  { path: '/', file: 'index.html', priority: '1.0', changefreq: 'daily', inRoot: true },
  { path: '/movies', file: 'movies.html', priority: '0.9', changefreq: 'daily' },
  { path: '/tv', file: 'tv.html', priority: '0.9', changefreq: 'daily' },
  { path: '/anime', file: 'anime.html', priority: '0.9', changefreq: 'daily' },
  { path: '/anime/top', file: 'anime-top.html', priority: '0.9', changefreq: 'daily' },
  { path: '/anime/seasonal', file: 'anime-seasonal.html', priority: '0.9', changefreq: 'daily' },
  { path: '/anime/upcoming', file: 'anime-upcoming.html', priority: '0.9', changefreq: 'daily' },
  { path: '/anime/movies', file: 'anime-movies.html', priority: '0.9', changefreq: 'daily' },
  { path: '/live-tv', file: 'live-tv.html', priority: '0.8', changefreq: 'weekly' },
  { path: '/genres', file: 'genres.html', priority: '0.7', changefreq: 'weekly' },
  { path: '/studios', file: 'studios.html', priority: '0.7', changefreq: 'weekly' },
  { path: '/languages', file: 'languages.html', priority: '0.6', changefreq: 'monthly' },
  { path: '/my-list', file: 'my-list.html', priority: '0.5', changefreq: 'monthly' },
  { path: '/more', file: 'more.html', priority: '0.5', changefreq: 'monthly' },
];

const LANGUAGES = [
  'en', 'es', 'hi', 'bn', 'ja', 'ko',
];

async function generateSitemap() {
  const pages = [];

  // 1. Static routes with pre-rendered files
  for (const route of ROUTE_MAPPING) {
    const filePath = route.inRoot 
      ? path.join(process.cwd(), route.file)
      : path.join(PAGES_DIR, route.file);
    
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      pages.push({
        url: `${BASE_URL}${route.path}`,
        lastmod: stat.mtime.toISOString().split('T')[0],
        changefreq: route.changefreq,
        priority: route.priority
      });
    }
  }

  // 2. Language pages
  for (const lang of LANGUAGES) {
    const filePath = path.join(PAGES_DIR, `${lang}.html`);
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      pages.push({
        url: `${BASE_URL}/${lang}`,
        lastmod: stat.mtime.toISOString().split('T')[0],
        changefreq: 'monthly',
        priority: '0.5'
      });
    }
  }

  // 3. CMS pages from /pages/ directory
  if (fs.existsSync(PAGES_DIR)) {
    const files = fs.readdirSync(PAGES_DIR);
    for (const file of files) {
      if (!file.endsWith('.html')) continue;
      
      // Skip files already covered above
      const knownFiles = ROUTE_MAPPING.map(r => r.file).concat(LANGUAGES.map(l => `${l}.html`));
      if (knownFiles.includes(file)) continue;
      
      // Skip static content pages
      const staticPages = ['contact-us.html', 'help-center.html', 'terms-of-use.html', 'privacy-policy.html', 'request-content.html'];
      if (staticPages.includes(file)) continue;
      
      const filePath = path.join(PAGES_DIR, file);
      const stat = fs.statSync(filePath);
      
      // Extract slug from filename
      let slug = file.replace('.html', '');
      
      // Check if it's a movie/TV detail page (numeric ID)
      if (/^\d+$/.test(slug)) {
        // We don't know if it's movie or TV, include both canonical URLs
        pages.push({
          url: `${BASE_URL}/movie/${slug}`,
          lastmod: stat.mtime.toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: '0.8'
        });
        pages.push({
          url: `${BASE_URL}/tv/${slug}`,
          lastmod: stat.mtime.toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: '0.8'
        });
        continue;
      }
      
      // Check if it's an anime page (anime-{malId}.html)
      const animeMatch = /^anime-(\d+)$/.exec(slug);
      if (animeMatch) {
        const malId = match[1];
        pages.push({
          url: `${BASE_URL}/anime/${malId}`,
          lastmod: stat.mtime.toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: '0.8'
        });
        continue;
      }
      
      // Studio pages (studio-{slug}.html)
      if (slug.startsWith('studio-')) {
        const studioSlug = slug.replace('studio-', '');
        pages.push({
          url: `${BASE_URL}/studio/${studioSlug}`,
          lastmod: new Date().toISOString().split('T')[0],
          changefreq: 'weekly',
          priority: '0.7'
        });
        continue;
      }
      
      // Generic page route
      pages.push({
        url: `${BASE_URL}/page/${slug}`,
        lastmod: stat.mtime.toISOString().split('T')[0],
        changefreq: 'monthly',
        priority: '0.6'
      });
    }
  }

  // 4. Generate XML
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" 
`;
  xml += `       xmlns:xhtml="http://www.w3.org/1999/xhtml">
`;
  
  for (const page of pages) {
    xml += `  <url>
`;
    xml += `    <loc>${page.url}</loc>
`;
    xml += `    <lastmod>${page.lastmod}</lastmod>
`;
    xml += `    <changefreq>${page.changefreq}</changefreq>
`;
    xml += `    <priority>${page.priority}</priority>
`;
    xml += `  </url>
`;
  }
  
  xml += `</urlset>`;

  // Ensure public directory exists
  const publicDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_FILE, xml, 'utf8');
  console.log(`[sitemap] Generated ${pages.length} URLs in ${OUTPUT_FILE}`);
}

generateSitemap().catch(err => {
  console.error('[sitemap] Error:', err);
  process.exit(1);
});