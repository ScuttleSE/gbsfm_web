#!/opt/venv/bin/python
"""Writes the top-10 lists shown on the stats page to /tmp. Runs once at
start-up and then daily at 02:30."""
import time

import schedule

import common

TOP_SONGS = "SELECT COUNT(o.song_id) AS count, o.song_id, s.title AS song, \
                    ar.`name` AS artist, al.`name` AS album, ar.id AS artist_id, al.id AS album_id \
             FROM playlist_oldplaylistentry AS o \
             INNER JOIN playlist_song AS s ON o.song_id = s.id \
             INNER JOIN playlist_artist AS ar ON s.artist_id = ar.id \
             INNER JOIN playlist_album AS al ON s.album_id = al.id \
             GROUP BY o.song_id \
             ORDER BY count DESC \
             LIMIT 10"

TOP_ADDERS = "SELECT count(o.adder_id) AS count, u.username, o.adder_id \
              FROM playlist_oldplaylistentry AS o \
              INNER JOIN auth_user AS u ON o.adder_id = u.id \
              {where} \
              GROUP BY o.adder_id \
              ORDER BY count DESC \
              LIMIT 10"

# User 703 is excluded from the uploader lists.
TOP_UPLOADERS = "SELECT COUNT(s.uploader_id) AS count, s.uploader_id, u.username \
                 FROM playlist_song AS s \
                 INNER JOIN auth_user AS u ON s.uploader_id = u.id \
                 WHERE s.uploader_id <> 703 {where} \
                 GROUP BY s.uploader_id \
                 ORDER BY count DESC \
                 LIMIT 10"

LISTS = {
    'top10dongs_alltime': TOP_SONGS,
    'top10adders_alltime': TOP_ADDERS.format(where=''),
    'top10adders_30days': TOP_ADDERS.format(
        where='WHERE addtime BETWEEN date_sub(now(), INTERVAL 1 MONTH) AND now()'),
    'top10adders_year': TOP_ADDERS.format(
        where='WHERE addtime BETWEEN date_sub(now(), INTERVAL 1 YEAR) AND now()'),
    'top10uploaders_alltime': TOP_UPLOADERS.format(where=''),
    'top10uploaders_30days': TOP_UPLOADERS.format(
        where='AND s.add_date BETWEEN date_sub(now(), INTERVAL 1 MONTH) AND now()'),
    'top10uploaders_year': TOP_UPLOADERS.format(
        where='AND s.add_date BETWEEN date_sub(now(), INTERVAL 1 YEAR) AND now()'),
}


def updatelists():
    connection = common.connect()
    try:
        for name, sql in LISTS.items():
            query = connection.cursor()
            query.execute(sql)
            with open(f'/tmp/{name}.json', 'w') as f:
                f.write(str(query.fetchall()))
    finally:
        connection.close()


def safe_updatelists():
    try:
        updatelists()
        print('updatelists: top lists written', flush=True)
    except Exception as e:  # keep the daily schedule alive if one run fails
        print(f'updatelists: failed: {e}', flush=True)


safe_updatelists()
schedule.every().day.at("02:30").do(safe_updatelists)

while True:
    schedule.run_pending()
    time.sleep(10)
