const axios = require('axios');
const cheerio = require('cheerio');

// Base URL for HKUST course system
const BASE_URL = 'https://w5.ab.ust.hk/wcq/cgi-bin';
const TERM = '2530'; // Spring 2025-26
const fs = require('fs').promises;

// Function to scrape all departments
async function scrapeAllDepartments(departments) {
  const allCourses = [];
  
  for (const dept of departments) {
    console.log(`Scraping ${dept}...`);
    const courses = await scrapeDepartment(dept);
    allCourses.push(...courses);
    
    // Add delay to avoid rate limiting (500ms between requests)
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  return allCourses;
}



// Function to fetch HTML from a URL
async function fetchHTML(url) {
  try {
    const { data } = await axios.get(url);
    return data;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error.message);
    return null;
  }
}
//Helper function to extract the enrollment figures
function extractNumber(str) {
  const match = str.match(/^\d+/);
  return match ? match[0] : str;
}
//Helper Function to parse date and time
function parseDateTime(dateTimeStr) {
  // Example: "TuTh 10:30AM - 11:50AM" or "MoWeFr 02:00PM - 02:50PM"
  const dayMap = {
    'Mo': 'Monday',
    'Tu': 'Tuesday',
    'We': 'Wednesday',
    'Th': 'Thursday',
    'Fr': 'Friday',
    'Sa': 'Saturday',
    'Su': 'Sunday'
  };
  
  const match = dateTimeStr.match(/^([A-Za-z]+)\s+(\d{1,2}:\d{2}[AP]M)\s*-\s*(\d{1,2}:\d{2}[AP]M)$/);
  if (!match) return null;
  
  const [, daysStr, startTime, endTime] = match;
  
  // Parse days (e.g., "TuTh" -> ["Tuesday", "Thursday"])
  const days = [];
  for (let i = 0; i < daysStr.length; i += 2) {
    const dayCode = daysStr.substr(i, 2);
    if (dayMap[dayCode]) {
      days.push(dayMap[dayCode]);
    }
  }
  
  return { days, startTime, endTime };
}


// Function to get all department codes
async function getDepartments() {
  const url = `${BASE_URL}/${TERM}/`;
  const html = await fetchHTML(url);
  if (!html) return [];
  
  const $ = cheerio.load(html);
  const departments = [];
  
  // Extract department links
  $('a[href*="/subject/"]').each((i, elem) => {
    const href = $(elem).attr('href');
    const deptCode = href.split('/subject/')[1];
    if (deptCode) {
      departments.push(deptCode);
    }
  });
  
  return [...new Set(departments)]; // Remove duplicates
}

// Function to scrape courses for a specific department
async function scrapeDepartment(deptCode) {
  const url = `${BASE_URL}/${TERM}/subject/${deptCode}`;
  console.log(`Scraping ${deptCode}...`);
  
  const html = await fetchHTML(url);
  if (!html) return [];
  
  const $ = cheerio.load(html);
  const courses = [];
  
  // Parse each course
  $('div.course').each((i, courseDiv) => {
    const courseTitle = $(courseDiv).find('div.subject').text().trim();
    
    // Extract course code from title (e.g., "ACCT 2200")
    const courseCodeMatch = courseTitle.match(/^([A-Z]+)\s+(\d+[A-Z]?)/);
    const courseCode = courseCodeMatch ? `${courseCodeMatch[1]} ${courseCodeMatch[2]}` : '';
    
    const sections = [];
    
    // Parse each section row
    $(courseDiv).find('table.sections tbody tr.mainRow').each((j, row) => {
    const cells = $(row).find('td');

    const section = {
        sectionCode: $(cells[0]).text().trim(),
        dateTime: $(cells[1]).text().trim(),
        room: $(cells[2]).text().trim(),
        instructor: $(cells[3]).text().trim(),
        taIaGta: $(cells[4]).text().trim(),
        quota: extractNumber($(cells[5]).text().trim()),
        enrolled: extractNumber($(cells[6]).text().trim()),
        available: extractNumber($(cells[7]).text().trim()),
        wait: extractNumber($(cells[8]).text().trim()),
        remarks: $(cells[9]).text().trim()
        };
    const parsedTime = parseDateTime(section.dateTime);
    if(parsedTime){
        section.parsedTime = parsedTime;
    }

      
      sections.push(section);
    });
    
    if (sections.length > 0) {
      courses.push({
        courseCode,
        courseTitle,
        department: deptCode,
        sections
      });
    }
  });
  
  return courses;
}

// Update main function
async function main() {
  console.log('Fetching departments...');
  const departments = await getDepartments();
  console.log(`Found ${departments.length} departments`);
  
  // Scrape all departments
  console.log('\nScraping all departments...');
  const allCourses = await scrapeAllDepartments(departments);
  
  // Save to JSON file
  await fs.writeFile(
    'courses_2530.json',
    JSON.stringify(allCourses, null, 2)
  );
  
  console.log(`\nScraped ${allCourses.length} total courses`);
  console.log('Data saved to courses_2530.json');
}



// Run the scraper
main();
