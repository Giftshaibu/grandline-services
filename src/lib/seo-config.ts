import type { SitemapConfig } from './sitemap';
export const sitemapConfig: SitemapConfig = {
 origin: "https://services.grandlineautomw.com",
 pages: ["/","/shops","/providers","/list-your-business","/contact"],
 sources: [
 { endpoint: '/shops', rows: 'items', paths: row => ['/shops/' + encodeURIComponent(String(row['slug']))] },
 { endpoint: '/service-providers', rows: 'items', paths: row => ['/providers/' + encodeURIComponent(String(row['slug']))] },
],
};
