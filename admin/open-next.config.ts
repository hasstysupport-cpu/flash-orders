// OpenNext Cloudflare config for the Flash admin panel.
// No incremental cache binding: every panel page is dynamic (it reads the
// Supabase session cookie), so there is nothing to cache across requests and
// no R2/KV bucket is needed for this deploy.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
