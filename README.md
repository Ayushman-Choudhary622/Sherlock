# PROJECT SHERLOCK — Mobile 3D Co-op Detective RPG (₹0 Free Hosting)

A mobile-first, bright 3D open-world cooperative detective RPG built with **Three.js**, **Supabase Realtime + PostgreSQL**, and **Vercel**.

## Key Features
- **Bright GTA-Style Island Metropolis (New Veridia)**: Surrounded by animated ocean water, golden beaches, concrete seawall boundaries, lighthouse, drifting 3D clouds, cruising ocean ships, flying airplanes, and 12 distinct districts (Police HQ, Old Railway Archive, Meridian Tower, St. Jude Hospital, Pier 9 Warehouse, Blackwood Estate, City Museum, Sub-Tunnel Gate 4, Veridia High School & Institute, Ironworks Factory, Silverwood Quarry Mine, Central Park & Noir Cafe).
- **Real 3D Web Characters & Crashable Cars**: Streams rigged `Soldier.glb`, `Michelle.glb`, and `ferrari.glb` from CDN with instant fallback, animated walking pedestrians, 8 story NPCs, 5 drivable vehicles, 8 AI traffic cars, and physical car/building/pedestrian collisions.
- **7-Chapter Mystery ("The Meridian Cipher")**: 18 physical clues, 8 suspect/witness interrogations, 6 multi-hint puzzles, Suspect Profiles, Deduction Board (hypotheses + Final Accusation), and "WHAT WE KNOW / WHAT REMAINS UNKNOWN / OUR NEXT LEAD".
- **2-Player Online Multiplayer & Cloud Save**: Create/Resume or Join Room Code across two phones, live partner sync, in-game Chat, and one-tap **STATUS** (`SHARE MY STATUS`) structured report.
- **Mobile-First Controls & Fullscreen**: Left thumbstick, right-side look drag, live circular Minimap, Interactive Zoom/Pan City Map with 3D GPS Waypoint Beacon, and **⛶ Fullscreen** toggle + PWA `manifest.json`.

---

## 100% Free Mobile-Only Deployment Guide (₹0, No PC Needed)

### Step 1: Upload to GitHub (From Mobile Browser)
1. Unzip `project-sherlock-mobile.zip` on your phone.
2. Open [github.com](https://github.com) -> tap **+** -> **New repository** (e.g., `project-sherlock`).
3. Tap **uploading an existing file** and upload everything (`index.html`, `manifest.json`, `vercel.json`, `.env.example`, `css/`, `js/`, `supabase/`). Tap **Commit changes**.

### Step 2: Deploy on Vercel (₹0)
1. Open [vercel.com](https://vercel.com) -> Sign in with GitHub.
2. Tap **Add New Project** -> Import `project-sherlock`.
3. Keep default settings (Framework: Other) and tap **Deploy**.
4. Open your live `https://<your-project>.vercel.app` link on both phones!

### Step 3: Free 2-Player Multiplayer & Persistent Save (Supabase ₹0)
1. Create a free project at [supabase.com](https://supabase.com) (no credit card).
2. Open **SQL Editor**, paste `supabase/schema.sql`, and tap **Run**.
3. Copy **Project URL** and **Publishable / anon key** from **Project Settings -> API**.
4. Open the game on both phones -> **Cloud Sync** -> paste URL & Key -> **Save Keys** (or pre-fill them in `js/config.js` before uploading).

---

## Quick 2-Phone Testing Checklist
- [ ] Phone 1 enters a Room Code (`CASE409`) and taps **Create / Resume**; Phone 2 enters `CASE409` and taps **Join Partner**.
- [ ] Verify both players see each other moving & driving separate cars.
- [ ] Crash a car into a traffic car / parked car / building and verify physical collision & sound.
- [ ] Tap **⛶** (or add to home screen) and verify fullscreen on mobile.
- [ ] Collect a clue, tap **Status** (`SHARE MY STATUS`), and verify Partner receives the full report in **Chat**.
- [ ] Close browser tabs on both phones, reopen with the same Room Code, and verify chapter, clues, hypotheses, and chat restore cleanly.
