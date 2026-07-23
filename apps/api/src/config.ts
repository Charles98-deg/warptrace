// API runtime config, read from environment (see .env.example).

export interface ApiConfig {
  databaseUrl: string;
  host: string;
  port: number;
}

export function loadConfig(): ApiConfig {
  return {
    databaseUrl:
      process.env.DATABASE_URL ??
      "postgres://warptrace:warptrace@localhost:5432/warptrace",
    host: process.env.API_HOST ?? "0.0.0.0",
    port: Number(process.env.API_PORT ?? 4000),
  };
}
