#!/bin/bash
# Writes the current icecast listener count to listeners.txt every 30 s.
ICECAST_URL="${ICECAST_URL:-http://ices:8000}"

while true
do
	curl -s -u "$ICECAST_ADMIN" "$ICECAST_URL/admin/stats" | awk -F"[<>]" '{print $33}' | tr -d '\n' > /home/gbsfm/listeners.txt
	sleep 30
done
