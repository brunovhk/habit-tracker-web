# Deploy with Docker Compose

One Compose project runs the database, the API and the web app. A reverse proxy on the host serves the web app and the API on two subdomains over HTTPS.

The examples use `habit-tracker.example.com` and `habit-tracker-api.example.com`. Use your own names, and keep both under the same root domain: the sign-in cookie is `SameSite=Strict`.

## 1. Before you start

- Point the DNS of both subdomains to the server.
- Clone both repositories side by side:

```bash
mkdir -p /srv/habit-tracker && cd /srv/habit-tracker
git clone https://github.com/brunovhk/habit-tracker-api.git
git clone https://github.com/brunovhk/habit-tracker-web.git
```

## 2. Start the containers

Copy [`compose.env.example`](compose.env.example) to `.env` next to [`compose.yaml`](compose.yaml), then set the two addresses, the two directories, `POSTGRES_PASSWORD`, `JWT_SECRET` and `DEMO_PASSWORD`:

```bash
cd /srv/habit-tracker/habit-tracker-web/deploy
cp compose.env.example .env
docker compose up -d --build
```

A server panel with a Compose screen works too: paste the two files there.

The first run builds the images and takes a few minutes. Then create the demo account:

```bash
docker exec habit-tracker-api-1 npm run db:seed:prod
```

## 3. Reverse proxy and HTTPS

The API and the web app listen on the loopback interface only. Add one HTTPS site per subdomain that forwards to them:

| Site                            | Proxy target             |
| ------------------------------- | ------------------------ |
| `habit-tracker.example.com`     | `http://127.0.0.1:18101` |
| `habit-tracker-api.example.com` | `http://127.0.0.1:18100` |

The API site must send the client address, which the rate limit relies on. In Nginx:

```nginx
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

HTTPS is required: in production the sign-in cookie is only sent over a secure connection.

## 4. Check

- `https://habit-tracker-api.example.com/docs` shows Swagger UI.
- `https://habit-tracker.example.com` shows the sign-in page with the **Try the demo** card. Sign in, then reload: you should stay signed in.

## Updating

Pull both repositories first: the images are built from the files on the server, so merging on GitHub or deleting an image does not bring new code.

```bash
git -C /srv/habit-tracker/habit-tracker-api pull
git -C /srv/habit-tracker/habit-tracker-web pull
```

Then rebuild from the directory of the Compose project, so the containers are recreated from the new code:

```bash
docker compose up -d --build
```

A server panel may keep that directory readable by root only. In that case run the command as root from inside it, and stop if the `cd` fails, so it cannot pick up another Compose file:

```bash
sudo sh -c 'cd "$0" && docker compose up -d --build' "/path/to/the/compose/project"
```

## Resetting the demo account

Visitors share the demo account. The seed command deletes and recreates that account only, with a history that ends today, so schedule it once a day, for example in cron:

```cron
0 4 * * * docker exec habit-tracker-api-1 npm run db:seed:prod
```
