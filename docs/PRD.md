# PRD – CampusLost (v1)

> Product Requirements Document written for **humans and coding agents**. Keep it short, specific and testable.
> Commit it as `docs/PRD.md` and update it whenever scope changes.

## 1. Goal
CampusLost helps university students report, search, and resolve lost-and-found items on campus in one structured board instead of scrolling through buried Facebook/Zalo posts.

## 2. Users & roles
| Role | Description | What they can do |
|------|-------------|------------------|
| Guest | Not signed in | View and search/filter all public lost-and-found posts |
| Member | Signed-in student | Create posts, edit/delete/resolve their own posts, leave comments |

## 3. User stories & acceptance criteria
MoSCoW priority: **M**ust / **S**hould / **C**ould / **W**on't.

### US-01 (Must) – Manage Lost & Found Posts (CRUD)
**As a** student, **I want** to create, view, edit, and delete lost-and-found posts, **so that** others can see what I lost or found on campus.

Acceptance criteria (Given / When / Then):
- **Given** I am on the home page, **when** I submit a valid post with title `"Thẻ sinh viên DE191106"`, type `"lost"`, category `"ID Card"`, location `"Thư viện tầng 2"`, **then** the server returns `201` and the post appears at the top of the list and persists after a page reload.
- **Given** I leave the title empty or exceed 100 characters, **when** I submit the form, **then** the API returns `400` with `{ "error": "..." }` and no post is created.
- **Given** an existing post is shown, **when** I edit its location or description and save, **then** the updated values are saved to the database and rendered immediately.
- **Given** an existing post is shown, **when** I click Delete and confirm, **then** the post is removed from the list and from the database (`GET /api/posts/:id` returns `404`).

### US-02 (Must) – Search and Filter Posts
**As a** student looking for an item, **I want** to search by keyword and filter by type (`lost`/`found`) and status (`open`/`resolved`), **so that** I find matching items in seconds.

Acceptance criteria (Given / When / Then):
- **Given** there are both `lost` and `found` posts, **when** I filter by `type=found`, **then** only `found` posts are displayed.
- **Given** a post titled `"Bình nước Lock&Lock"`, **when** I search for `"lock"` (case-insensitive), **then** that post appears in the results within 1 second on localhost.

### US-03 (Must) – Student Authentication & Post Ownership
**As a** student, **I want** to register and sign in so that only I can edit or delete my own posts.

Acceptance criteria (Given / When / Then):
- **Given** a valid email and password (≥ 8 chars), **when** I register, **then** my password is stored as a bcrypt hash and never returned in any API response.
- **Given** User A created Post #1, **when** User B sends `PUT` or `DELETE /api/posts/1`, **then** the server returns `403 Forbidden` and Post #1 remains unchanged.

### US-04 (Must) – Mark Post as Resolved
**As a** post owner, **I want** to mark my post as `resolved` once the item is returned, **so that** other students stop contacting me.

Acceptance criteria (Given / When / Then):
- **Given** my post has status `open`, **when** I click *Mark as Resolved*, **then** its status changes to `resolved` in the database and displays a `Resolved` badge.
- **Given** I toggle *Hide resolved*, **when** the list updates, **then** posts with status `resolved` are hidden.

### US-05 (Must) – Comments on a Post
**As a** student who recognizes an item, **I want** to leave a short comment on a post, **so that** I can coordinate pickup with the poster.

Acceptance criteria (Given / When / Then):
- **Given** I am viewing a post, **when** I submit a non-empty comment (≤ 300 chars), **then** the comment is saved and visible under that post.
- **Given** I submit an empty comment, **when** I click Post Comment, **then** the server returns `400` with `{ "error": "..." }`.

### Should / Could / Won't
- **Should:** Image URL preview on posts.
- **Could:** Email notification when someone comments on your post.
- **Won't (this course):** Real-time chat, AI image matching, mobile native app, admin moderation panel.

## 4. Data model (first version)
| Entity | Key fields | Relations |
|--------|-----------|-----------|
| Post | `id`, `title`, `type` (`lost` \| `found`), `category`, `location`, `description`, `contactInfo`, `status` (`open` \| `resolved`), `createdAt`, `updatedAt` | (US-03 adds `ownerId` → User) |
| User *(US-03)* | `id`, `email`, `passwordHash`, `name`, `createdAt` | 1–n Post, 1–n Comment |
| Comment *(US-05)* | `id`, `postId`, `authorId`, `content`, `createdAt` | n–1 Post, n–1 User |

## 5. Main screens / flow
1. **Home / Feed Screen:** Header, Quick Create/Edit form, Filter bar, Post cards list.
2. **Post Detail & Comments *(US-05)*:** Full item details + comment thread.
3. **Auth Screen *(US-03)*:** Register / Login form.

## 6. Non-functional requirements (measurable)
- Main feed loads 50 posts in < 1 s on localhost.
- Passwords hashed with bcrypt; resource ownership checked on the server (US-03).
- Responsive layout usable on a 375 px wide mobile screen.

## 7. Out of scope
- Real-time messaging / WebSockets.
- File upload to S3/Cloudinary (plain text posts first).
- OAuth / Google SSO login.
- Push notifications or SMS alerts.

## 8. Constraints
- Stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma ORM (SQLite locally, PostgreSQL in Session 9), Zod validation.
- Free-tier hosting only (Vercel + Render + Neon/Supabase).
- Timeline: 9 weeks part-time (team of 5).

## 9. Open questions
- Should resolved posts auto-archive after 30 days? (Decide after MVP checkpoint in Session 6.)
