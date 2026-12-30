#!/usr/bin/env python3
"""Lets /g2admin restart the stream (ices) and the chat bots, and show
container status, without giving the website the Docker socket.

This is the only container that has the socket. It answers two requests:

  GET  /status          state, health, start time, restart count and image of
                        the containers in RESTARTER_CONTAINERS (restartable)
                        and RESTARTER_STATUS_CONTAINERS (status only)
  POST /restart/<name>  restarts the container (docker restart); only for
                        names in RESTARTER_CONTAINERS

Both need the header "Authorization: Bearer <RESTARTER_TOKEN>". The token is
shared with gbsfm-web through the .env file.
"""
import hmac
import http.client
import json
import os
import socket
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DOCKER_SOCKET = '/var/run/docker.sock'
TOKEN = os.environ.get('RESTARTER_TOKEN', '')


def names(variable):
  return [name.strip() for name in os.environ.get(variable, '').split(',') if name.strip()]


ALLOWED = names('RESTARTER_CONTAINERS')
STATUS_ONLY = [name for name in names('RESTARTER_STATUS_CONTAINERS') if name not in ALLOWED]
PORT = int(os.environ.get('RESTARTER_PORT', '8080'))
# Seconds docker waits for a container to stop before it kills it.
STOP_TIMEOUT = 10


class DockerConnection(http.client.HTTPConnection):
  """HTTP over the Docker unix socket."""

  def __init__(self, timeout):
    super().__init__('localhost', timeout=timeout)

  def connect(self):
    self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    self.sock.settimeout(self.timeout)
    self.sock.connect(DOCKER_SOCKET)


def docker(method, path, timeout=10):
  conn = DockerConnection(timeout)
  try:
    conn.request(method, path)
    response = conn.getresponse()
    return response.status, response.read()
  finally:
    conn.close()


def container_status(name):
  """A few fields of docker inspect. Nothing else (no env, no mounts) leaves
  this container."""
  info = {'restartable': name in ALLOWED}
  status, body = docker('GET', f'/containers/{name}/json')
  if status != 200:
    info['state'] = 'missing' if status == 404 else 'unknown'
    return info
  data = json.loads(body)
  state = data.get('State', {})
  info.update({
    'state': state.get('Status', 'unknown'),
    'health': (state.get('Health') or {}).get('Status'),
    'started_at': state.get('StartedAt'),
    'finished_at': state.get('FinishedAt'),
    'exit_code': state.get('ExitCode'),
    'restart_count': data.get('RestartCount'),
    'image': data.get('Config', {}).get('Image'),
  })
  return info


class Handler(BaseHTTPRequestHandler):
  server_version = 'gbsfm-restarter'

  def authorized(self):
    given = self.headers.get('Authorization', '')
    return hmac.compare_digest(given.encode(), f'Bearer {TOKEN}'.encode())

  def reply(self, code, data):
    body = json.dumps(data).encode()
    self.send_response(code)
    self.send_header('Content-Type', 'application/json')
    self.send_header('Content-Length', str(len(body)))
    self.end_headers()
    self.wfile.write(body)

  def do_GET(self):
    if not self.authorized():
      return self.reply(403, {'error': 'forbidden'})
    if self.path != '/status':
      return self.reply(404, {'error': 'not found'})
    try:
      self.reply(200, {name: container_status(name) for name in ALLOWED + STATUS_ONLY})
    except OSError as e:
      self.reply(502, {'error': f'docker: {e}'})

  def do_POST(self):
    if not self.authorized():
      return self.reply(403, {'error': 'forbidden'})
    prefix = '/restart/'
    name = self.path[len(prefix):] if self.path.startswith(prefix) else None
    if name not in ALLOWED:
      return self.reply(404, {'error': 'not found'})
    try:
      status, body = docker('POST', f'/containers/{name}/restart?t={STOP_TIMEOUT}', timeout=STOP_TIMEOUT + 30)
    except OSError as e:
      return self.reply(502, {'error': f'docker: {e}'})
    if status == 204:
      print(f'restarted {name}', flush=True)
      return self.reply(200, {'restarted': name})
    print(f'restarting {name} failed: {status} {body[:200]!r}', flush=True)
    self.reply(502, {'error': f'docker answered {status}'})

  def log_message(self, format, *args):
    pass  # restarts are logged above; status polls would only add noise


if __name__ == '__main__':
  if not TOKEN or not ALLOWED:
    sys.exit('restarter: set RESTARTER_TOKEN and RESTARTER_CONTAINERS')
  print(f'restarter: listening on :{PORT}; restarts {", ".join(ALLOWED)}; '
        f'status only {", ".join(STATUS_ONLY) or "-"}', flush=True)
  ThreadingHTTPServer(('', PORT), Handler).serve_forever()
