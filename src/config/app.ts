/// <reference types="vite/client" />

export const APP_ID: string =
  (import.meta.env.VITE_APP_ID as string | undefined)?.trim() ||
  'b5e92369-36d7-4a6c-b80e-ab1e0b05fea9';

export const ADMIN_LINK_ROUTE = `/admin/${APP_ID}`;
