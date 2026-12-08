# FUTURE_FS_02 – Client Lead Management System (Mini CRM)

## About the Project
This project is a Mini Customer Relationship Management (CRM) system developed as part of the Future Interns Full Stack Development Internship – Task 2.

It helps manage customer leads, track their progress, add notes, and schedule follow-up activities.

## Features
- Admin login
- Add and manage customer leads
- View and update lead details
- Track lead status:
  - New
  - Contacted
  - Converted
- Add notes to leads
- Schedule follow-up activities
- Store data using MongoDB
- REST API using Node.js and Express

## Technologies Used
- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- MongoDB

## Installation and Setup

1. Clone this repository:
   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   ```

2. Open the project folder:
   ```bash
   cd FUTURE_FS_02
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Create a `.env` file in the project root and configure:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/future_fs_02_crm
   JWT_SECRET=your_secret_key
   ADMIN_NAME=CRM Administrator
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=your_admin_password
   ```

5. Make sure MongoDB is installed and running.

6. Start the application:
   ```bash
   npm run dev
   ```

7. Open in your browser:
   `http://localhost:5000`

## Project Structure
```text
FUTURE_FS_02/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## Internship
**Program:** Future Interns – Full Stack Development Internship  
**Task:** FUTURE_FS_02 – Client Lead Management System (Mini CRM)

## Note
This is an educational internship project.
