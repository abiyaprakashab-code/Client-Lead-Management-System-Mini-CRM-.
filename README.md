# FUTURE_FS_02 — LeadFlow Client Lead Management System

A full-stack Mini CRM built for the Future Interns Full Stack Web Development Task 2.

## Features
- Admin authentication with hashed passwords and JWT sessions
- Create, read, update, and delete client leads
- Lead details: name, email, phone, company, source, and status
- Status workflow: New, Contacted, Converted
- Notes and dated follow-ups for each lead
- Mark follow-ups as completed
- Dashboard statistics, search, and status filtering
- MongoDB persistence and API validation

## Technology
HTML, CSS, JavaScript, Node.js, Express, MongoDB, Mongoose, bcryptjs, JSON Web Tokens.

## Requirements
- Node.js 18 or later
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Setup
1. Open this folder in VS Code.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env`.
4. Edit `.env` and set your MongoDB connection string, a long random `JWT_SECRET`, and a private admin email/password.
5. Start MongoDB if using a local database.
6. Start the application:
   ```bash
   npm start
   ```
7. Open `http://localhost:5000`.

The first startup creates the admin account using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`. Change the sample password before using the application.

## API overview
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Admin login |
| GET | `/api/leads` | List/search/filter leads |
| POST | `/api/leads` | Create lead |
| PUT | `/api/leads/:id` | Update lead |
| DELETE | `/api/leads/:id` | Delete lead |
| POST | `/api/leads/:id/notes` | Add note |
| POST | `/api/leads/:id/followups` | Add follow-up |
| PATCH | `/api/leads/:id/followups/:followUpId` | Complete follow-up |
| GET | `/api/stats` | Dashboard counts |
| GET | `/api/health` | Health check |

All lead and statistics routes require `Authorization: Bearer <token>`.

## GitHub
Create a public repository named **FUTURE_FS_02** and upload the contents of this folder. Do not upload `.env` or `node_modules`.

## Important
This project is supplied as a ready-to-run starter deliverable. Before submitting, run it locally, test the workflows, take your own screenshots, and replace the sample admin credentials. The app requires a running MongoDB database.
