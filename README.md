# Universal Downloader

Universal Downloader is a local-first Expo SDK 58 app for Android and iOS. Paste a file URL to save it, inspect a supported video page to choose a format, or use the built-in browser to find HTML5 media. Saved files remain available from the Library when offline.

## Run the app

From the project root, run `npm ci` and `npx expo start`. Install the development client on the device when using a custom native build. To build an Android development APK, run `npx eas-cli@latest build --profile development --platform android` and then `npx expo start --dev-client`. The preview profile builds an internal APK and production builds an Android App Bundle. iOS builds use `--platform ios` and require Apple signing. Native projects are generated from `app.json`.

### Enable yt-dlp download options

1. Install Node.js with npm on the API host. Install the official yt-dlp executable on its PATH, place the Windows release at `backend/bin/yt-dlp.exe`, or set `YT_DLP_PATH` in `backend/.env` to the executable’s absolute path. The Windows binary is ignored by Git. Run `yt-dlp --version` (or use its full path) to check the installation. Keep it current as providers change. The server enables Node as the JavaScript runtime. [Upstream installation guide](https://github.com/yt-dlp/yt-dlp#installation)
2. In `backend/`, copy `.env.example` to `.env`, run `npm ci`, then `npm run dev`. For a compiled server run `npm run build` followed by `npm start`. The health endpoint is `GET /api/health` on port 4000. Media lookup and streaming work without signing in or starting MySQL.
3. Copy the root `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL` to the API base **including /api**. Android Studio’s emulator can use `http://10.0.2.2:4000/api`. For a phone, use a device-reachable HTTPS API URL. Restart Expo after changing the environment. Variables prefixed with `EXPO_PUBLIC_` are bundled into the client.
4. On Home, submit a YouTube watch, Shorts, live-page or share link, or a public numeric Vimeo video link. You can also open the page in Browser and tap Download. Pick a video or audio option, confirm, then follow the transfer in Downloads. Use content you have permission to save.

The backend lists single-file HTTP(S) formats containing audio. Video options include sound. Availability and resolution depend on what the provider exposes. Live streams, DRM, account cookies, video-only tracks that need merging, and playlist downloads are outside this path. A YouTube thumbnail is a fallback when video lookup fails. The optional `EXPO_PUBLIC_YOUTUBE_API_KEY` enriches fallback metadata, and oEmbed is tried when needed. yt-dlp does not require this key. Other shortcuts open websites in the browser.

## Architecture and flow map

```mermaid
flowchart TD
    Boot["Root layout hydrates local stores"] --> Splash
    Splash -->|First launch| Onboard[Onboarding]
    Onboard --> Home
    Onboard --> Account
    Splash -->|Returning user| Home
    Home -->|Site or search| Browser["Browser and tab state"]
    Home -->|Paste or submit| Inspect["MediaDetectionService"]
    Browser -->|Download on video page| Inspect
    Browser -->|HTML5 media| Sheet["DownloadOptionsSheet"]
    Inspect -->|Direct URL| Probe["HEAD or byte-range probe"]
    Probe --> Sheet
    Inspect -->|YouTube or Vimeo ID| Lookup["Express formats endpoint and yt-dlp"]
    Lookup --> Sheet
    Sheet -->|Confirm format| Queue["DownloadQueueService"]
    Queue --> Transfer["DownloadService"]
    Transfer -->|Direct file| Origin["Origin server"]
    Transfer -->|Selected video format| Stream["Express streams yt-dlp stdout"]
    Transfer --> Disk["App documents / UniversalDownloader"]
    Queue --> DB["SQLite repositories"]
    DB --> Downloads["Downloads and notifications"]
    DB --> Library["Library and players"]
    Account --> Auth["Express authentication"]
    Auth --> MySQL
```

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routing and startup | `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/(tabs)/` | Hydrates settings, tasks, media, bookmarks, history and notifications. Restores an available account session separately. Hosts the theme, stack, tabs, toast and download sheet. |
| Screens | `src/app/` | Home, Browser, Downloads, Library and Settings are tabs. Stack routes cover onboarding, auth, browser tabs/settings, bookmarks, history, notifications, storage, about/privacy, task detail, media categories, players and file info. |
| UI | `src/components/`, `src/theme/`, `src/constants/` | Shared controls, media/file action sheets, theme tokens, offline platform icons, search engines and configuration. |
| State | `src/store/` | Five Zustand stores own app overlays/session, browser tabs/history/bookmarks, tasks, library items and preferences. Open browser tabs and current transfer speeds live in memory. |
| Detection | `src/services/MediaDetectionService.ts`, `MediaMetadataService.ts`, `YtDlpService.ts`, `YouTubeMetadataService.ts` | Resolves typed links, WebView discoveries, remote file headers and backend formats into options the same download sheet can display. |
| Transfers and media | `src/services/DownloadQueueService.ts`, `DownloadService.ts`, `FileStorageService.ts`, `MediaConversionService.ts` | Schedules transfers, writes bytes, allocates filenames and handles local files. Audio extraction needs a separately linked native FFmpeg module. |
| Persistence | `src/database/client.ts`, `src/database/repositories/` | Opens `universal_downloader.db` with WAL. Tables cover downloads, media items, settings, bookmarks, browser history, notifications and favorites. The library reads favorite status from the media row. Media bytes live in the filesystem. |
| Types and helpers | `src/types/`, `src/utils/` | Shared task, media and settings shapes, URL handling, filenames, units, IDs and player routing. |
| Server | `backend/src/index.ts`, `routes/`, `middleware/`, `db/` under `backend/src/` | Express routes, input validation, rate limiting, JWT middleware, MySQL pool/schema and the external yt-dlp process. |
| Tests and build | `src/__tests__/`, `metro.config.js`, `app.json`, `eas.json` | Jest tests, Metro web assets, native plugin configuration and cloud build profiles. |

### Download lifecycle

1. Direct URLs are probed for type, filename, size and range support. Page inspection collects HTML5 sources. Restricted pages can report an explanation. A supported video link instead sends the site and video ID to the backend.
2. The formats endpoint reconstructs a provider URL and asks yt-dlp for JSON. The app turns each result into a selectable option pointing to the API’s stream endpoint. At download time, yt-dlp resolves the selected format again on the same server. Signed CDN URLs and provider headers stay out of persisted mobile tasks.
3. The queue reserves a filename, persists a queued task, then schedules the oldest eligible work up to the configured limit (three by default). Wi-Fi-only mode holds queued work until Wi-Fi is available and pauses active transfers when Wi-Fi is lost. Resume a paused task from Downloads.
4. Direct transfers resume from disk when byte ranges are supported. A server that ignores a range causes a restart from byte zero. yt-dlp streams restart on resume. The mobile queue runs in the app process. On relaunch, interrupted and queued tasks are presented as paused.
5. Completion creates a library item and an in-app notification. A failed transfer can be retried. Library actions include opening video/audio/image viewers, sharing, renaming, favorites, deletion and file information.

### Backend API

| Method and path (base /api) | Use |
| --- | --- |
| GET /health, GET /config/providers | Service health and provider catalog |
| POST /media/formats | JSON lookup, for example `{"site":"vimeo","id":"1084537"}`. Returns title, metadata and format IDs. |
| GET /media/file/:site/:id/:format | Streams a selected format. An unavailable or expired source may require a fresh lookup. |
| POST /auth/register, POST /auth/login, GET /auth/me | Account creation, login and authenticated profile |
| GET or POST /sync/bookmarks, GET or POST /sync/downloads, PUT /sync/settings | Bearer-authenticated metadata endpoints. Automatic mobile sync is not implemented. |

For account and sync endpoints, import `backend/src/db/schema.sql` into MySQL and configure the DB credentials and a random `JWT_SECRET` in `backend/.env`. Existing installations with an ID-only primary key on the sync tables must migrate each to a per-user key before serving sync traffic. Back up the database first.

```sql
ALTER TABLE bookmarks DROP PRIMARY KEY, ADD PRIMARY KEY (user_id, id);
ALTER TABLE download_metadata DROP PRIMARY KEY, ADD PRIMARY KEY (user_id, id);
```

### Platform and verification

Android and iOS provide native WebView browsing, filesystem downloads and playback. Web offers a limited UI and uses SQLite WebAssembly. Serve the static web build over HTTPS or localhost with `Cross-Origin-Embedder-Policy: credentialless` and `Cross-Origin-Opener-Policy: same-origin`. [Expo SDK 58 SQLite web setup](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/#web-setup)

```sh
npx expo lint
npx tsc --noEmit
npm test -- --runInBand
npm --prefix backend run typecheck
npm --prefix backend run build
npx expo-doctor
npx expo export --platform all
```

To check the full mobile flow on a device, start the API, submit a permitted video URL from Home, select a format, wait for completion, then turn off networking and play the file from Library. Test a direct file separately to exercise HTTP range resume.
