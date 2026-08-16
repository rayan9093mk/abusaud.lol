# Abu Links v4

A modern blue-neon profile link platform inspired by profile/link pages.

## Features
- Custom public profile links: `/username` and `/u/username`
- Owner-only dashboard button on public profiles
- Icon-only square social/link buttons
- Automatic platform detection for Discord, TikTok, YouTube, Instagram, X, Twitch, GitHub, Spotify, Telegram, Snapchat and Roblox
- Blue neon visual theme
- Animated glass card, glow, hover effects and 3D tilt
- MP3 upload and autoplay attempt
- First user interaction retries autoplay if the browser blocks audible autoplay
- Profile views counted once per visitor session per hour, so F5 does not inflate views
- Banner, avatar and customizable bio

## Run
```bash
npm install
npm start
```

Open `http://localhost:3000`.

### Note about autoplay
Modern browsers can block audible autoplay. The site attempts autoplay immediately and retries automatically on the visitor's first interaction (click, touch or key press).

### View counter
Views are deduplicated per session for one hour per profile. A refresh within the hour does not add another view; after one hour, a new visit can count again.


## v5
- Full visual refresh for landing page, dashboard, and profiles.
- Fixed platform-wide blue neon identity (#1687FF); users cannot edit the color.
- Square social buttons with automatic platform icons and premium hover tooltips.
- Responsive creator dashboard with stats, theme lock, uploads, music, and link manager.
