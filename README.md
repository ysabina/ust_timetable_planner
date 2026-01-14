# HKUST Timetable Planner

A full-stack web application for planning course timetables at HKUST with automatic conflict detection and an interactive calendar interface.

## Features

- 🔍 Search and browse courses by department
- 📅 Visual weekly timetable calendar
- ⚠️ Automatic time conflict detection
- 💾 Real-time data from HKUST Class Schedule & Quota system
- 📊 Credit tracking

## Tech Stack

**Backend:**
- Node.js + Express
- Cheerio (web scraping)
- Axios

**Frontend:**
- Next.js 15
- TypeScript
- Tailwind CSS
- React

## Project Structure

```hkust-course-scraper/
├── back-end/
│ ├── scraper.js # Scrapes HKUST course data
│ ├── api.js # Express API server
│ ├── schema.sql # Database schema
│ └── courses_2530.json # Scraped course data
└── hkust-timetable-frontend/
├── app/ # Next.js pages
├── components/ # React components
├── lib/ # API client & types
└── hooks/ # Custom React hooks
```


## Installation

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### 1. Clone the Repository

```
bash
git clone https://github.com/ysabina/ust_timetable_planner.git
cd hkust-course-scraper
```
2. Set Up Backend
```
bash
cd back-end
npm install
```
3. Set Up Frontend
```
bash
cd ../hkust-timetable-frontend
npm install
```
#Usage
Step 1: Scrape Course Data

First time only - scrape current course data:

```
bash
cd back-end
node scraper.js
```
This will create ```courses_2530.json``` with all Spring 2025-26 courses. Takes 2-5 minutes.
Step 2: Start the Backend API
```
bash
cd back-end
node api.js
```
You should see:

```
Loaded X courses
API running on http://localhost:3001
```
Keep this terminal running.
Step 3: Start the Frontend

Open a new terminal:
```
bash
cd hkust-timetable-frontend
npm run dev
```
You should see:

```
✓ Ready on http://localhost:3000
```
Step 4: Use the Application

 Open ```http://localhost:3000``` in your browser

 Select a department from the dropdown

 Browse courses and click "Add" to add sections

 View your timetable in the calendar on the right

 Conflicts are highlighted automatically in red

API Endpoints
```
    GET /api/departments - Get all departments

    GET /api/courses/:dept - Get courses by department

    GET /api/search?q=query - Search courses

    POST /api/check-conflicts - Check for time conflicts
```
Development
Update Course Data

To refresh with latest enrollment numbers:
```
bash
cd back-end
node scraper.js
```
Restart the API server after scraping.
Environment Variables

Create .env in frontend (optional):

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```
Troubleshooting
```
"Cannot GET /": Backend API not running. Start with node api.js
```
Port 3000 in use: Kill the process:
```
bash
kill -9 $(lsof -ti:3000)
```
Compilation errors: Delete cache and reinstall:
```
bash
rm -rf .next node_modules
npm install
```
No courses showing: Check backend terminal for errors, ensure ```courses_2530.json``` exists
