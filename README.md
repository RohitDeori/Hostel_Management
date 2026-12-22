fullstack-devops-app/
├── .github/
│   └── workflows/
│       └── ci-cd.yml
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   └── redis.js
│   ├── controllers/
│   │   └── userController.js
│   ├── middleware/
│   │   ├── errorMiddleware.js
│   │   ├── idempotencyMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   ├── userMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   └── User.js
│   ├── routes/
│   │   └── userRoutes.js
│   ├── tests/
│   │   └── user.test.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── logger.js
│   │   └── sendEmail.js
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.ts
│   │   │   └── index.ts
│   │   ├── app/
│   │   │   ├── dashboard/
│   │   │   │   └── page.js
│   │   │   ├── login/
│   │   │   │   └── page.js
│   │   │   ├── signup/
│   │   │   │   └── page.js
│   │   │   ├── favicon.ico
│   │   │   ├── globals.css
│   │   │   ├── layout.js
│   │   │   └── page.js
│   │   └── context/
│   │       └── AuthContext.jsx
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── nginx/
│   └── default.conf
├── .env.example
├── .gitignore
├── docker-compose.override.yml
└── docker-compose.yml