"""Shared settings for the Python helper scripts, read from the environment."""
import os

import pymysql.cursors

ICES_HOST = os.environ.get('ICES_HOST', 'ices')


def connect():
  return pymysql.connect(host=os.environ['DATABASE_HOST'],
                         user=os.environ['DATABASE_USERNAME'],
                         password=os.environ['DATABASE_PASSWORD'],
                         db=os.environ.get('DATABASE_NAME', 'gbsfm'),
                         charset='utf8',
                         cursorclass=pymysql.cursors.DictCursor,
                         autocommit=True)
