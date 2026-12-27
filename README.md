<div align="center">

<img src="frontend/public/logo.png" alt="Maktaba Logo" width="120" height="120" />

# 📚 Maktaba — AI-Powered Reading Platform

**The Goodreads successor you always wanted — built with AI, completely free.**

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-maktaba--phi.vercel.app-6366F1?style=for-the-badge)](https://maktaba-phi.vercel.app)
[![API Docs](https://img.shields.io/badge/⚙️_API_Docs-Render-10B981?style=for-the-badge)](https://maktaba-1-28ph.onrender.com/docs)
[![GitHub](https://img.shields.io/badge/GitHub-mohamedazizjmal-181717?style=for-the-badge&logo=github)](https://github.com/mohamedazizjmal/maktaba)

</div>

---

## 🌟 What is Maktaba?

**Maktaba** (مكتبة — Arabic for "library") is a next-generation reading platform that combines the best features of Goodreads with cutting-edge AI technology. Built as a full-stack data science engineering project, it offers:

- 🤖 **Semantic AI recommendations** using sentence-transformers embeddings
- 💬 **RAG-based book chatbot** powered by Groq (GPT-OSS 120B)
- 👥 **Social reading** — follow, feed, book clubs, challenges
- 📱 **Mobile app** built with React Native (Expo)
- 💰 **$0/month** infrastructure cost

> Built by **Mohamed Aziz Jmal**, first-year Data Science Engineering student at ESSAI (École Supérieure de la Statistique et de l'Analyse de l'Information), Tunis, Tunisia. Member of ASIA (Association de la Statistique et de l'Intelligence Artificielle).

---

## 🚀 Live Demo

| Service | URL |
|---|---|
| 🌐 Web App | [maktaba-phi.vercel.app](https://maktaba-phi.vercel.app) |
| ⚙️ Backend API | [maktaba-1-28ph.onrender.com](https://maktaba-1-28ph.onrender.com) |
| 📖 API Docs | [maktaba-1-28ph.onrender.com/docs](https://maktaba-1-28ph.onrender.com/docs) |
| 📱 Mobile | React Native (Expo) — scan QR with Expo Go |

---

## ✨ Features

### 📖 Core Reading
- **Smart Library** — Want to Read / Reading / Read shelves
- **Reading Progress** — Track progress page by page
- **Reviews & Ratings** — Rich reviews with spoiler flags and 5-star ratings
- **Book Detail Pages** — Full info with description, cover, author, and community reviews

### 🤖 AI-Powered (Phase 2)
- **Semantic Recommendation Engine** — sentence-transformers (all-MiniLM-L6-v2) + cosine similarity
- **Collaborative Filtering** — Jaccard similarity with rating-weighted scoring
- **Book Chatbot (RAG)** — Ask anything about any book, powered by Groq (GPT-OSS 120B)
- **Spoiler-Safe Mode** — Get answers without plot spoilers
- **Similar Books** — Find books semantically similar to what you're reading

### 👥 Social (Phase 3)
- **Follow System** — Follow readers, see their activity
- **Activity Feed** — Real-time feed of friends' reading activity
- **Book Clubs** — Create/join reading groups with group chat
- **Reading Challenges** — Annual reading goals with leaderboard
- **Notifications** — Alerts when someone follows you or joins your club

### 🎨 Discovery
- **Home Page** — Netflix-style discovery with sections by genre
- **Book Search** — 20M+ books via Open Library API
- **Genre Tags** — Quick discovery by Fantasy, Sci-Fi, Mystery, Romance, etc.
- **Infinite Scroll** — Endless book discovery

### 📱 Mobile App (Phase 4)
- Full React Native app with Expo Router
- Bottom tab navigation
- Same design as the website, with the moving background
- Home, Library, Ask AI, Social and Profile tabs, plus search
- Reviews, reading goals, book clubs with chat, reader pages and notifications
- Password reset, profile editing, password change and account deletion
- Same backend as web

---

## 🏗️ Architecture

```
maktaba/
├── backend/                          # FastAPI Python backend
│   └── app/
│       ├── api/routes/
│       │   ├── auth.py               # JWT auth (register, login)
│       │   ├── books.py              # Open Library integration
│       │   ├── shelves.py            # Reading shelves
│       │   ├── reviews.py            # Reviews & ratings
│       │   ├── recommendations.py    # Semantic + collaborative recs
│       │   ├── chatbot.py            # RAG chatbot (Groq)
│       │   ├── social.py             # Follow, feed, activity
│       │   ├── challenges.py         # Reading challenges
│       │   ├── clubs.py              # Book clubs + chat
│       │   └── notifications.py      # Notification system
│       ├── models/                   # SQLAlchemy models
│       │   ├── user.py / book.py / shelf.py / review.py
│       │   ├── follow.py / activity.py / notification.py
│       │   ├── challenge.py / club.py
│       ├── services/
│       │   ├── book_service.py       # Open Library API
│       │   ├── recommendation_service.py  # Embeddings + CF
│       │   ├── chatbot_service.py    # RAG + Groq LLM
│       │   └── auth_service.py       # bcrypt + JWT
│       └── core/                     # Config, security, deps
│
├── frontend/                         # Next.js 14 web app
│   └── src/
│       ├── app/
│       │   ├── page.tsx              # Landing (grain gradient)
│       │   ├── home/                 # Netflix-style home
│       │   ├── dashboard/            # Library management
│       │   ├── book/[id]/            # Book detail
│       │   ├── chat/                 # AI chatbot
│       │   ├── profile/              # User stats
│       │   ├── social/               # Feed & discovery
│       │   ├── clubs/                # Book clubs
│       │   └── challenges/           # Reading challenges
│       ├── components/
│       │   ├── BookSkeleton.tsx      # Loading skeleton
│       │   ├── MobileNav.tsx         # Mobile navigation
│       │   └── InfiniteBooks.tsx     # Infinite scroll
│       ├── lib/api.ts                # Axios client
│       └── store/authStore.ts        # Zustand auth state
│
└── mobile/                           # React Native (Expo)
    └── app/
        ├── (auth)/login.tsx          # Login screen
        ├── (auth)/register.tsx       # Register screen
        ├── (tabs)/home.tsx           # Home with book sections
        ├── (tabs)/social.tsx         # Activity and readers
        ├── search.tsx                # Book discovery
        ├── clubs/                    # Book clubs and their chat
        ├── (tabs)/library.tsx        # Reading shelves
        ├── (tabs)/chat.tsx           # AI chatbot
        ├── (tabs)/profile.tsx        # User profile & stats
        └── book/[id].tsx             # Book detail
```

---

## 🛠️ Tech Stack

### Backend
| Technology | Version | Purpose |
|---|---|---|
| **FastAPI** | 0.110+ | REST API framework |
| **SQLAlchemy** | 2.x | ORM + migrations |
| **PostgreSQL** | 16 | Primary database (Supabase) |
| **bcrypt** | 4.0.1 | Password hashing |
| **python-jose** | 3.3.0 | JWT tokens |
| **httpx** | 0.27+ | Async HTTP client |
| **sentence-transformers** | latest | Semantic embeddings |
| **Groq SDK** | latest | LLM API |

### Frontend (Web)
| Technology | Version | Purpose |
|---|---|---|
| **Next.js** | 14 (App Router) | React framework |
| **TypeScript** | 5.x | Type safety |
| **Tailwind CSS** | 3.x | Styling |
| **Zustand** | 5.x | State management |
| **Axios** | 1.7+ | HTTP client |
| **react-hot-toast** | 2.x | Notifications |

### Mobile
| Technology | Version | Purpose |
|---|---|---|
| **React Native** | 0.79+ | Mobile framework |
| **Expo** | 57 | Development platform |
| **Expo Router** | 57 | File-based navigation |
| **expo-linear-gradient** | latest | Gradient effects |
| **expo-secure-store** | latest | Secure token storage |

### Infrastructure (100% Free)
| Service | Purpose | Cost |
|---|---|---|
| **Vercel** | Frontend hosting | Free |
| **Render** | Backend API | Free |
| **Supabase** | PostgreSQL + Auth | Free (500MB) |
| **Groq API** | LLM inference | Free tier |
| **Open Library** | 20M+ books data | Free |
| **GitHub** | Code + CI/CD | Free |

---

## 🤖 AI & ML Pipeline

### Recommendation Engine
```
User reading history (shelves + reviews)
           ↓
sentence-transformers (all-MiniLM-L6-v2)
   → 384-dimensional dense vectors
           ↓
Cosine similarity against all books
   + Rating boost (average_rating)
   + Recency boost (publish_year > 2010)
           ↓
Collaborative filtering (Jaccard + rating agreement)
           ↓
Hybrid ranking → top 10 personalized recommendations
```

### Book Chatbot (RAG)
```
User question
      ↓
Book context retrieval
  (title, authors, description, genres, ratings)
      ↓
System prompt construction
  + Spoiler-safe mode toggle
      ↓
Groq API → GPT-OSS 120B
      ↓
Grounded, accurate answer
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- Supabase account (free)
- Groq API key (free at console.groq.com)

### 1. Clone the repo
```bash
git clone https://github.com/mohamedazizjmal/maktaba.git
cd maktaba
```

### 2. Backend setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `.env`:
```env
DATABASE_URL=postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres
# Make one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
GROQ_API_KEY=gsk_your_groq_key_here
# For "Forgot password" emails: a free brevo.com key, and a sender address confirmed there
BREVO_API_KEY=
MAIL_FROM=
# Where links in emails point (default: the live site)
FRONTEND_URL=http://localhost:3000
```

Run:
```bash
uvicorn app.main:app --reload --port 3500
```

Test, on a throwaway database (needs Docker):
```bash
docker run --rm -d --name maktaba-tests -p 55432:5432 -e POSTGRES_PASSWORD=test -e POSTGRES_DB=maktaba_test postgres:16
pip install pytest
pytest
docker stop maktaba-tests
```

### 3. Frontend setup
```bash
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:3500/api" > .env.local
npm run dev
```

### 4. Mobile setup
```bash
cd mobile
npm install
npx expo start
# Scan QR code with Expo Go app

# Build an Android APK (needs a free Expo account)
npx eas-cli@latest build -p android --profile preview
```

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Login → JWT token |
| `GET` | `/api/auth/me` | Current user profile |

### Books
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/books/search?q={query}` | Search Open Library |
| `POST` | `/api/books/save?ol_id={id}` | Save book to DB |
| `GET` | `/api/books/{id}` | Book details |
| `POST` | `/api/books/refresh-all` | Update all books metadata |

### Shelves
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/shelves/` | Add book to shelf |
| `GET` | `/api/shelves/` | Get user's shelves |
| `PATCH` | `/api/shelves/{id}` | Update shelf status |
| `DELETE` | `/api/shelves/{id}` | Remove from shelf |

### Reviews
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/reviews/` | Write review |
| `GET` | `/api/reviews/me` | My reviews |
| `GET` | `/api/reviews/book/{id}` | Book's reviews |
| `DELETE` | `/api/reviews/{id}` | Delete review |

### AI Features
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/recommendations/` | Hybrid AI recommendations |
| `GET` | `/api/recommendations/similar/{id}` | Similar books |
| `GET` | `/api/recommendations/popular` | Popular books |
| `POST` | `/api/chatbot/` | Chat about any book |

### Social
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/social/follow/{id}` | Follow/unfollow |
| `GET` | `/api/social/feed` | Activity feed |
| `GET` | `/api/social/following` | Following list |
| `GET` | `/api/social/users/search?q=` | Search users |

### Clubs & Challenges
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/clubs/` | Create club |
| `GET` | `/api/clubs/` | Discover clubs |
| `POST` | `/api/clubs/{id}/join` | Join/leave club |
| `POST` | `/api/clubs/{id}/messages` | Send message |
| `POST` | `/api/challenges/` | Set reading goal |
| `GET` | `/api/challenges/leaderboard` | Global leaderboard |

### Notifications
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/notifications/` | Get notifications |
| `GET` | `/api/notifications/unread-count` | Unread count |
| `PATCH` | `/api/notifications/read-all` | Mark all as read |

---

## 🗺️ Roadmap

| Phase | Status | Features |
|---|---|---|
| Phase 1 — Foundation | ✅ Done | Auth, Books, Shelves, Reviews |
| Phase 2 — AI Features | ✅ Done | Recommendations, Chatbot, Semantic Search |
| Phase 3 — Social | ✅ Done | Follow, Feed, Clubs, Challenges, Notifications |
| Phase 4 — Mobile | ✅ Done | React Native app (Expo) |
| Phase 5 — Advanced | 🔜 Planned | Fine-tuned models, push notifications, offline mode |

---

## 🤝 Contributing

```bash
# Fork the repo
git clone https://github.com/mohamedazizjmal/maktaba.git

# Create feature branch
git checkout -b feature/your-feature

# Make changes and commit
git commit -m "Add your feature"

# Push and open PR
git push origin feature/your-feature
```

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 👨‍💻 Author

<div align="center">

**Mohamed Aziz Jmal**

🎓 First-year Engineering Student — ESSAI, Tunis, Tunisia  
🤖 Member of ASIA (Association de la Statistique et de l'Intelligence Artificielle)  
💼 GitHub: [@mohamedazizjmal](https://github.com/mohamedazizjmal)

---

**Built with ❤️ using Next.js · FastAPI · PostgreSQL · sentence-transformers · Groq · React Native**

⭐ **Star this repo if you find it useful!**

</div>
