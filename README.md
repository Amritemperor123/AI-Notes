# AI Notes Workspace

A lightweight, collaborative, AI-powered notes workspace built with React, Express, and SQLite.

## Features

- **Notes Management:** Create, edit, and archive notes with auto-save.
- **Organization:** Tag notes for easy filtering and discovery.
- **AI Integration:** Generate summaries and extract action items using LM Studio.
- **Search & Filtering:** Responsive search by keyword or tag.
- **Public Sharing:** Generate unique public links for notes.
- **Productivity Insights:** Dashboard with usage stats and activity summary.
- **Markdown Support:** Preview notes in Markdown format.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Lucide Icons.
- **Backend:** Node.js, Express, better-sqlite3, JWT, Bcrypt.
- **Database:** SQLite.
- **AI:** LM Studio API (Local Inference).

## Prerequisites

- Node.js (v18+)
- LM Studio (running a local model at `http://localhost:1234/v1`)

## Setup Instructions

### 1. Clone the repository
```bash
git clone <repo-url>
cd ai-notes
```

### 2. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file in the `server` directory:
```env
PORT=5000
JWT_SECRET=your_jwt_secret
LM_STUDIO_API=http://localhost:1234/v1
```
Start the backend:
```bash
node index.js
```

### 3. Frontend Setup
```bash
cd ../client
npm install
```
Start the frontend:
```bash
npm run dev
```

## AI Integration Details

The application attempts to connect to LM Studio at the endpoint specified in the `.env`. If the service is offline, it gracefully falls back to mock data to ensure the UI remains functional.

Expected AI Response Format:
```json
{
  "summary": "...",
  "action_items": ["...", "..."],
  "suggested_title": "..."
}
```

## Database Schema

- `users`: User accounts and authentication.
- `notes`: Content, AI results, and visibility settings.
- `tags`: Unique tags for organization.
- `note_tags`: Many-to-many relationship between notes and tags.
- `ai_usage`: Tracking for productivity insights.

## Testing

1.  **Authentication:** Sign up a new user and log in.
2.  **Notes:** Create a note, add tags, and watch it auto-save.
3.  **AI:** Click "AI Enhance" on a note with content.
4.  **Sharing:** Toggle share on a note and visit the generated public link.
5.  **Insights:** Check the home dashboard for updated stats.
