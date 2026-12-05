# 🏠 Household Tracker

A shared household task management application that helps two household members organize daily activities, track completed tasks and compare their monthly contributions through a simple points-based system.

🌐 **Live application:** [Household Tracker](https://household-tracker-nine.vercel.app)

---

## 📸 Application Preview

### Main Dashboard

Track monthly contributions, compare scores and review completed activities.

![Household Tracker Dashboard](./public/dashboard.png)

### Activity Management

Create, edit, archive and restore household activities, with customizable icons and point values.

![Activity Management](./public/manage-activities.png)

---

## ✨ Features

- **User authentication:** Secure login for household members.
- **Shared household:** Multiple members access the same household data.
- **Activity management:** Create, edit, archive and restore activities.
- **Custom point system:** Assign effort points to each activity.
- **Task tracking:** Register completed activities automatically under the logged-in user.
- **Monthly statistics:** Track and compare each member's contributions.
- **Activity history:** Browse completed activities by selected month.
- **Task deletion:** Remove individual completed activities directly from the history.
- **Cloud database:** Store and synchronize household data through Supabase.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application |
| Vite | Development and build tooling |
| JavaScript | Application logic |
| Supabase | Backend, authentication and database |
| PostgreSQL | Relational database |
| Git & GitHub | Version control |
| Vercel | Application hosting and deployment |

---

## 🏗️ Architecture

The application uses a simple client-server architecture.

```mermaid
flowchart TD
    A["Household Members"] --> B["React Application"]
    B --> C["Supabase Authentication"]
    B --> D["Supabase API"]
    D --> E[("PostgreSQL Database")]
    E --> F["Households"]
    E --> G["Household Members"]
    E --> H["Activities"]
    E --> I["Completed Tasks"]
    B --> J["Vercel Hosting"]
```

### Data Management

Supabase provides the backend infrastructure:

- Authentication manages household member accounts.
- PostgreSQL stores household, member, activity and task information.
- Row Level Security (RLS) policies control access to household data.
- The React frontend retrieves and updates data through the Supabase client.

---

## 🚀 Run Locally

### Prerequisites

- Node.js and npm
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/DantoniDario/household-tracker.git
cd household-tracker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Replace the placeholders with your Supabase project credentials.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

---

## ☁️ Deployment

The application is deployed using **Vercel**, connected directly to the GitHub repository.

The deployment workflow is automated:

1. Changes are committed and pushed to GitHub.
2. Vercel detects the new commit.
3. The application is automatically built and deployed.

Environment variables are configured in the Vercel project settings.

---

## 🔒 Security

- User authentication through Supabase Auth.
- Database access protected by Row Level Security.
- Household membership controls access to shared data.
- Environment variables are kept outside version control.

---

## 👨‍💻 Author

**Dario Dantoni**

[GitHub](https://github.com/DantoniDario) · [LinkedIn](https://www.linkedin.com/in/dantonid/)