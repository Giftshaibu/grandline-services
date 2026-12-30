import type { SitemapConfig } from './sitemap';
export const sitemapConfig: SitemapConfig = {
 origin: "https://services.grandlineautomw.com",
 pages: ["/","/shops","/providers","/products","/list-your-business","/contact"],
 sources: [
 { endpoint: '/services/catalogue', rows: 'items', paths: row => ['/products/' + encodeURIComponent(String(row['slug'])), '/businesses/' + encodeURIComponent(String(row['businessSlug']))] },
 { endpoint: '/shops', rows: 'items', paths: row => ['/shops/' + encodeURIComponent(String(row['slug']))] },
 { endpoint: '/service-providers', rows: 'items', paths: row => ['/providers/' + encodeURIComponent(String(row['slug']))] },
],
};
