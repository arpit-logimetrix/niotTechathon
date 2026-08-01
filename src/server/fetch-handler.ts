/** Shared handler shape for every /api/* route (see src/server/api.ts). */
export type FetchHandler = (request: Request) => Response | Promise<Response>;
