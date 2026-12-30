# gbsfm_web
The gbs.fm website: a Django app served by uWSGI, plus the helper loops that
keep the stream metadata, listener count, progress bar, jingles and stats page
up to date. Everything runs in one container.

You'll also need:

* A MySQL/MariaDB database with the proper schema (Contact me privately to get a copy)
* A Liquidsoap-based streamer (`ices` on the same Docker network)
* A reverse proxy in front of it (gbs.fm uses Caddy, as a separate compose project)
* Discord and IRC-bots (to come)

## Deploying with Docker

The container joins the external Docker network `gbsfm`, where it reaches
`mariadb` and `ices` and where the reverse proxy reaches it as `gbsfm-web:9000`.

```sh
git clone https://github.com/ScuttleSE/gbsfm_web.git && cd gbsfm_web
git checkout python3
cp .env.example .env && chmod 600 .env   # fill in the values
docker compose build --pull
docker compose up -d
```

To update: `git pull && docker compose build --pull && docker compose up -d`.

- Logs: `docker compose logs -f` (uWSGI, the helpers and supervisord).
- Helper status: `docker exec gbsfm-web supervisorctl status`, or `/g2admin`.
- Configuration: every variable is described in `.env.example`.

## Local development

Copy `other_settings.py.example` to `gbsfm/other_settings.py` and fill it in,
or set the same names as environment variables.
