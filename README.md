# Assignment Portal Backend (Node.js/Express.js)

## Overview
This is the RESTful API backend for the Assignment Workflow Portal, built with Node.js and Express.js. It handles user authentication, role-based access control, assignment management, and submission processing.

## Technologies Used
* Node.js & Express.js
* MongoDB (via Mongoose)
* JWT (for authentication)

## Setup Instructions

1.  **Install Dependencies:**
    ```bash
    npm install
    ```

2.  **Configure Environment:**
    Create a **`.env`** file in the root of the backend directory and set your environment variables, including:
    * `PORT=5000` (or another port)
    * `MONGO_URI=<Your MongoDB Connection String>`
    * `JWT_SECRET=devsecret` (use a strong secret for production)

3.  **Run the Server:**
    ```bash
    npm start
    # or use nodemon: npm run dev 
    ```
    The API will start running at `http://localhost:5000/api`.

## Notes & Assumptions
* The database schema includes unique constraints to ensure **one submission per student per assignment**.
* Authentication middleware (`middleware/auth.js`) handles role verification for protected routes.