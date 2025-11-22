# NestJS User API

## Project Overview

This is a robust REST API backend service built with NestJS, designed for comprehensive user management and secure JWT-based authentication.

## Features

*   User registration and authentication
*   JWT-based access control
*   User profile management (CRUD operations)
*   Password hashing with bcrypt

## Technology Stack

*   **Framework:** NestJS 10.x (Node.js/TypeScript)
*   **HTTP Server:** Fastify
*   **Database:** PostgreSQL with TypeORM
*   **Authentication:** JWT with Passport.js
*   **Password Security:** bcrypt
*   **Language:** TypeScript
*   **Runtime:** Node.js v18+

## Server Configuration

*   **Port:** `3000`
*   **Host:** `0.0.0.0` (listens on all network interfaces)

## Prerequisites

Before you begin, ensure you have the following installed:

*   Node.js (v18 or higher)
*   npm or Yarn (package manager)
*   PostgreSQL (database server)

## Getting Started

Follow these steps to set up and run the project locally.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-directory>
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Variables

Create a `.env` file in the root directory of the project and add the following environment variables. Replace the placeholder values with your actual configuration.

```env
DATABASE_URL="postgresql://user:password@host:port/database"
JWT_SECRET="your_jwt_secret_key"
```

### 4. Database Setup

Run database migrations to create the necessary tables:

```bash
npm run typeorm migration:run
# or
yarn typeorm migration:run
```

You can also seed initial data (if seeders are configured):

```bash
npm run seed
# or
yarn seed
```

### 5. Running the Application

**Development Mode:**

```bash
npm run start:dev
# or
yarn start:dev
```

This will start the application with hot-reloading.

**Production Mode:**

First, build the application:

```bash
npm run build
# or
yarn build
```

Then, start the compiled application:

```bash
npm run start
# or
yarn start
```

## API Endpoints

### Authentication Endpoints

*   `POST /auth/login`: Authenticates a user and returns JWT tokens.
*   `POST /auth/register`: Registers a new user.
*   `GET /auth/me`: Retrieves the profile of the currently authenticated user.
*   `POST /auth/refresh`: Refreshes an expired JWT access token using a refresh token.
*   `POST /auth/logout`: Invalidates the current user session (client-side token discard).

### User Management Endpoints (Protected by JWT)

*   `POST /users`: Creates a new user.
*   `GET /users`: Retrieves a list of all users.
*   `GET /users/:id`: Retrieves a user by their ID.
*   `PATCH /users/:id`: Updates an existing user's information by ID.
*   `DELETE /users/:id`: Deletes a user by their ID.

## Project Structure

```
backend/
├── src/
│   ├── auth/               # Authentication module (login, logout, JWT strategy)
│   ├── profiles/           # User profiles module (CRUD, entities, DTOs)
│   ├── users/              # User management module (CRUD, entities, DTOs)
│   ├── app.module.ts       # Root application module
│   └── main.ts             # Application entry point
├── package.json            # Project dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── .env                    # Environment variables
```
