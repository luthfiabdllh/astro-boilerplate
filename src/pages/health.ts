import type { APIRoute } from 'astro';
import { APP_VERSION } from 'astro:env/server';

// On demand: answers from the running server (Docker HEALTHCHECK, load balancers)
export const prerender = false;

export const GET: APIRoute = () =>
  Response.json(
    { status: 'ok', version: APP_VERSION },
    { headers: { 'Cache-Control': 'no-store' } },
  );
