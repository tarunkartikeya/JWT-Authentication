# JWT-Authentication

![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.6-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-JPA-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-R3F-000000?logo=threedotjs&logoColor=white)

JWT-Authentication is an intermediate iteration in the MicroTaskHub (`mth`) Spring Boot + React full-stack lineage. It combines role/menu/task CRUD APIs backed by PostgreSQL with an interactive `JwtLab` component and an animated React 19 frontend featuring Three.js / React Three Fiber visuals, GSAP ScrollTrigger, Lenis, Framer Motion, and Recharts.

> **Relationship to other repos:** For the most feature-complete MicroTaskHub implementation (cookie auth, logout revocation, full task CRUD), see [MicroTaskHub-PostgreSQL](https://github.com/tarunkartikeya/MicroTaskHub-PostgreSQL).

---

## Key Features

- **Backend REST API (`backend/coreservices`):**
  - User signup/signin (`POST /authservice/signup`, `POST /authservice/signin`), user info (`GET /authservice/uinfo`), and user listing (`GET /authservice/users`).
  - Interactive JWT generation and validation endpoints (`POST /authservice/jwt/generate`, `POST /authservice/jwt/validate`).
  - Role/menu CRUD and role-menu lookup (`GET /roles`, `GET /menus`, `GET /role-mappings/{role}`, `POST/DELETE /roles`, `POST/DELETE /menus`, `POST /role-mappings`).
  - Task creation, listing, and deletion with auto-generated `TASK-XXX` identifiers (`POST /taskservice/addtask`, `GET /taskservice/listtask`, `DELETE /taskservice/deletetask/{id}`).
  - Automatic schema script execution (`schema.sql` via `spring.sql.init.mode = always`).
- **Frontend Showcase (`frontend`):**
  - Interactive `JwtLab.jsx` token generator/validator UI.
  - Recharts analytics dashboards inside `Home.jsx`.
  - 3D `TaskRobot` and `ParticleFooter` built with Three.js / React Three Fiber, GSAP ScrollTrigger, Lenis smooth scrolling, Framer Motion, boot screen, and custom cursor.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Java 25, Spring Boot 4.0.6 (`war`), Spring WebMVC, Spring Data JPA, PostgreSQL, `jjwt` 0.13.0, `springdoc-openapi` 3.0.2, Maven Wrapper |
| Frontend | React 19.2, React Router DOM 7.14, Vite 8.0, Three.js 0.184, `@react-three/fiber` 9.6, GSAP 3.15, Framer Motion 12.39, Lenis 1.3, Recharts 3.8 |

*Unused declared dependencies: `spring-boot-starter-mail` (backend) and `@react-three/drei` (frontend).*

---

## System Architecture

```mermaid
flowchart LR
    UI["React 19 SPA + Three.js + JwtLab (:5173)"]
    API["Spring Boot 4.0.6 API (:8000)"]
    DB[("PostgreSQL (sec913mth)")]

    UI -->|REST + Token header| API
    API -->|Spring Data JPA + schema.sql| DB
```

---

## Project Structure

```text
JWT-Authentication/
├── backend/coreservices/
│   ├── src/main/java/mth/
│   │   ├── controller/        # UsersController, RolesController, TasksController
│   │   ├── models/            # Users, Roles, Menus, Rolesmapping, Task
│   │   ├── repository/        # UsersRepository, TaskRepository
│   │   ├── services/          # JwtService, UsersService, TaskService
│   │   ├── CoreservicesApplication.java
│   │   └── ServletInitializer.java
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   └── schema.sql
│   ├── src/test/java/mth/CoreservicesApplicationTests.java
│   ├── mvnw / mvnw.cmd
│   └── pom.xml
├── frontend/
│   ├── public/                # UI icons
│   ├── src/
│   │   ├── components/        # Home, JwtLab, LandingHero, Features, HowItWorks, TaskRobot, ParticleFooter, etc.
│   │   ├── hooks/useTextScramble.js
│   │   ├── lib/scroll.js
│   │   ├── App.jsx
│   │   └── lib.js
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Prerequisites

- **JDK 25+**
- **PostgreSQL** with database `sec913mth`
- **Node.js 18+** and `npm`

---

## Installation and Setup

```bash
git clone https://github.com/tarunkartikeya/JWT-Authentication.git
cd JWT-Authentication
```

1. Configure PostgreSQL credentials locally in `backend/coreservices/src/main/resources/application.properties` (do not commit real credentials).
2. Run backend (`http://localhost:8000`):

```bash
cd backend/coreservices
# Windows
.\mvnw.cmd spring-boot:run
# Linux / macOS
./mvnw spring-boot:run
```

3. Run frontend (`http://localhost:5173`):

```bash
cd frontend
npm install
npm run dev
```

*(Note: Full runtime execution was not performed during this audit because no local PostgreSQL instance was started.)*

---

## Environment Variables

No environment variables are currently read by the codebase. Externalize database URL/credentials and JWT signing keys before deploying.

---

## Testing and Validation

- Only the default empty `CoreservicesApplicationTests.contextLoads()` test is present.
- No integration or frontend tests exist.

---

## Critical Security Issues and Limitations

> **Warning:** Do **not** deploy this repository or reuse its keys. It is strictly an academic learning snapshot with critical security flaws.

1. **JWT signing secret exposed in client JS:** `frontend/src/components/JwtLab.jsx:12` embeds the backend's exact HMAC JWT signing secret in browser code — matching the hardcoded secret in `JwtService.java:17` across all six MicroTaskHub repositories. Rotate this secret immediately.
2. **Unauthenticated arbitrary JWT minting:** `POST /authservice/jwt/generate` requires no authentication and signs arbitrary `username`/`role` claims using the same key trusted for session verification.
3. **Privilege escalation & removed admin gate:** Signup trusts client-supplied `role`. `GET /authservice/users` dropped the `role == 3` check present in `SpringBoot-Access-Control`.
4. **Hardcoded DB credentials & plaintext passwords:** Credentials sit in `application.properties` and `Readme.txt`; passwords are stored and compared in plaintext.
5. **Unauthenticated mutations:** All `RolesController` and `TasksController` routes accept unauthenticated requests with wildcard CORS (`*`).
6. **Missing backend routes:** UI invokes `forgot-password`, `signin-alternate`, and `change-password`, which are not implemented on the backend.
7. **Entity & hygiene issues:** `Rolesmapping` declares composite `@Id` fields without `@IdClass`. `backend/coreservices/bin/` (18 files, 11 `.class`) and `frontend/_codex_backups/` (82 backup files + revert scripts) are committed in git.

---

## Future Improvements

- Immediately remove the signing secret from `JwtLab.jsx`, isolate any demo JWT signer behind a dedicated ephemeral key, and rotate the shared secret.
- Add Spring Security, BCrypt hashing, `@PreAuthorize` RBAC checks, and environment-based configuration.
- Remove `backend/coreservices/bin/` and `frontend/_codex_backups/`, and add `@IdClass` to `Rolesmapping`.
- Consolidate all MicroTaskHub iterations into one clean repository with real tests.

---

## Contributors

- **Bhavana Tarun Bala Anjani Kartikeya** (`tarunkartikeya` / `klu-2500030890`) — sole contributor in git history (2 commits).

---

## License

No `LICENSE` file is currently present in this repository. All rights reserved by the author until a license is added.
