# PROJECT SHERLOCK — Mobile 3D Co-op Detective RPG (₹0 Free Hosting)

A mobile-first, 3D open-world cooperative detective RPG built with Three.js + Supabase Realtime + Vercel.

## 100% Free Mobile-Only Deployment Guide (No PC Needed)

### Step 1: Upload to GitHub (From Mobile Browser)
1. Unzip `project-sherlock-mobile.zip` on your phone.
2. Open [github.com](https://github.com) in Chrome/Safari -> tap **+** -> **New repository** (name it `project-sherlock`).
3. Tap **uploading an existing file** and upload all files (`index.html`, `vercel.json`, `css/`, `js/`, `supabase/`). Commit changes.

### Step 2: Deploy on Vercel (₹0)
1. Open [vercel.com](https://vercel.com) -> Sign in with GitHub.
2. Tap **Add New Project** -> Import `project-sherlock`.
3. Leave all settings as default (Framework: Other) and tap **Deploy**.
4. In ~30 seconds, you get your live HTTPS game URL (e.g., `https://project-sherlock.vercel.app`)!

### Step 3: Enable Free 2-Player Online Multiplayer & Cloud Save (Supabase ₹0)
1. Open [supabase.com](https://supabase.com) -> Create a free project (no credit card needed).
2. Open **SQL Editor** in Supabase, paste the contents of `supabase/schema.sql`, and tap **Run**.
3. Go to **Project Settings -> API** and copy your **Project URL** and **anon public key**.
4. Open your Vercel game link on both phones -> tap **Free 2-Player Online Setup** -> paste the URL & Key -> tap **Save Cloud Keys**.
5. Player 1 enters a Room Code (e.g., `CASE409`) and taps **Create / Resume**. Player 2 enters the same code and taps **Join Partner**. Both can leave anytime and resume from the exact same chapter, evidence, and chat!

## Mobile Controls
- **Left Thumb Joystick:** Walk or Drive car (accelerate/brake/steer).
- **Right Screen Drag:** Look around (360° camera).
- **Cam Button:** Switch between First-Person and Third-Person camera.
- **Car Button:** Enter/Exit the two independent Detective Sedans.
- **SHARE MY STATUS:** One-tap structured detective report sent live to your partner's Chat & Activity Feed.
