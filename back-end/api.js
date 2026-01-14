const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;

const app = express();
app.use(cors());
app.use(express.json());

let coursesData = [];

// Load data on startup
async function loadData() {
  try {
    const data = await fs.readFile('courses_2530.json', 'utf8');
    coursesData = JSON.parse(data);
    console.log(`Loaded ${coursesData.length} courses`);
  } catch (error) {
    console.error('Error loading course data:', error);
    process.exit(1);
  }
}

// Get all departments
app.get('/api/departments', (req, res) => {
  const departments = [...new Set(coursesData.map(c => c.department))].sort();
  res.json(departments);
});

// Get all courses
app.get('/api/courses', (req, res) => {
  res.json(coursesData);
});

// Get courses by department
app.get('/api/courses/:dept', (req, res) => {
  const { dept } = req.params;
  const courses = coursesData.filter(c => c.department === dept.toUpperCase());
  res.json(courses);
});

// Search courses
app.get('/api/search', (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  
  const query = q.toLowerCase();
  const results = coursesData.filter(c => 
    c.courseCode.toLowerCase().includes(query) ||
    c.courseTitle.toLowerCase().includes(query)
  );
  res.json(results.slice(0, 50)); // Limit to 50 results
});

// Get specific course details
app.get('/api/course/:code', (req, res) => {
  const { code } = req.params;
  const course = coursesData.find(c => c.courseCode === code);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

// Check time conflicts
app.post('/api/check-conflicts', (req, res) => {
  const { sections } = req.body;
  if (!Array.isArray(sections)) {
    return res.status(400).json({ error: 'sections must be an array' });
  }
  
  const conflicts = [];
  
  for (let i = 0; i < sections.length; i++) {
    for (let j = i + 1; j < sections.length; j++) {
      if (hasConflict(sections[i], sections[j])) {
        conflicts.push({
          section1: sections[i].sectionCode,
          section2: sections[j].sectionCode,
          course1: sections[i].courseCode,
          course2: sections[j].courseCode
        });
      }
    }
  }
  
  res.json({ hasConflicts: conflicts.length > 0, conflicts });
});

function hasConflict(section1, section2) {
  if (!section1.parsedTime || !section2.parsedTime) return false;
  
  const { days: days1, startTime: start1, endTime: end1 } = section1.parsedTime;
  const { days: days2, startTime: start2, endTime: end2 } = section2.parsedTime;
  
  // Check if they share any days
  const sharedDays = days1.filter(day => days2.includes(day));
  if (sharedDays.length === 0) return false;
  
  // Convert times to comparable format
  const start1Min = timeToMinutes(start1);
  const end1Min = timeToMinutes(end1);
  const start2Min = timeToMinutes(start2);
  const end2Min = timeToMinutes(end2);
  
  // Check for time overlap
  return Math.max(start1Min, start2Min) < Math.min(end1Min, end2Min);
}

function timeToMinutes(timeStr) {
  const match = timeStr.match(/(\d+):(\d+)(AM|PM)/);
  if (!match) return 0;
  
  let [, hours, minutes, period] = match;
  hours = parseInt(hours);
  minutes = parseInt(minutes);
  
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
}

const PORT = process.env.PORT || 3001;

loadData().then(() => {
  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
  });
});
