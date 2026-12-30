#!/bin/bash
# Container start: check the configuration, then hand over to supervisord.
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

# supervisord runs uWSGI and the helper loops (see docker/supervisord.conf).
exec supervisord -c /etc/supervisord.conf
