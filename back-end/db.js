const { Pool } = require('pg');

// Database configuration
const pool = new Pool({
  user: process.env.DB_USER || 'your_username',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'hkust_courses',
  password: process.env.DB_PASSWORD || 'your_password',
  port: process.env.DB_PORT || 5432,
});

// Test connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Helper function to query database
async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Function to insert course data
async function insertCourse(courseData) {
  const { courseCode, courseTitle, department, term, units } = courseData;
  
  const result = await query(
    `INSERT INTO courses (course_code, course_title, department, term, units)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (course_code, term) DO UPDATE
     SET course_title = $2, department = $3, units = $5
     RETURNING id`,
    [courseCode, courseTitle, department, term, units]
  );
  
  return result.rows[0].id;
}

// Function to insert section data
async function insertSection(courseId, sectionData) {
  const { sectionCode, room, instructor, taIaGta, quota, enrolled, available, wait, remarks } = sectionData;
  
  const result = await query(
    `INSERT INTO sections (course_id, section_code, room, instructor, ta_ia_gta, quota, enrolled, available, wait, remarks)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [courseId, sectionCode, room, instructor, taIaGta, quota, enrolled, available, wait, remarks]
  );
  
  return result.rows[0].id;
}

// Function to insert time slot
async function insertTimeSlot(sectionId, day, startTime, endTime) {
  await query(
    `INSERT INTO time_slots (section_id, day_of_week, start_time, end_time)
     VALUES ($1, $2, $3, $4)`,
    [sectionId, day, startTime, endTime]
  );
}

// Function to get all courses
async function getAllCourses() {
  const result = await query('SELECT * FROM courses ORDER BY course_code');
  return result.rows;
}

// Function to get course with sections
async function getCourseWithSections(courseCode, term) {
  const courseResult = await query(
    'SELECT * FROM courses WHERE course_code = $1 AND term = $2',
    [courseCode, term]
  );
  
  if (courseResult.rows.length === 0) return null;
  
  const course = courseResult.rows[0];
  
  const sectionsResult = await query(
    'SELECT * FROM sections WHERE course_id = $1',
    [course.id]
  );
  
  course.sections = sectionsResult.rows;
  
  // Get time slots for each section
  for (const section of course.sections) {
    const timeSlotsResult = await query(
      'SELECT * FROM time_slots WHERE section_id = $1',
      [section.id]
    );
    section.timeSlots = timeSlotsResult.rows;
  }
  
  return course;
}

// Function to check conflicts
async function checkConflicts(sectionIds) {
  // Query to find overlapping time slots
  const result = await query(
    `SELECT t1.section_id as section1, t2.section_id as section2
     FROM time_slots t1
     JOIN time_slots t2 ON t1.day_of_week = t2.day_of_week
     WHERE t1.section_id = ANY($1)
       AND t2.section_id = ANY($1)
       AND t1.section_id < t2.section_id
       AND t1.start_time < t2.end_time
       AND t1.end_time > t2.start_time`,
    [sectionIds]
  );
  
  return result.rows;
}

module.exports = {
  query,
  pool,
  insertCourse,
  insertSection,
  insertTimeSlot,
  getAllCourses,
  getCourseWithSections,
  checkConflicts
};
