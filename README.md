# URL Shortener API

![CI](https://github.com/aarav954/url-shortener-api/actions/workflows/ci.yml/badge.svg)

A REST API that shortens URLs, with user accounts, Redis caching and click analytics.

**Live:** https://url-shortener-api-tish.onrender.com/health

> Hosted on a free plan, so the first request after a while can take about a minute.

## Features

- Short links with optional custom alias and expiry
- Signup and login with hashed passwords and JWT
- Owner-only stats and analytics
- List and delete your own links
- Redis caching for redirects, cleared when a link is deleted
- Input validation, rate limiting, Helmet and CORS
- Jest and Supertest tests run by GitHub Actions

## Tech Stack

Node.js, Express, MongoDB (Mongoose), Redis, Jest, Supertest, GitHub Actions, Render

## Setup

```bash
git clone https://github.com/aarav954/url-shortener-api.git
cd url-shortener-api
npm install
cp .env.example .env
npm start
```

Fill in `.env`:

| Variable | Purpose |
|---|---|
| `PORT` | Server port |
| `BASE_URL` | Prefix for short links |
| `MONGO_URI` | MongoDB connection string |
| `MONGO_URI_TEST` | Separate test database (its data is cleared) |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Secret for signing tokens |

Run the tests with `npm test`.

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Server status |
| POST | `/auth/signup` | No | Create an account |
| POST | `/auth/login` | No | Get a token |
| POST | `/shorten` | Optional | Create a short link |
| GET | `/links` | Yes | List your links |
| DELETE | `/links/:code` | Yes (owner) | Delete your link |
| GET | `/:code` | No | Redirect to the original URL |
| GET | `/stats/:code` | Yes (owner) | Link stats |
| GET | `/analytics/:code` | Yes (owner) | Click analytics |

Send the token as `Authorization: Bearer <token>`.

Example body for `POST /shorten`:

```json
{
  "originalUrl": "https://github.com",
  "customAlias": "gh",
  "expiresInMinutes": 60
}
```

## Design Decisions

- **Redis cache:** popular redirects skip the database lookup.
- **Cache clearing on delete:** a deleted link stops redirecting immediately.
- **Ownership checks:** users can only view or delete their own links.
- **Separate test database:** tests can't wipe real data.
