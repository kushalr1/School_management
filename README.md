# School File Management System

A web app that helps schools keep student records and documents in one place. Admins can manage everything. Teachers can work with their own classes and students.

**Live repo:** [github.com/kushalr1/School_management](https://github.com/kushalr1/School_management)

---

## What does this project do?

When a school needs to store report cards, certificates, assignments, and other files for students, this app makes that simple.

You log in, create classes (like "Class 10A"), add students to those classes, and upload documents for each student. You can search students, view or download their files, and export class data as a PDF.

There are two types of users:

- **Admin** — full access to all classes, students, and documents
- **Teacher** — access only to the classes assigned to them

---

## Screenshots

### Login Page
Users sign in with a username and password. Admins and teachers use the same login page.

![Login page](./screenshots/login.png)

### Dashboard
After login, this is the main screen. From here you can create classes, add students, search records, and upload files.

![Dashboard](./screenshots/students-list.png)

### Create a Class
A popup form to add a new class with a name, description, and teacher.

![Create class](./screenshots/create-class-modal.png)

---

## How the project is organized

The project has two main parts — a **frontend** (what you see in the browser) and a **backend** (the server that handles data and file storage).

```
School_management/
│
├── index.html              ← Open this in the browser (login page + app UI)
├── script.js               ← All frontend logic (forms, API calls, PDF export)
├── styles.css              ← Colors, layout, and styling
├── screenshots/            ← Images used in this README
│
└── backend/                ← Node.js server
    ├── src/
    │   ├── server.js       ← Starts the server on port 4000
    │   ├── db.js           ← Connects to the SQLite database
    │   ├── routes/
    │   │   ├── auth.js     ← Login and JWT tokens
    │   │   ├── classes.js  ← Create and manage classes
    │   │   ├── students.js ← Add and manage students
    │   │   └── documents.js← Upload, view, and delete files
    │   └── scripts/
    │       └── seed.js     ← Sets up the database and default users
    ├── schema.sql          ← Database table definitions
    ├── uploads/            ← Uploaded student documents are saved here
    └── data.sqlite         ← SQLite database (created when you run seed)
```

### What happens when you use the app

1. You open `index.html` in the browser — the **frontend** loads.
2. You log in — `script.js` sends your credentials to the **backend** at `http://localhost:4000/api/auth/login`.
3. The backend checks the database and returns a login token.
4. Every action after that (adding a class, uploading a file, etc.) goes through the backend API.
5. Uploaded files are stored in `backend/uploads/`. File details are saved in `backend/data.sqlite`.

---

## Features

- Login system with admin and teacher roles
- Create, edit, and delete classes
- Add students with a name, ID, and class
- Upload documents (PDF, DOCX, JPG, PNG) for each student
- Search students by name, ID, or class
- View, download, and delete student documents
- Export class data or all classes to PDF
- Responsive layout for desktop and tablet

---

## Tech Stack

| Part | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript, Font Awesome, jsPDF |
| Backend | Node.js, Express, SQLite, JWT, Multer, bcrypt |

---

## How to run the project

### Requirements

- Node.js 18 or later
- npm

### Step 1 — Clone the repo

```bash
git clone https://github.com/kushalr1/School_management.git
cd School_management
```

### Step 2 — Start the backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm start
```

The server runs at `http://localhost:4000`.

`npm run seed` creates the database and two default users (see below).

### Step 3 — Start the frontend

Open a new terminal from the project root:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser.

If the backend runs on a different port, update `API_BASE` at the top of `script.js`.

---

## Default login details

| Role | Username | Password |
| --- | --- | --- |
| Admin | admin | admin123 |
| Teacher | teacher | teacher123 |

Change these before using the app in production.

---

## API routes

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/auth/login` | Log in and get a token |
| GET | `/api/classes` | Get all classes |
| POST | `/api/classes` | Create a new class |
| GET | `/api/students` | Get students (supports search) |
| POST | `/api/students` | Add a new student |
| GET | `/api/documents/:studentId` | Get documents for a student |
| POST | `/api/documents/:studentId` | Upload files for a student |
| GET | `/api/health` | Check if the server is running |

All routes except login need a token in the request header:

```
Authorization: Bearer <your-token>
```

---

## Supported file types

- PDF (`.pdf`)
- Word (`.docx`)
- Images (`.jpg`, `.jpeg`, `.png`)

Max file size: 10 MB per upload.

---

## Environment variables

Copy `backend/.env.example` to `backend/.env`:

```env
PORT=4000
JWT_SECRET=change-this-to-a-long-random-secret
```

`PORT` — which port the server listens on  
`JWT_SECRET` — secret key used to sign login tokens

---

## License

Free to use for learning and personal projects.
