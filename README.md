# MediNexus – Pharmacy Management System

MediNexus is a web-based Pharmacy Management System designed to simplify pharmacy operations, manage medicine inventory, process sales, and monitor stock and expiry information.

## Features

- **Dashboard:** View pharmacy activity and important information.
- **Medicine Management:** Add, update, search, and manage medicines.
- **Billing & Sales:** Process sales and generate bills.
- **Stock Management:** Monitor medicine quantities and low-stock items.
- **Expiry Management:** Track medicine expiry dates.
- **Reports:** View sales and inventory reports.
- **User Authentication:** Login and role-based access for Admin and Staff.
- **Staff Management:** Manage system users.

## Technologies Used

**Frontend:** HTML5, CSS3, JavaScript

**Backend:** Node.js, Express.js

**Database:** MySQL

**Packages:** mysql2, cors, dotenv

**Tools:** Visual Studio Code, Git, GitHub

## Project Structure

```text
MediNexus/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── db.js
│   └── server.js
├── database/
├── frontend/
│   ├── css/
│   ├── js/
│   └── HTML pages
├── package.json
└── README.md
```

## Setup Instructions

1. Clone the repository:

```bash
git clone https://github.com/sujalasri/MediNexus.git
```

2. Open the project folder:

```bash
cd MediNexus
```

3. Install backend dependencies:

```bash
cd backend
npm install
```

4. Configure your database credentials in a `.env` file inside the backend folder:

```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name
PORT=5000
```

5. Create the MySQL database and configure the required tables using the SQL files in the `database` folder.

6. Start the backend:

```bash
node server.js
```

7. Open the frontend using VS Code Live Server.

## Developer

**Paidipally Sujala Sri**

GitHub: https://github.com/sujalasri

## License

This project is developed for educational and learning purposes.
