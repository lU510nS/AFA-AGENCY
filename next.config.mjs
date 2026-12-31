export default {
  devIndicators: false,
  agentRules: false,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: { "/api/v1/*": ["./supabase/schema.sql"] },
  experimental: { cpus: 2, agentUpgrade: false },
};
