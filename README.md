# Planty

A watering and feeding schedule for your houseplants, at [planty.arnodece.com](https://planty.arnodece.com).

- `backend`: ASP.NET Core on .NET 10, with PostgreSQL
- `frontend/web`: React and Vite
- `frontend/android`: early Android app

## Running it on your computer

```
cd backend
dotnet run --project src/Planty.API/Planty.API.csproj --launch-profile http
```

```
cd frontend/web
npm install
npm run dev
```

This uses a SQLite file, `plants.db`. Delete it after a change to the database model.

## Running it on a server

Copy `.env.example` to `.env`, fill it in, and run `docker compose up -d --build`. New migrations run when the backend starts, so make a backup first:

```
docker exec planty-postgres pg_dump -U planty plantydb > backup.sql
```

## Changing the database

Migrations are written for PostgreSQL. Create them with a PostgreSQL connection string in `ConnectionStrings__DefaultConnection`:

```
dotnet ef migrations add <Name> --project src/Planty.Infrastructure --startup-project src/Planty.API
```

Commit the migration files. The server needs exactly the ones that are in Git.

## Tests

```
cd backend
dotnet test
```
