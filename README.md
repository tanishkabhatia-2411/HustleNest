# 🚀 HustleNest – Your Career, Your Hustle.

<div align="center">

<img src="public/favicon.svg" width="100" alt="HustleNest Logo"/>

### 🌍 Discover Opportunities. Build Your Future.

**A Global Job Discovery & Placement Platform for Students, Freshers and Recruiters.**

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Visit_HustleNest-635BFF?style=for-the-badge)](https://hustle-nest.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

</div>

---

## ✨ About HustleNest

**HustleNest** is a modern job discovery and placement portal designed to connect students, freshers, job seekers and recruiters through a unified platform.

Whether you're searching for your first internship, exploring global job opportunities, tracking applications or building a professional resume, HustleNest brings essential career tools together in one place.

Our goal is simple: **Make finding opportunities and preparing for your career easier.**

## 🎯 Key Features

<table>
<tr>
<td width="50%">

### 👨‍🎓 For Job Seekers

- 🔍 Search jobs across locations and countries.
- 🌍 Explore global and remote opportunities.
- 🎯 Filter by job type, category and experience.
- 📌 Save interesting job listings.
- 📄 Apply for available opportunities.
- 📊 Track application statuses.
- 👤 Manage your candidate profile.

</td>
<td width="50%">

### 🏢 For Recruiters

- ➕ Create and publish job listings.
- ✏️ Edit existing opportunities.
- 📦 Archive or close job postings.
- 👥 Manage candidate applications.
- 📋 Review candidate CV profile information.
- 🔄 Update application statuses.
- 📈 Monitor recruitment activity.

</td>
</tr>
<tr>
<td width="50%">

### 📄 Resume Builder

- ✍️ Create professional resumes.
- 👀 Live resume preview.
- 🎓 Add education and qualifications.
- 💼 Include experience and projects.
- 🏆 Add certifications and skills.
- 📥 Download resumes as PDF.

</td>
<td width="50%">

### ⚡ User Experience

- 🌙 Dark and light mode.
- 📱 Responsive interface.
- 🔔 Toast notifications.
- 🔎 Debounced search.
- 🔗 URL-synchronized filters.
- 📑 Pagination and sorting.
- ♿ Accessible interactive components.

</td>
</tr>
</table>

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend UI |
| JavaScript (ES6+) | Application logic |
| Vite | Development and build tooling |
| React Router | Client-side navigation |
| Context API | Global state management |
| CSS3 | Styling and responsive design |
| jsPDF | Resume PDF generation |
| REST APIs | External job data |
| Jest | Automated testing |
| React Testing Library | Component and integration testing |
| Vercel | Deployment |

## 🌐 Job API Integration

HustleNest uses multiple job data providers to improve job discovery.

| Provider | Purpose |
|---|---|
| Himalayas | Remote international opportunities |
| Jooble | Country and location-based opportunities |
| Local Jobs | Demo and recruiter-created listings |

**Smart job discovery includes:**
- Country-based search.
- Remote job eligibility.
- Location and keyword matching.
- Job category and employment-type filters.
- Duplicate job prevention.
- Provider error handling.
- Search pagination.

*Note: Provider availability depends on API access, configuration and rate limits. Himalayas primarily provides remote opportunities and does not guarantee city-specific listings.*

## 🖥️ Application Preview

<div align="center">

<!-- Add your project screenshots here -->

| Home Page | Job Discovery |
|:---:|:---:|
| Add Home screenshot | Add Jobs screenshot |
| **Resume Builder** | **Recruiter Dashboard** |
| Add CV screenshot | Add Recruiter screenshot |

</div>

## 📂 Project Structure

```text
HustleNest/
│
├── api/
│   ├── jobs/
│   │   ├── himalayas.js
│   │   ├── jooble.js
│   │   └── search.js
│   │
│   └── _lib/
│       ├── providers/
│       ├── normalize.js
│       ├── validation.js
│       └── rateLimitAndCache.js
│
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── test/
│   └── utils/
│
├── tests/
│   ├── unit/
│   ├── components/
│   └── integration/
│
├── .env.example
├── package.json
├── vite.config.js
├── jest.config.js
├── babel.config.js
└── README.md
```

## ⚙️ Getting Started

Follow these steps to run HustleNest locally.

### 1. Clone the repository

```bash
git clone https://github.com/tanishkabhatia-2411/HustleNest.git
```

### 2. Navigate to the project directory

```bash
cd HustleNest
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory using `.env.example` as a reference.

```env
JOOBLE_API_KEY_IN=
JOOBLE_API_KEY_UK=
JOOBLE_API_KEY_US=

HIMALAYAS_API_KEY=
```

Add only the API credentials you have obtained.

**Important:** Never upload your `.env` file or expose private API keys in frontend code. Configure production secrets through Vercel Environment Variables.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🧪 Testing

HustleNest includes automated tests using Jest and React Testing Library.

Run the following commands:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate test coverage
npm run test:coverage

# Run lint checks
npm run lint

# Create production build
npm run build
```

## 🚀 Deployment

HustleNest is deployed using **Vercel**.

🌐 **Live Website:** https://hustle-nest.vercel.app/

To deploy your own changes:

1. Push your code to the connected GitHub repository.
2. Connect the repository to Vercel.
3. Configure environment variables.
4. Deploy the application.
5. Verify the production deployment.

Future pushes to the configured production branch can trigger automatic deployments.

## 🔐 Important Project Limitations

HustleNest currently uses browser `localStorage` for demonstration authentication, profiles, applications and recruiter data.

It is a frontend-focused academic project, not a production-secure multi-user recruitment platform.

A production implementation would require:
- Backend authentication and secure sessions.
- Password hashing and verification.
- Server-side role and ownership authorization.
- Persistent database storage.
- Secure handling of candidate information.

## 🔮 Future Enhancements

- 🤖 AI-powered job recommendations.
- 🧠 AI-assisted resume optimization.
- 📧 Email notifications for application updates.
- 🗄️ Persistent backend database.
- 🔐 Secure authentication system.
- 📊 Advanced recruiter analytics.
- 💬 Candidate–recruiter communication.

## 👩‍💻 Author

**Developed by Tanishka Bhatia**

B.E. Computer Science Engineering

HustleNest – Job Board & Placement Portal

---

<div align="center">

### 💜 Find Your Opportunity. Build Your Future.

**Your next opportunity starts with HustleNest.**

[![Visit Website](https://img.shields.io/badge/Explore_HustleNest-635BFF?style=for-the-badge&logo=vercel&logoColor=white)](https://hustle-nest.vercel.app/)

⭐ If you like this project, consider giving the repository a star!

</div>
