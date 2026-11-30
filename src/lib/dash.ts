import { dashOrigin } from './dash-origin.mjs';

export const DASH_URL: string = dashOrigin(process.env.NEXT_PUBLIC_DASH_URL);
