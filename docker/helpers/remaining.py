#!/opt/venv/bin/python
"""Writes the now-playing progress (percent played) to the cue file the site
reads for its progress bar, once a second."""
import time

import pymysql

import common

cuefile = '/remaining/ices2.cue'

connection = None
last_error = object()  # so the first state is always logged

while True:
    try:
        if connection is None:
            connection = common.connect()
        query = connection.cursor()
        query.execute("SELECT playlist_song.length \
                       FROM playlist_playlistentry \
                       INNER JOIN playlist_song \
                       ON playlist_playlistentry.song_id = playlist_song.id \
                       WHERE playlist_playlistentry.playing = 1")
        queryresult = query.fetchone()

        telnetresult = common.ices_command('96.remaining')

        percent = 100 - (float(telnetresult.split()[0]) / int(queryresult['length']) * 100)
        with open(cuefile, 'w') as f:
            f.write('dummyline1\ndummyline2\ndummyline3\ndummyline4\n')
            f.write(str(percent))
            f.write('\n0\ndummyline7\ndummyline8')
        error = None
    except Exception as e:
        error = f'{type(e).__name__}: {e}'
        if isinstance(e, pymysql.err.Error) and connection is not None:
            try:
                connection.close()
            except Exception:
                pass
            connection = None  # reconnect on the next round

    # Log only when the state changes, not once a second.
    if error != last_error:
        print(f'remaining: {error}' if error else 'remaining: ok', flush=True)
        last_error = error
    time.sleep(1)
