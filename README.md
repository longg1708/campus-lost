# CampusLost – Campus Lost & Found Board

A full-stack web application built by **Team 10 (Nhóm 10)** for Course 4 (*The Modern AI Software Developer*). Students can report, browse, edit, and delete lost-and-found items on campus.

- **GitHub Repository:** https://github.com/longg1708/campus-lost

## Team
| Name | Student ID | Role (Sessions 1–6) | Rotated Role (Sessions 7–10) |
|------|-----------|---------------------|------------------------------|
| Nguyễn Lê Tiểu Long | DE191106 | Product/Spec owner | Tech lead |
| Trần Hồng Quân | DE180166 | Tech lead | Security & DevOps lead |
| Lê Văn Minh Nhật | DE180876 | QA/Test lead | Reviewer |
| Tống Viết Huy | DE180940 | Security & DevOps lead | Product/Spec owner |
| Nguyễn Hoàng Quân | DE180552 | Reviewer | QA/Test lead |

## Tech Stack
- **Frontend:** React 19 + Vite + TypeScript (`client/`)
- **Backend:** Node.js + Express + TypeScript (`server/`)
- **Database:** Prisma ORM + SQLite locally (`server/prisma/schema.prisma`)
- **Validation:** Zod

## Prerequisites
- Node.js **v22+** (LTS) and npm
- Git

## Setup & Run Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/longg1708/campus-lost.git
   cd campus-lost
   ```

2. **Install dependencies (all workspaces)**
   ```bash
   npm install
   ```

3. **Create the local environment file**
   Copy `.env.example` to `server/.env` (or create `server/.env` with):
   ```env
   PORT=3000
   DATABASE_URL="file:./dev.db"
   ```

4. **Initialize the SQLite database**
   ```bash
   cd server
   npx prisma migrate dev --name init
   cd ..
   ```

5. **Start both backend and frontend**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3000/api/posts`

## API Endpoints (US-01)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/posts` | List all posts (newest first) |
| `GET` | `/api/posts/:id` | Get one post by ID |
| `POST` | `/api/posts` | Create a new post (Zod validated) |
| `PUT` | `/api/posts/:id` | Update a post by ID |
| `DELETE` | `/api/posts/:id` | Delete a post by ID |

## Project Docs
- [Problem Statement](docs/problem-statement.md)
- [Product Requirements Document (PRD)](docs/PRD.md)
- [Agent Context (CLAUDE.md)](CLAUDE.md)
- [Agent Automations](docs/automations.md)
- [Security Report](docs/security-report.md)
- [Review Comparison Report](docs/review-comparison.md)
- [Bug Hunt Notes](docs/bug-hunt.md)
- [Production Runbook](docs/runbook.md)
- [Incident Drill Postmortem](docs/postmortem-drill.md)
- [Final Report](docs/final-report.md)
- [Demo Day Slides & Q&A Prep](docs/demo-day-slides.md)

## Production URLs (Session 9)
- **Frontend (Vercel):** https://campus-lost-five.vercel.app
- **Backend (Render):** https://campus-lost-api-wbe3.onrender.com
- **Health check:** https://campus-lost-api-wbe3.onrender.com/health
