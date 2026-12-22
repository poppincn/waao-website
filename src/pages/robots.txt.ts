import type { APIRoute } from "astro";
import { production, siteUrl } from "../lib/site-env";

export const GET: APIRoute = () =>
    new Response(
        production
            ? `User-agent: *\nAllow: /\nDisallow: /_emdash/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
            : "User-agent: *\nDisallow: /\n"
    );
