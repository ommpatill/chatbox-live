# ChatBox Live

Real-time chat application built with Next.js (client) and Node/Express + Socket.IO (server).

## Features
- Real-time messaging using Socket.IO
- Rooms (group chat)
- Typing indicator
- Message history (server-store)
- Presence updates
- Lightweight username-based auth

## Tech stack
- Next.js (App Router)
- React
- Socket.IO (client + server)
- Express
- Optional MongoDB

## Getting started

### Run server
```bash
cd server
npm install
npm run dev

Run client

cd client
npm install
# set NEXT_PUBLIC_SOCKET_URL in client/.env.local
npm run dev


Open http://localhost:3000


Deployment

Deploy server to Render/Railway/Heroku (supports websockets).

Deploy client to Vercel. Set NEXT_PUBLIC_SOCKET_URL to the server URL.

Author

Om Patil — https://github.com/ommpatill



