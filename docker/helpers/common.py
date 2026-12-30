"""Shared code for the Python helper scripts. Settings come from the
environment."""
import os
import socket

import pymysql.cursors

ICES_HOST = os.environ.get('ICES_HOST', 'ices')
ICES_PORT = 1234


def connect():
  return pymysql.connect(host=os.environ['DATABASE_HOST'],
                         user=os.environ['DATABASE_USERNAME'],
                         password=os.environ['DATABASE_PASSWORD'],
                         database=os.environ.get('DATABASE_NAME', 'gbsfm'),
                         charset='utf8',
                         cursorclass=pymysql.cursors.DictCursor,
                         autocommit=True)


def ices_command(command, timeout=5):
  """Send one command to the ices/liquidsoap telnet interface and return the
  reply (everything until ices closes the connection after 'quit')."""
  with socket.create_connection((ICES_HOST, ICES_PORT), timeout=timeout) as sock:
    sock.sendall(command.encode('utf-8') + b'\nquit\n')
    reply = b''
    while chunk := sock.recv(4096):
      reply += chunk
  return reply.decode('utf-8', errors='replace')
