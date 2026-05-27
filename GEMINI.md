# HiranyaAPI Project Instructions

This document outlines the architecture, coding standards, and development workflows for the Hiranya backend API.

## Architecture: Service-Oriented Layered Pattern

We follow a modular, "AI-ready" Service-Oriented Architecture. The goal is to keep core business logic isolated from transport layers (HTTP, AI Tools, CLI).

### Feature Structure
Each domain feature lives in `src/features/[feature_name]/` and follows this structure:

- **`services/`**: Pure business logic and database interactions. Functions here should NOT know about `req`, `res`, or HTTP status codes. They return data or throw errors.
- **`controllers/`**: HTTP Adapters. They unwrap Express requests, call the appropriate service, and format the HTTP response.
- **`routes/`**: Express route definitions. They bind endpoints to controllers and shared validation schemas.
- **`schemas/`**: Shared validation logic using **Zod**. These schemas are used by routes, AI tools, and frontend types.
- **`tools/`**: AI Tool Adapters. They define how an LLM can call the service layer directly.

### Request Flow
`User/AI -> Adapter (Controller/Tool) -> Service -> Database (Drizzle)`

---

## Technical Standards

### 1. Database & ORM
- We use **Drizzle ORM** with PostgreSQL.
- Schema definitions are centralized in `src/db/schema/schema.ts`.
- Always use the `db` singleton exported from `src/db/index.ts`.

### 2. Validation
- **Zod** is mandatory for all input validation.
- Use the `validateResource` middleware in routes to enforce schemas.
- Schemas should be shared between HTTP adapters and AI tool definitions.

### 3. Error Handling
- Use the `asyncHandler` wrapper for all Express controllers to catch errors automatically.
- Throw instances of `BaseError` (found in `src/utils/baseError.ts`) for consistent API responses.
- Use the `HTTP_STATUS` constant for status codes.

### 4. Logging
- Use the `logger` singleton (Pino) from `src/utils/logger.ts`.
- Prefer `logger.debug` for trace-level info and `logger.info` for high-level events.

---

## Development Workflows

### Adding a New Feature
1. Define the table in `src/db/schema/schema.ts`.
2. Run migrations (if applicable).
3. Create the feature folder structure.
4. Implement the **Service** first (core logic).
5. Add **Zod Schemas** for inputs.
6. Implement the **HTTP Adapter** (Controller & Routes).
7. (Optional) Implement the **AI Tool Adapter** if the feature should be accessible by an agent.
8. Register the new routes in `src/app.ts`.

### Running the API
- Development: `npm run dev` (uses tsx with watch mode).
- Port: Defaults to `3000` (configurable via `.env`).
