-- courses table
CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  course_code VARCHAR(20) NOT NULL,
  course_title TEXT NOT NULL,
  department VARCHAR(10) NOT NULL,
  units INTEGER,
  term VARCHAR(10) NOT NULL,
  UNIQUE(course_code, term)
);

-- sections table
CREATE TABLE sections (
  id SERIAL PRIMARY KEY,
  course_id INTEGER REFERENCES courses(id),
  section_code VARCHAR(20) NOT NULL,
  room TEXT,
  instructor TEXT,
  ta_ia_gta TEXT,
  quota INTEGER,
  enrolled INTEGER,
  available INTEGER,
  wait INTEGER,
  remarks TEXT
);

-- time_slots table (handles multiple days per section)
CREATE TABLE time_slots (
  id SERIAL PRIMARY KEY,
  section_id INTEGER REFERENCES sections(id),
  day_of_week VARCHAR(10) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL
);

-- Create index for conflict checking
CREATE INDEX idx_timeslots_day_time ON time_slots(day_of_week, start_time, end_time);
