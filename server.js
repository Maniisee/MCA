// ...existing code...
const express = require('express');
const axios = require('axios');
const fs = require('fs');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const port = 3000;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: 'Kaushik@10',
  port: 5432,
});

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(__dirname));
// Serve QR code images from /qrcodes
app.use('/qrcodes', express.static(path.join(__dirname, 'qrcodes')));

// Serve home and students pages
app.get('/home', (req, res) => {
  res.sendFile(path.join(__dirname, 'home.html'));
});

app.get('/students', (req, res) => {
  res.sendFile(path.join(__dirname, 'students.html'));
});

//Handle login page
app.post('/dashboard', async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query(
      'SELECT * FROM admins WHERE username = $1 AND password = $2',
      [username, password]
    );

    if (result.rows.length > 0) {
      res.redirect('/home'); // ✅ Redirect to home page
    } else {
      res.send('<h2>Invalid credentials</h2><a href="/login.html">Try again</a>');
    }
  } catch (err) {
    console.error('Login error:', err);
    res.send('Error connecting to database');
  }
});

// Handle student form submission
app.post('/add-student', async (req, res) => {
  const {
    studentId,
    firstName,
    lastName,
    dob,
    gender,
    class: studentClass,
    division,
    address1,
    address2,
    city,
    state
  } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO students (
        student_id, first_name, last_name, dob, gender, class, division,
        address1, address2, city, state
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [studentId, firstName, lastName, dob, gender, studentClass, division, address1, address2, city, state]
    );
    console.log('Insert result:', result);

    // Generate QR code using Python service
    try {
      console.log('Requesting QR code for:', studentId);
      const qrRes = await axios.post('http://localhost:5000/generate-qr', {
        data: studentId // or any data you want in the QR
      }, { responseType: 'arraybuffer' });
      console.log('QR code response status:', qrRes.status);
      console.log('QR code response headers:', qrRes.headers);
      // Ensure qrcodes directory exists
      const qrDir = path.join(__dirname, 'qrcodes');
      if (!fs.existsSync(qrDir)) {
        fs.mkdirSync(qrDir);
        console.log('Created qrcodes directory:', qrDir);
      }
      // Save QR code image to disk
      const qrPath = path.join(qrDir, `${studentId}.png`);
      fs.writeFileSync(qrPath, qrRes.data);
      console.log('QR code saved:', qrPath);
    } catch (err) {
      console.error('QR code generation failed:', err);
    }

    // Fetch and log all students after insert
    try {
      const allStudents = await pool.query('SELECT * FROM students');
      console.log('All students:', allStudents.rows);
    } catch (fetchErr) {
      console.error('Error fetching students:', fetchErr);
    }
    // Display QR code image on success page
    const qrImgUrl = `/qrcodes/${studentId}.png`;
    res.send(`
      <h2>Student added successfully!</h2>
      <div style="margin:24px 0;">
        <img src="${qrImgUrl}" alt="Student QR Code" style="max-width:200px;box-shadow:0 2px 8px #ccc;border-radius:8px;" />
      </div>
      <a href="/students">Back</a>
    `);
  } catch (err) {
    console.error('Error inserting student:', err); // ✅ Check this in Terminal
    res.status(500).send('Failed to add student');
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});