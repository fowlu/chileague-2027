# CHiLeague portal source

## Requirements and local startup

Use Node.js 24 or later. From this directory, run:

```text
node portal/build.mjs
node portal/dev.mjs
```

The local address is http://127.0.0.1:5173. Local database and upload files are stored under .local/. The application build and core server use Node.js built-in modules.

## Authentication and deployment

The build produces the unchanged Worker application in dist/server/index.js, a neutral binding description in dist/deployment/bindings.json, and database migrations in dist/deployment/drizzle/. The source binding description is deployment/bindings.json. It documents requirements; it is not an automatic deployment manifest for a hosting service.

Configure a compatible host with a D1-compatible database binding named DB and R2-compatible object storage binding named BUCKET. Preserve the existing database, stored uploads, secrets, and migration history. Removing the previous host-specific manifest changes the deployment process. Do not replace a live deployment until its host has been configured explicitly for this package.

Verified Google sign-in uses the existing server settings: AUTH_MODE=supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and an HTTPS PUBLIC_ORIGIN. ADMIN_EMAIL identifies the site owner. Supply actual configuration through the deployment environment; this package does not include production credentials. Authentication behavior and internal identity headers are unchanged.

## Static frontend packaging

The frontend continues to proxy authenticated operations to a running backend. Its origin is supplied at packaging time rather than embedded in the source. In PowerShell:

```powershell
$env:CHILEAGUE_BACKEND_ORIGIN = 'https://backend.example.com'
node portal/package-event.mjs
```

Replace the example with the real HTTPS backend origin. The script validates this setting before creating an output folder, and rejects missing URLs, non-HTTPS URLs, credentials, paths, queries, and fragments. It prints the generated release folder containing frontend files and proxy rules. The configured backend must be reachable and must implement the existing application API and authentication routes; changing its address alone does not migrate its data or configuration. Do not point the proxy back to the same frontend deployment, which would create a request loop.

The existing static frontend layout and proxy routes are unchanged. A backend migration or new public domain still requires compatible hosting, the existing data and storage, environment settings, and appropriate Google sign-in redirect configuration. Local checks cannot establish that an unconfigured production deployment will work. No live deployment is changed by this package.

## Optional asset helpers

Run npm install to install the declared development dependencies before using portal/export-logo.mjs or portal/make-ethics-form.mjs. These helpers now use standard package imports instead of machine-specific absolute paths. Existing images and documents are included and do not require regeneration.

## Verification

```text
node --test portal/*-test.mjs portal/test.mjs
```

The supplied archive already had two failing test files: research-test.mjs expects an 18 January paper deadline while the current source answers 10 January (tentative); whatsapp-update-test.mjs expects a form URL where the current source supplies a basketball rulebook PDF URL. The cleanup preserves the existing competition content and does not change these decisions.

## Cleanup scope

Incidental runtime paths, an unused legacy sign-out replacement, an unused rulebook text replacement, and the banner generation note were removed. Hosting metadata now uses neutral deployment folders, the former host's project identifier has been removed, and the backend origin is externally configured. The runtime bundle, internal identity headers, competition disclosure policies, event branding, third-party licenses, images, and participant documents are preserved.
