import type { APIRoute } from "astro";
import { blockedCrawlers, robotsTxt } from "../cms/discover/crawlers";
import { production, siteUrl } from "../lib/site-env";

export const GET: APIRoute = async ({ locals }) =>
    new Response(
        production ? robotsTxt(await blockedCrawlers(locals.emdash.db), siteUrl) : "User-agent: *\nDisallow: /\n"
    );
