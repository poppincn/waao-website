import type { APIRoute } from "astro";
import { loadAll } from "../cms/content";
import { llmsTxt } from "../cms/discover/llms";
import { siteUrl } from "../lib/site-env";

export const GET: APIRoute = async ({ locals }) => {
    const items = (await loadAll(locals.emdash)).filter(({ head }) => !head.noindex);
    return new Response(llmsTxt(items, siteUrl), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
