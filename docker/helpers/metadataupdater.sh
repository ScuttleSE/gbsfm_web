#!/bin/sh
# Pushes the now-playing title to every icecast mount every 10 s.
ICECAST_URL="${ICECAST_URL:-http://ices:8000}"
SITE_URL="${SITE_URL:-http://127.0.0.1:9000}"

while true
do
	TRACKTAG=$(curl -s "$SITE_URL/api/pltitle2?userid=$META_USER&key=$META_KEY")
	for mount in 96 128 192 256 320
	do
		curl -s -G -u "$ICECAST_ADMIN" \
			--data "mount=/$mount" \
			--data "mode=updinfo" \
			--data-urlencode "song=$TRACKTAG" \
			"$ICECAST_URL/admin/metadata" >/dev/null
	done
	sleep 10
done
