import { dashOrigin } from './dash-origin.mjs';

/** The dashboard origin, fixed at build time (NEXT_PUBLIC_DASH_URL, default https://dash.podu.dev). */
export const DASH_URL: string = dashOrigin(process.env.NEXT_PUBLIC_DASH_URL);
