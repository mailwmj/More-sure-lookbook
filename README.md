# MORE SURE 默许视觉

A React and Vite photography site with a Chinese-language Lookbook editor. See [使用手册](使用手册.md) for everyday operation, [AI-GUIDE](AI-GUIDE.md) for assisted changes and [AGENTS](AGENTS.md) for the maintenance contract.

## Local preview

Use Node.js 22. Run `npm ci`, then `npm run dev`. Open the printed loopback URL to view the site and append `/admin` to edit. The local sign-in button creates a development session on this device. Only use the development server on a trusted computer. Restart it after changing Worker code or migrations.

Miniflare runs the Worker, D1 and R2 locally. Local data persists in `.wrangler/state`. Set `CMS_EPHEMERAL=1` before starting to use a temporary empty store. The first visit initializes Autumn / Winter 2026. Local edits and uploads stay on this machine. Never publish the local state directory. A new deployment starts with the bundled collection.

## Production VPS

The live site is [moresure.wmj.lol](https://moresure.wmj.lol/). Its [editor](https://moresure.wmj.lol/admin) uses a dedicated username and password. Keep credentials separate from source archives. Sessions expire after 12 hours or a service restart.

Nginx serves the built client from `/var/www/moresure.wmj.lol` and proxies `/api/` and `/media/` to the local Node service. The HTTP configuration declares `limit_req_zone $binary_remote_addr zone=moresure_login:1m rate=6r/m;` and the HTTPS server includes `vps/cms.nginx.conf`. Maintain the existing TLS and certificate renewal settings.

The systemd unit `vps/moresure.service` runs Node 22.24 from `/opt/more-sure-lookbook`. The current release contains `package.json`, `vps/`, `worker/`, `drizzle/`, `src/seed.js` and `src/content.js`. No npm installation is required on the production host. The service reads a salted password hash from `/etc/moresure/account.json`. To rotate credentials, use `createAccount` from `vps/login.mjs` with a new password supplied privately, replace that JSON file with root ownership and read access for group moresure only, and restart the service.

SQLite and uploaded files live in `/var/lib/moresure/site.sqlite` and `/var/lib/moresure/media`. Keep them outside release directories. Before an upgrade, take a consistent SQLite backup and copy the media. Keep the previous frontend and service release for rollback. Run write tests only against isolated storage. Test the public gallery, login, preview and logout after switching.

## Optional Sites hosting

The project targets Sites with a Worker, platform sign-in, D1 binding `DB` and R2 binding `BUCKET`. The repository does not select a target Site. Link the client's intended Site and retain its project ID and audience when publishing. Build with `npm run build`. Deploy the whole `dist` output, including the server module, hidden hosting manifest and ordered SQL migrations. Static hosting alone cannot run the editor or serve the content API.

1. Verify the client's account can access the intended Site. On that Site, open `/admin` and sign in with ChatGPT. Before authorization the page shows the signed-in user's Site-specific ID.
2. Verify the ID with the client. Set the Site runtime variable `CMS_ADMIN_ID` to that exact ID and redeploy with the same Site identity. The Worker denies administrative operations when unset. It relies on identity headers supplied exclusively by Sites. Never expose this Worker directly on a host where visitors can provide those headers.
3. Confirm that only the intended account can edit. Check a draft preview, publish, version restore, backup and anonymous access using a test series. Choose the right homepage and remove the test series from public view before handoff.
4. Transfer ownership of the hosting, domain, source repository and backups to the client. The ZIP is a content export with optimized assets and version records. Keep original photographs separately. There is no bulk ZIP import. Unreferenced uploads remain in storage, so review storage usage over time.

## Visitor checks

- Scroll down from a cover or choose **Explore lookbook**. Use the arrow keys, swipe, or drag to browse.
- Click a cover title or gallery photograph to open its chapter. Select any chapter image for a larger view. Escape closes the viewer or returns to the rail.
- **Studio** introduces the collection and switches between published series. **Index** shows the selected looks. **Sound** is opt-in when a track is present.
- Scroll to the end of a chapter to download its postcard.

## Development

- `src/seed.js` holds the original three chapters and fifteen featured looks. Published edits are stored in D1. The original numbered WebP files in `public` remain part of the website and film. New uploads are processed by the browser and stored in R2.
- `src/motion.js` handles gallery response and spacing. `src/Snow.jsx` handles the seasonal snowfall.
- Run `npm run build` before `npm test` to check the deployed bundle, motion, CMS, access controls and storage. Run `npm run test:browser` for isolated Chrome scenarios covering visitors and editing. Set `CHROME` to the browser executable outside the default macOS location.
- `npm run score` synthesizes music locally. `npm run render` exports the original 32.5 s Winter film using Remotion and the shared React layouts. Both commands regenerate the bundled music. Use an isolated checkout for verification. Set `FFMPEG` to override the included executable.
- The legacy `npm run photos` script requires the original ordered JPEG set in a sibling `pic` directory. It overwrites numbered assets. Reserve it for rebuilding the original film assets.

The photographs and studio identity belong to their respective rights holders.
