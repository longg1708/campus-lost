export function validateRequiredEnv(): void {
  const missing: string[] = [];

  if (!process.env.DATABASE_URL) {
    missing.push("DATABASE_URL");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    missing.push("JWT_SECRET (minimum 16 characters)");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}
