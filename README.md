# PIPIT — Mini Social Post Application

A full-stack social feed inspired by the TaskPlanet app's Social page. Users can create an account, publish text and/or image posts, browse a public feed, follow authors, like posts, and comment. Like and comment updates appear instantly in the UI.

## Live links

- Frontend (Vercel): https://mini-social-post-app-green.vercel.app
- Backend (Render): https://mini-social-post-api.onrender.com (health: https://mini-social-post-api.onrender.com/api/health)
- GitHub repository: https://github.com/yashmanjhi80/mini-social-post-app

## Screenshots

| Login | Social feed |
| --- | --- |
| ![Login screen](docs/login-mobile.png) | ![Social feed](docs/feed-mobile.png) |

## Demo account

After running the optional seed script once:

- Email: `demo@example.com`
- Password: `demo123`

## Features

- Signup and login with email + password
- Passwords hashed with bcrypt; sessions use JWT
- Create a post with text, an uploaded image, an image URL, or both
- Neither text nor image is individually mandatory; an empty post is rejected
- Public feed showing every user's posts, newest first
- Username, time, image, like count, and comment count on every post
- Like/unlike with the liker's username saved and shown in a "Liked by" list
- Comments with each commenter's username saved and displayed
- Follow/unfollow authors from the post card
- Instant (optimistic) like, comment, and follow updates with rollback on API errors
- Search by post text, author name, or username
- All Posts / Promotions category toggle
- All Post, For You, Most Liked, and Most Commented feed filters
- Suggested-for-you cards with follow/dismiss actions
- Profile page with earned points, following/followers, rank, and Posts/Liked/Commented tabs
- Comment suggestion chips inspired by the reference post screen
- Efficient server-side pagination (`page` + `limit`) with infinite scroll and a Load More fallback
- Responsive mobile-first layout with bottom navigation, desktop side navigation, and a leader board
- Dark TaskPlanet-inspired theme plus a light theme toggle
- Loading skeletons, empty states, validation, and friendly error messages
- Bonus: authors can delete their own posts

## Tech stack

- **Frontend:** React.js (Vite) + Material UI (MUI)
- **Backend:** Node.js + Express
- **Database:** MongoDB with Mongoose
- **Auth:** JWT + bcrypt password hashing
- **Uploads:** Multer (memory storage, image validation, 2 MB limit)
- **No TailwindCSS**

## Project structure

```text
mini-social-post-app/
├── frontend/                 # React + MUI app (deploy to Vercel)
│   ├── src/
│   │   ├── components/       # AuthPage, PostCard, CreatePostDialog, UserAvatar
│   │   ├── context/          # AuthContext
│   │   └── services/         # API client
│   └── vercel.json
├── backend/                  # Express API (deploy to Render)
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── middleware/       # JWT auth middleware
│   │   ├── models/           # User and Post models
│   │   ├── routes/           # Auth and post routes
│   │   └── utils/            # JWT helpers
│   └── test/                 # API integration tests
└── render.yaml               # Render blueprint for the backend
```

## Database design: exactly two collections

### `users`

```js
{
  name, username, email, passwordHash,
  following: [{ user, username }],
  createdAt, updatedAt
}
```

### `posts`

```js
{
  author, username, text, image,
  likes: [{ user, username, createdAt }],
  comments: [{ user, username, text, createdAt }],
  createdAt, updatedAt
}
```

Likes and comments are embedded in each post, so no extra collections are needed. Uploaded images are stored as data URIs in the post document; this keeps the project to two collections and prevents uploads from disappearing on Render's temporary filesystem. For a larger production app, object storage such as Cloudinary or S3 would be the next step.

## Run locally

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Set these values in `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Optional demo data:

```bash
npm run seed
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

`frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Open `http://localhost:5173`.

## Tests

```bash
cd backend
npm test
```

The integration test uses an in-memory MongoDB instance and verifies registration, login failure, text-only and image-only posts, empty-post validation, pagination, likes, comments, follow, and that only `users` and `posts` collections exist.

## API reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Current user |
| POST | `/api/auth/follow/:username` | Yes | Toggle follow |
| GET | `/api/auth/stats/:username` | Yes | Profile points and activity counts |
| GET | `/api/posts?page=1&limit=10&q=search&sort=liked&category=promotion` | Optional | Paginated, filtered public feed |
| POST | `/api/posts` | Yes | Create post (`text`, `image` file, and/or `imageUrl`) |
| POST | `/api/posts/:id/like` | Yes | Toggle like |
| POST | `/api/posts/:id/comments` | Yes | Add comment |
| DELETE | `/api/posts/:id` | Yes | Delete own post |

## Deployment

### MongoDB Atlas

1. Create a free Atlas cluster.
2. Create a database user.
3. Allow network access from anywhere (`0.0.0.0/0`) for the assignment deployment, or restrict it later.
4. Copy the connection string and use database name `mini_social_post`.

### Backend on Render

1. Create a **Web Service** from this GitHub repository.
2. Root directory: `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Environment variables:
   - `MONGODB_URI` = Atlas connection string
   - `JWT_SECRET` = long random secret
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = the Vercel frontend URL
6. Deploy and open `https://your-api.onrender.com/api/health`.

The included `render.yaml` can also be used as a Render Blueprint.

### Frontend on Vercel

1. Import this GitHub repository into Vercel.
2. Root directory: `frontend`
3. Framework preset: **Vite**
4. Environment variable:
   - `VITE_API_URL` = `https://your-api.onrender.com/api`
5. Deploy.
6. Copy the final Vercel URL into Render's `CLIENT_URL`, then redeploy/restart the backend so CORS allows the frontend.

> Render's free tier can sleep after inactivity, so the first API request after a pause may take a little longer.

## Design notes

PIPIT has its own yellow-and-charcoal brand identity: a geometric pipit bird logo with a hidden "P", a custom yellow filled icon set, dark navy background, points pill, rounded post cards, Boosted label, Diamond/Member chip, Follow button, yellow "Like + Comment to earn +5 Pts" strip, +5 chips beside like/comment counts, a floating create button, and a three-item bottom navigation (Home, Leader Board, Profile). The login screen uses a yellow hero with the PIPIT logo and a dark rounded sheet, and a wing-flapping bird loading animation plays while signing in.
