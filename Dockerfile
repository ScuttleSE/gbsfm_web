# gbs.fm website: Django app served by uWSGI on port 9000, plus the helper
# loops that feed listener counts, now-playing metadata, the progress bar,
# jingles and the stats page.
#
# The image contains no secrets. All credentials come from environment
# variables at runtime (see .env.example).

FROM python:3.12-slim AS build

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        build-essential pkg-config default-libmysqlclient-dev libpcre2-dev && \
    rm -rf /var/lib/apt/lists/*

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r /tmp/requirements.txt


FROM python:3.12-slim

# ffmpeg/libopenmpt0: ffprobe for uploads. psmisc: killall, used by /g2admin.
# telnet/curl: helper scripts talking to ices. libpcre2: uWSGI log-drain.
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        libmariadb3 libpcre2-8-0 ffmpeg libopenmpt0 psmisc telnet curl && \
    rm -rf /var/lib/apt/lists/*

COPY --from=build /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    DJANGO_SETTINGS_MODULE=gbsfm.settings

WORKDIR /srv/pydj
COPY . /srv/pydj

# collectstatic only needs settings to import; give it throwaway values.
RUN DATABASE_HOST=x DATABASE_USERNAME=x DATABASE_PASSWORD=x SECRET_KEY=build NEXT_PASSWORD=x \
    python manage.py collectstatic --noinput

# The app calls these by absolute path under /home/gbsfm.
RUN mkdir -p /home/gbsfm /srv/music /srv/logs /srv/ftpdir /remaining && \
    cp docker/helpers/* /home/gbsfm/ && \
    cp docker/supervisord.conf /etc/supervisord.conf && \
    chmod +x /home/gbsfm/* docker/entrypoint.sh && \
    touch /home/gbsfm/listeners.txt

EXPOSE 9000

# /login renders the now-playing box, so this also checks the database.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -fsS -o /dev/null http://127.0.0.1:9000/login || exit 1

ENTRYPOINT ["/srv/pydj/docker/entrypoint.sh"]
