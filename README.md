# APRIL prank site

This project is a Vercel-ready prank page with a protected visitor dashboard.

## Routes

- `/` - the prank page
- `/visitors` - the protected visitor dashboard
- `/api/track` - records a page visit
- `/api/visitors` - returns visitor records for the dashboard

## Required Vercel environment variables

Use a Vercel KV or Upstash Redis integration and add one supported pair:

- `KV_REST_API_URL` and `KV_REST_API_TOKEN`
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

Also add:

- `VISITOR_ADMIN_TOKEN` - password used to open `/visitors`

Optional:

- `VISITOR_SITE_KEY` - namespace prefix if you want to reuse one KV store for multiple sites

## How tracking works

- Each browser gets a persistent visitor ID in local storage and a cookie.
- The server stores one unique record per visitor ID.
- Returning visitors update the same record instead of creating a new one.

This gives you one unique visitor per browser/device, not guaranteed real-world identity. Exact person-level identity would require sign-in.

## Deployment

1. Push this folder to GitHub.
2. Import the repo into Vercel.
3. Add the environment variables above.
4. Deploy.
5. Open `/visitors`, enter `VISITOR_ADMIN_TOKEN`, and review your visitors.
