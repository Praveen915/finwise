# FinWise — AI Finance Advisor

A production-ready full-stack SaaS application built with **Next.js 14**, **MongoDB Atlas**, **JWT authentication**, and **Anthropic Claude AI**.

---

## 🏗️ Tech Stack

| Layer       | Technology                              |
|-------------|-----------------------------------------|
| Frontend    | Next.js 14 (App Router), React, Tailwind CSS, Recharts |
| Backend     | Next.js API Routes (serverless)         |
| Database    | MongoDB Atlas + Mongoose ODM            |
| Auth        | JWT (jose), bcryptjs, httpOnly cookies  |
| AI          | Anthropic Claude (server-side only)     |
| Edge        | Next.js Middleware for route protection |

---

## 📁 Project Structure

```
finwise/
├── app/
│   ├── (auth)/           # Login, Signup pages (no sidebar)
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/      # Protected pages with sidebar layout
│   │   ├── dashboard/
│   │   ├── transactions/
│   │   ├── analytics/
│   │   ├── advisor/      # AI chatbot
│   │   ├── predictions/
│   │   ├── investments/
│   │   ├── goals/
│   │   ├── settings/
│   │   └── layout.js     # DashboardLayout wrapper
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.js
│   │   │   ├── signup/route.js
│   │   │   └── logout/route.js
│   │   ├── me/route.js
│   │   ├── transactions/
│   │   │   ├── route.js         # GET list, POST create
│   │   │   └── [id]/route.js    # GET, PUT, DELETE single
│   │   ├── analytics/route.js   # MongoDB aggregation pipelines
│   │   ├── predictions/route.js # Linear regression forecasting
│   │   ├── investments/route.js # Rule-based suggestions
│   │   └── chat/route.js        # Anthropic AI (API key stays server-side)
│   ├── layout.js
│   ├── page.js           # Redirects to /login
│   └── globals.css
├── components/
│   ├── layout/
│   │   └── DashboardLayout.js  # Sidebar + topbar
│   ├── charts/
│   │   ├── IncomeExpenseChart.js
│   │   ├── CategoryPieChart.js
│   │   └── TrendLineChart.js
│   ├── transactions/
│   │   ├── TransactionModal.js  # Add/edit form
│   │   └── TransactionList.js   # List with edit/delete
│   └── ui/
│       ├── StatCard.js
│       └── index.js             # LoadingSpinner, Modal, Toast, EmptyState
├── context/
│   └── AuthContext.js    # Global auth state + login/signup/logout
├── hooks/
│   └── useApi.js         # useApi + useApiMutation
├── lib/
│   ├── db.js             # MongoDB singleton connection
│   ├── auth.js           # JWT sign/verify/cookie helpers
│   └── utils.js          # apiError, apiSuccess, formatters
├── models/
│   ├── User.js           # Mongoose User schema
│   └── Transaction.js    # Mongoose Transaction schema + CATEGORY_META
├── middleware.js          # Next.js Edge Middleware (JWT route protection)
├── .env.example
├── jsconfig.json          # @ path aliases
├── next.config.js
├── tailwind.config.js
└── package.json
```

---

## ⚡ Quick Start

### 1. Clone and Install

```bash
git clone <your-repo>
cd finwise
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your real values:

```env
# MongoDB Atlas — get from cloud.mongodb.com
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/finwise

# JWT Secret — generate with:
# node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your_64_character_random_string

# Anthropic API — get from console.anthropic.com
ANTHROPIC_API_KEY=sk-ant-api03-...

NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

### 3. Set Up MongoDB Atlas

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free cluster (M0 tier)
3. Under **Database Access** → Add a user with read/write permissions
4. Under **Network Access** → Add `0.0.0.0/0` for development (restrict in production)
5. Click **Connect** → **Drivers** → copy the connection string
6. Replace `<username>:<password>` with your credentials

Mongoose will create the `users` and `transactions` collections automatically on first use.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔐 Authentication Flow

```
POST /api/auth/signup  →  bcrypt hash password  →  create User in MongoDB
                       →  sign JWT with jose     →  set httpOnly cookie

POST /api/auth/login   →  find user by email     →  compare bcrypt hash
                       →  sign JWT               →  set httpOnly cookie

middleware.js          →  verify JWT on every    →  redirect to /login if invalid
                          /dashboard/* request

GET /api/*             →  getAuthUser(request)   →  parse + verify cookie
                       →  throw if no token      →  return 401
```

The **ANTHROPIC_API_KEY** is only used in `app/api/chat/route.js` — it **never touches the browser**.

---

## 📡 API Reference

| Method | Endpoint                    | Auth | Description                    |
|--------|-----------------------------|------|--------------------------------|
| POST   | `/api/auth/signup`          | ✗    | Create account, returns JWT    |
| POST   | `/api/auth/login`           | ✗    | Login, returns JWT             |
| POST   | `/api/auth/logout`          | ✗    | Clear JWT cookie               |
| GET    | `/api/me`                   | ✓    | Get current user profile       |
| PATCH  | `/api/me`                   | ✓    | Update name/currency           |
| GET    | `/api/transactions`         | ✓    | List (filter, search, paginate)|
| POST   | `/api/transactions`         | ✓    | Create transaction             |
| GET    | `/api/transactions/:id`     | ✓    | Get single transaction         |
| PUT    | `/api/transactions/:id`     | ✓    | Update transaction             |
| DELETE | `/api/transactions/:id`     | ✓    | Delete transaction             |
| GET    | `/api/analytics`            | ✓    | Monthly trends + insights      |
| GET    | `/api/predictions`          | ✓    | Linear regression forecast     |
| GET    | `/api/investments`          | ✓    | Rule-based suggestions         |
| POST   | `/api/chat`                 | ✓    | AI advisor (Anthropic)         |

---

## 🚀 Production Deployment

### Deploy to Vercel

```bash
npm install -g vercel
vercel --prod
```

Add all environment variables in **Vercel Dashboard → Settings → Environment Variables**.

### Key production considerations

- Set `NODE_ENV=production` (enables secure cookies)
- Restrict MongoDB Atlas Network Access to Vercel's IP ranges
- Set `NEXT_PUBLIC_APP_URL` to your production domain
- Consider rate-limiting `/api/chat` to control AI costs

---

## 🔧 Development Notes

- **Hot reload**: MongoDB connection is cached in `global.mongoose` to prevent connection leaks
- **Error handling**: All API routes use `apiError()` / `apiSuccess()` for consistent response shapes
- **Validation**: All inputs validated server-side; never trust client data
- **Type safety**: Consider adding TypeScript for a production upgrade

---

## 📜 License

MIT
