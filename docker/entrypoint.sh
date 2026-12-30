#!/bin/bash
# Container start: check the configuration, start the helper loops, then run
# uWSGI.
set -e
cd /srv/pydj

# Django and the helper scripts read these from the environment.
missing=()
for var in DATABASE_HOST DATABASE_USERNAME DATABASE_PASSWORD SECRET_KEY NEXT_PASSWORD; do
  [ -n "${!var}" ] || missing+=("$var")
done
if [ ${#missing[@]} -gt 0 ]; then
  echo "entrypoint: missing required environment variables: ${missing[*]}" >&2
  exit 1
fi

touch /home/gbsfm/listeners.txt

# Helper loops. /g2admin finds and restarts these by script name.
nohup /home/gbsfm/listeners.sh >/dev/null 2>&1 &
nohup /home/gbsfm/metadataupdater.sh >/dev/null 2>&1 &
nohup /home/gbsfm/remaining.py >/dev/null 2>&1 &
nohup /home/gbsfm/playjingle.py >/dev/null 2>&1 &
nohup /home/gbsfm/updatelists.py >/dev/null 2>&1 &

uwsgi --ini server_config/pydj_uwsgi.ini
exec tail -F /srv/logs/uwsgi.log
