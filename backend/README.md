# Astronomy Club Backend — Events & Announcements

Express + MongoDB backend for the Astronomy Club website. It provides event management and a public club-announcement feed. **No admin dashboard or dashboard UI is included.** Admin-only endpoints are protected APIs that can be connected to an interface later if the team chooses to build one.

## Requirements
- Node.js 20 or newer
- MongoDB local instance or MongoDB Atlas database

## Setup

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, then set:
- `MONGODB_URI`
- `JWT_SECRET` (random secret, at least 32 characters)
- `CLIENT_ORIGIN` (frontend origin; comma-separated origins are supported)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (password at least 12 characters)

Create the first admin account:

```bash
npm run seed:admin
```

Start the API:

```bash
npm run dev
```

Default API URL: `http://localhost:5000`
Health check: `GET /api/health`

## Event API

### Public
- `GET /api/events/upcoming` — published events whose end date/time has not passed (includes events currently in progress).
- `GET /api/events/completed` — published events whose end date/time has passed.
- `GET /api/events/:id` — one published event.

### Admin-only (all require `Authorization: Bearer <token>`)
- `GET /api/events/admin/all` — all events, including drafts and cancelled events.
- `POST /api/events` — create a draft event.
- `PUT /api/events/:id` — update event fields.
- `PATCH /api/events/:id/status` — body status: `draft`, `published`, or `cancelled`.
- `DELETE /api/events/:id` — permanently delete an event.

### Event payload
Required fields:

```json
{
  "title": "Stargazing Night",
  "description": "Guided observation of the night sky.",
  "startDate": "2027-01-20T13:30:00.000Z",
  "endDate": "2027-01-20T17:30:00.000Z",
  "venue": "I2IT Campus"
}
```

Optional fields: `category`, `badge`, `imageUrl` (HTTP/HTTPS URL), `capacity` (positive integer or null).
New events are drafts by default and are not visible through public event endpoints until published. Dates should be sent in ISO 8601 format with a timezone.

## Announcement API

Announcements are separate records so the club can publish notices about events without changing the event details. An announcement can optionally link to an event. Supported types: `event`, `registration`, `schedule`, `venue`, `cancellation`, `general`. Announcements can be marked `normal` or `important`, scheduled for a future publication time, and given an expiry time.

### Public
- `GET /api/announcements` — published announcements that are live now and have not expired. Optional `?limit=20` (maximum 50).
- `GET /api/announcements/:id` — one live published announcement.

### Admin-only (all require `Authorization: Bearer <token>`)
- `GET /api/announcements/admin/all` — all announcements, including drafts and archived items.
- `POST /api/announcements` — create an announcement as a draft.
- `PUT /api/announcements/:id` — update announcement details.
- `PATCH /api/announcements/:id/status` — body status: `draft`, `published`, or `archived`.
- `DELETE /api/announcements/:id` — permanently delete an announcement.

### Announcement payload

```json
{
  "title": "Geminids Meteor Shower Campout",
  "message": "Join the Astronomy Club for an overnight meteor-shower observation. Please check the event details before attending.",
  "type": "event",
  "linkedEvent": "EVENT_MONGODB_ID",
  "priority": "important",
  "publishAt": "2026-12-10T12:00:00.000Z",
  "expiresAt": "2026-12-14T00:00:00.000Z"
}
```

Required fields: `title`, `message`. Optional fields: `type`, `linkedEvent` (MongoDB event ID or null), `priority`, `publishAt`, `expiresAt`. If `publishAt` is omitted it defaults to creation time; `expiresAt` is optional. `expiresAt` must be later than `publishAt`. New announcements are drafts and must be explicitly published. Scheduled announcements appear publicly only when their `publishAt` time arrives. Expired, draft, and archived announcements are hidden from the public feed.

## Authentication
- `POST /api/auth/login` — body: `{ "email": "admin@example.com", "password": "..." }`; returns a JWT.
- `GET /api/auth/me` — current admin profile; requires `Authorization: Bearer <token>`.

## Security notes
- Event and announcement mutations and admin-only listings require a valid admin JWT.
- The first admin is created from environment variables using the seed script; no public admin-signup endpoint exists.
- Never commit `.env`, JWT secrets, or admin credentials.
- For production, use HTTPS, a strong unique JWT secret, a restricted `CLIENT_ORIGIN`, and secure MongoDB credentials/network rules.

## Frontend integration status
The existing `src/components/ClubEvents.jsx` contains hardcoded event data and is not currently imported by `src/App.jsx`. The backend does not modify the existing cinematic homepage or add a dashboard. The frontend still needs to call the public event and announcement endpoints and render their results.
