#!/bin/bash
{ echo -n; sleep 1; echo "320.skip"; } | telnet "${ICES_HOST:-ices}" 1234
