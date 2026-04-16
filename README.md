# 📊 Multi-Tenant Dashboard Web App

A role-based dashboard with multi-tenant data isolation using **React + Supabase**.

---

## ✨ Features

- **🔐 Authentication** – Sign up / Log in with Supabase Auth  
- **🏢 Multi-Tenant Isolation** – Each user sees only their organization's data (enforced by RLS policies)  
- **👥 Role-Based Views** – Admin sees all org data, User sees only personal data  
- **📈 Interactive Charts** – Line chart (trend over time) + Bar chart (category comparison)  
- **🎨 Modern UI** – Glassmorphism design, gradient backgrounds, responsive cards  

---

## 🛠 Tech Stack

- React 18 + Vite  
- Supabase (Auth + PostgreSQL + RLS)  
- Recharts  
- React Router DOM  

---

## 👨‍💻 Demo Accounts

Use any of these to test different roles (password: `test123`):

| Email | Role | Organization |
|-------|------|--------------|
| dawood@techsolutions.com | Admin | Tech Solutions |
| haris@techsolutions.com | User | Tech Solutions |
| bilal@sparkingasia.com | Admin | Sparking Asia |
| zara@sparkingasia.com | User | Sparking Asia |

---

## 🚀 Setup Instructions

### Prerequisites

- Node.js (v16 or later)  
- A Supabase project (free tier)

### 1. Download and extract the project

```bash
cd multi-tenant-dashboard
2. Install dependencies
bash
npm install
3. Configure environment variables
Create a .env file in the root directory (copy from .env.example):

env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
Replace the placeholders with your actual Supabase project URL and anon public key.

4. Set up Supabase database
Go to your Supabase project dashboard → SQL Editor

Copy the entire content of database-setup.sql and run it

Then manually create the four demo users in Authentication → Users with the emails and password test123 (or sign up through the app)

5. Run the development server
bash
npm run dev
Open http://localhost:5173

🔒 How Multi-Tenant Isolation Works
Every table contains an organization_id column.

Row Level Security (RLS) policies ensure that users can only access rows where organization_id matches their own.

The profiles table stores each user's role (admin or user).

Admins see all rows in their organization; regular users see only rows where user_id = auth.uid().

All filtering is enforced at the database level – no frontend manipulation can bypass it.

📁 Project Structure
text
src/
├── lib/
│   └── supabase.js      # Supabase client
├── pages/
│   ├── Login.jsx        # Sign up / Log in form
│   └── Dashboard.jsx    # Stats cards + charts (role-based)
├── main.jsx             # Routing
└── index.css
⚠️ Troubleshooting
Issue	Solution
406 error on organizations	Ensure the RLS policy for organizations table exists (included in database-setup.sql).
Empty charts	Verify that activities exist in your database (sample data is inserted if demo users are created).
Login fails	Check that the user exists in Supabase Auth and a corresponding profile row exists.
✅ Submission Notes
This project fulfills all requirements:

✅ Authentication (sign up, log in)

✅ Each user belongs to an organization

✅ Multi-tenant data isolation (no leakage)

✅ Role-based access (admin vs user)

✅ Dashboard with stats cards, line chart, bar chart

✅ Real data from Supabase (no hardcoded values)