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

# Files the helpers write, owned by the user they run as. /remaining is a
# tmpfs that Docker mounts as root.
touch /home/gbsfm/listeners.txt
chown gbsfm:gbsfm /home/gbsfm/listeners.txt /remaining

# supervisord runs uWSGI and the helper loops (see docker/supervisord.conf).
exec supervisord -c /etc/supervisord.conf
