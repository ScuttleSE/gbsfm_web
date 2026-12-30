#!/opt/venv/bin/python
"""Writes the now-playing progress (percent played) to the cue file the site
reads for its progress bar, once a second."""
import telnetlib
import time

import dbconfig

cuefile = '/remaining/ices2.cue'

connection = dbconfig.connect()

while True:
    query = connection.cursor()
    query.execute("SELECT playlist_song.length \
                   FROM playlist_playlistentry \
                   INNER JOIN playlist_song \
                   ON playlist_playlistentry.song_id = playlist_song.id \
                   WHERE playlist_playlistentry.playing = 1")
    queryresult = query.fetchone()
    tn = telnetlib.Telnet(dbconfig.ICES_HOST, 1234)
    tn.write(b'96.remaining\n')
    tn.write(b'quit\n')
    telnetresult = tn.read_all().decode('ascii')

    try:
        with open(cuefile, 'w') as f:
            f.write('dummyline1\ndummyline2\ndummyline3\ndummyline4\n')
            f.write(str(100 - (float(telnetresult.split()[0]) / int(queryresult['length']) * 100)))
            f.write('\n0\ndummyline7\ndummyline8')
    except (ValueError, TypeError, IndexError):
        print('Oopsie')
    time.sleep(1)
