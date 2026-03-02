# 🏁 Mario Kart Web — Browser Multiplayer Racing

A faithful Mario Kart DS clone playable entirely in the browser.  
**8 characters · 4 circuits · Online multiplayer (up to 8 players)**

---

## 🚀 Quick Start (Local)

```bash
cd mariokartweb
npm install
npm start
# → Open http://localhost:3000
```

---

## 🎮 Controls

| Key | Action |
|-----|--------|
| `↑` / `W` | Accelerate |
| `↓` / `S` | Brake / Reverse |
| `←` / `A` | Steer left |
| `→` / `D` | Steer right |
| `Z` / `Shift` | Drift (hold + steer → mini-turbo) |
| `Space` | Use item |
| `Esc` | Pause |

**Mini-turbo tip:** Hold drift + steer until sparks turn blue → release for super boost!

---

## 👥 Multiplayer

1. Click **Multiplayer** → enter your name → **Create Lobby**
2. Share the **6-digit code** with friends
3. Friends click **Multiplayer** → paste code → **Join**
4. Host selects circuit → everyone clicks **Ready** → race starts!

---

## 📁 Project Structure

```
mariokartweb/
├── server.js            ← Node.js + Socket.io server
├── package.json
└── public/
    ├── index.html
    ├── style.css
    └── js/
        ├── constants.js   ← Game constants & item tables
        ├── audio.js       ← Web Audio synth engine
        ├── characters.js  ← 8 characters + 9 karts
        ├── circuits.js    ← 4 Three.js track builders
        ├── physics.js     ← Kart physics + drift + boost
        ├── kart.js        ← 3D kart model + controller
        ├── items.js       ← Power-up system
        ├── hud.js         ← HUD (minimap, speedometer…)
        ├── network.js     ← Socket.io client
        ├── game.js        ← Main game loop
        └── main.js        ← Menu & UI controller
```

---

## 🌐 GitHub Pages + Railway Deployment

### Option A — GitHub Pages (solo only, no server)
> ⚠️ GitHub Pages only hosts static files. Multiplayer requires a Node server.  
> For solo mode only: push the `public/` folder contents to a `gh-pages` branch.

```bash
git subtree push --prefix public origin gh-pages
```

Open: `https://<username>.github.io/mariokartweb/`

> **Note:** Socket.io won't work on GitHub Pages. The game will auto-detect and disable multiplayer gracefully.

---

### Option B — Railway (full multiplayer)

1. Push your **full repo** (including `server.js`) to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
3. Select your repo
4. Railway auto-detects Node.js → sets start command to `node server.js`
5. Set environment variable: `PORT = 3000` (Railway injects this automatically)
6. Your URL: `https://your-app.up.railway.app`

---

### Option C — Render (free tier)

1. Push repo to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect GitHub repo
4. Build command: `npm install`
5. Start command: `node server.js`
6. Environment: `PORT = 3000`

---

### Option D — Self-hosted VPS

```bash
# On your server
git clone https://github.com/YOUR_USERNAME/mariokartweb.git
cd mariokartweb
npm install
# With PM2 (recommended)
npm install -g pm2
pm2 start server.js --name mariokartweb
pm2 save
```

Optionally set up Nginx as reverse proxy for port 80/443.

---

## 🏆 Characters

| Character | Class | Speed | Accel | Handling |
|-----------|-------|-------|-------|---------|
| Mario | Medium | ★★★★ | ★★★★ | ★★★★ |
| Luigi | Medium | ★★★ | ★★★★★ | ★★★★ |
| Peach | Light | ★★★ | ★★★★★ | ★★★★★ |
| Yoshi | Light | ★★★ | ★★★★★ | ★★★★★ |
| Toad | Light | ★★ | ★★★★★★ | ★★★★★★ |
| Donkey Kong | Heavy | ★★★★★★ | ★★ | ★★ |
| Wario | Heavy | ★★★★★★ | ★★ | ★ |
| Bowser | Heavy | ★★★★★★★ | ★ | ★ |

---

## 🗺️ Circuits

| Circuit | Difficulty | Theme |
|---------|-----------|-------|
| ♾️ Figure-8 Circuit | ⭐ | Classic figure-eight |
| 🌊 Yoshi Falls | ⭐ | Waterfall spiral oval |
| 🏖️ Cheep Cheep Beach | ⭐⭐ | Sandy beach oval |
| 👻 Luigi's Mansion | ⭐⭐⭐ | Haunted square circuit |

---

## 📦 Dependencies

```json
{
  "express": "^4.18.2",
  "socket.io": "^4.7.2"
}
```

Client-side (CDN, no install needed):
- Three.js r134
- Socket.io client (served by the server)
- Google Fonts (Fredoka One, Nunito)

---

## 🧑‍💻 Development

```bash
npm install -g nodemon   # auto-restart on file change
npm run dev              # uses nodemon
```

---

*Made with ❤️ for the love of Mario Kart DS*
