#!/bin/bash
# Container start: write settings from the environment, start the helper
# loops, then run uWSGI.
set -e
cd /srv/pydj

# Build gbsfm/other_settings.py from environment variables, unless one has
# been mounted into the container.
if [ ! -f gbsfm/other_settings.py ]; then
  python - <<'EOF'
import os
keys = ['DATABASE_HOST', 'DATABASE_USERNAME', 'DATABASE_PASSWORD', 'SECRET_KEY',
        'SA_USERNAME', 'SA_PASSWORD', 'NEXT_PASSWORD', 'DRONE_CI']
missing = [k for k in ('DATABASE_HOST', 'DATABASE_USERNAME', 'DATABASE_PASSWORD', 'SECRET_KEY')
           if not os.environ.get(k)]
if missing:
    raise SystemExit('entrypoint: missing required environment variables: ' + ', '.join(missing))
with open('gbsfm/other_settings.py', 'w') as f:
    for k in keys:
        f.write(f'{k} = {os.environ.get(k, "")!r}\n')
EOF
  chmod 600 gbsfm/other_settings.py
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
