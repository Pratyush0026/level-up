# LevelUp — AI-Powered Employee Engagement & Benefits Intelligence Engine
**Team ByteCrew | Hamara HackFest 1.0**

---

## Project Structure

```
levelup/
├── app/          ← PWA Mobile App (React + Vite)
└── backend/      ← REST API (Node.js + Express)
```

---

## App (PWA)

### Tech Stack
- React 18 + Vite
- React Router v6
- Plus Jakarta Sans font
- CSS Modules (no UI framework — pixel-perfect custom design)
- PWA manifest + meta tags

### Design Tokens (from Figma)
| Token | Value |
|-------|-------|
| Primary (French Violet) | `#8100D1` |
| Secondary (Lightning Yellow) | `#F4A230` |
| Neutral Base | `#464646` |

### Screens built
| Screen | Route | Status |
|--------|-------|--------|
| Login (Employee ID + OTP flow) | `/login` | ✅ |
| OTP Verification | `/otp` | ✅ |
| Register | `/register` | ✅ |
| Onboarding (4 slides) | `/onboarding` | ✅ |
| Home Dashboard | `/home` | ✅ (shell) |

### Run locally
```bash
cd app
npm install
npm run dev
# → http://localhost:5173
```

### Build PWA
```bash
npm run build
# dist/ folder is the PWA — deploy to Vercel/Netlify
```

---

## Backend (REST API)

### Tech Stack
- Node.js + Express
- JWT authentication (access + refresh tokens)
- In-memory store (replace with MongoDB in production)

### API Endpoints

#### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/send-otp` | Send OTP to employee's registered phone |
| POST | `/api/auth/verify-otp` | Verify OTP → returns JWT tokens |
| POST | `/api/auth/register` | Register new employee |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |

#### User
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/me` | Get current user profile |
| PUT | `/api/users/me` | Update profile |

#### Life Score
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/life-score` | Current score + breakdown |
| GET | `/api/life-score/history` | 30-day score history |

#### Benefits
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/benefits` | All available benefits |
| GET | `/api/benefits/recommendations` | AI cross-sell recommendations |

#### Insights (LLM-powered)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/insights/monthly` | Monthly AI-generated report |
| GET | `/api/insights/hidden-money` | Unused savings detector |

### Run locally
```bash
cd backend
cp .env.example .env    # fill in your keys
npm install
node server.js
# → http://localhost:3001
```

### Health check
```
GET http://localhost:3001/health
```

---

## Architecture
```
Employee App (PWA)
      │
      ▼
API Gateway (Express)
      │
  ┌───┴───────────────────────┐
  │                           │
Auth Service          Life Score Service
  │                           │
User Service       Recommendation Service
  │                           │
Benefits Service      Insight Service (LLM)
  │
Notification Service
```

---

## Next Steps (Phase 2)
- [ ] MongoDB integration (replace in-memory store)
- [ ] MSG91 SMS integration for real OTP
- [ ] OpenAI/Gemini API for monthly insights
- [ ] Home dashboard full implementation
- [ ] Progress, Rewards, Wallet, Profile screens
- [ ] Admin Dashboard (React + Recharts)
- [ ] Push notifications (PWA)
- [ ] Redis for OTP store + session management
