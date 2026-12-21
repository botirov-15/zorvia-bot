# ZORVIA MUSIC

Telegram music discovery bot + Telegram Mini App.

## Included
- Search tracks by song or artist using the Apple/iTunes Search API.
- Open official Apple Music track pages; the project does not host or redistribute copyrighted songs.
- Save and remove favorites.
- Keep per-user search history.
- Telegram Mini App authentication using Telegram's signed `initData`.
- Optional audio/video recognition through AudD when `AUDD_API_TOKEN` is configured.

## Requirements
- Node.js 20 or newer
- A Telegram bot token from BotFather
- A Supabase project
- Optional: an AudD API token for audio recognition

## 1. Install
```bash
npm install
```

## 2. Environment
Copy `.env.example` to `.env` and fill in:
- `BOT_TOKEN`
- `APP_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- optional `AUDD_API_TOKEN`

Never put the Supabase service-role key in the `public/` folder or a browser variable. Never commit `.env`.

## 3. Database
Open Supabase SQL Editor and run the complete contents of `supabase/schema.sql`.

## 4. Run locally
```bash
npm run dev
```
The server starts on port 3000 by default. Open `http://localhost:3000/health` to check the server.

A Telegram Mini App must be opened from Telegram over HTTPS in production. Set the bot's Mini App URL to your deployed HTTPS URL. For local testing, use a secure tunnel and set `APP_URL` to its HTTPS address.

## 5. Production
```bash
npm run build
npm start
``
Deploy the Node.js server to a host that supports a persistent process and polling. Configure all environment variables in the hosting dashboard.

## Notes and limitations
- Music search uses Apple's public iTunes Search API. Availability and metadata depend on that service.
- Audio recognition is optional and requires a separately configured AudD account/token. Recognition is not guaranteed for every recording.
- Humming/singing recognition is not included in this first implementation.
- Audio/video files are fetched temporarily for recognition and are not stored by this app.
- Favorites and search history are private to the verified Telegram user ID.
- This starter has not been deployed or connected to your Supabase project yet.