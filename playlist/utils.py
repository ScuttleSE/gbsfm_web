# -*- coding: utf-8 -*-
import hashlib
from subprocess import Popen, PIPE
import subprocess
import re
import datetime
import json
import urllib.parse
import urllib.request

from django.conf import settings


#todo move to settings
HOME_DIR = '/srv/pydj'
GBSFM_DIR = '/home/gbsfm'
#GBSFM_DIR = '/home/joop/sites/gbsfm/gbsfm_web'

listeners =  re.compile(r'\<listeners\>(\d+)\</')
#listeners =  re.compile(r'\<CURRENTLISTENERS\>(\d+)\</')

def hashSong(file):
  """Returns sha5 hash of uploaded file. Assumes file is safely closed outside"""
  sha_hash = hashlib.new("")
  if file.multiple_chunks():
    for chunk in file.chunks():
      sha_hash.update(chunk)
  else:
    sha_hash.update(file.read())
  return sha_hash.hexdigest()


def getSong(song):
  return song.getPath()

def supervisorctl(action, program):
  """Start, stop or restart a helper loop that supervisord runs in the
  container (program names are in docker/supervisord.conf)."""
  try:
    subprocess.run(["supervisorctl", action, program],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
  except (OSError, subprocess.TimeoutExpired):
    pass

def start_metadataupdater():
  supervisorctl("restart", "metadataupdater")

def start_jingleplayer():
  supervisorctl("restart", "jingleplayer")

def stop_metadataupdater():
  supervisorctl("stop", "metadataupdater")

def start_listeners():
  supervisorctl("restart", "listeners")

def start_remaining():
  supervisorctl("restart", "remaining")

# Programs shown on /g2admin: supervisord.conf program name, description, and
# the URL names of their (re)start and stop buttons.
HELPERS = [
  ('metadataupdater', 'Keeps the metadata in the stream in step with the database. Stop it while someone livestreams.',
   'start_metadataupdater', 'stop_metadataupdater'),
  ('listeners', 'Updates the listener count on the website.', 'start_listeners', None),
  ('remaining', 'Updates the progress bar in the bottom right.', 'start_remaining', None),
  ('jingleplayer', 'Queues a jingle at :55; it plays between :00 and :10 whenever there is a gap between dongs.',
   'start_jingleplayer', None),
  ('updatelists', 'Refreshes the lists on the stats page.', None, None),
  ('uwsgi', 'The website itself.', None, None),
]

def helper_status():
  """State of each helper loop from supervisorctl, e.g.
  {'listeners': {'state': 'RUNNING', 'detail': 'pid 12, uptime 1:02:03'}}."""
  status = {helper[0]: {'state': 'UNKNOWN', 'detail': ''} for helper in HELPERS}
  try:
    output = subprocess.run(["supervisorctl", "status"], capture_output=True,
                            text=True, timeout=15).stdout
  except (OSError, subprocess.TimeoutExpired):
    return status
  for line in output.splitlines():
    parts = line.split(None, 2)
    if len(parts) >= 2 and parts[0] in status:
      status[parts[0]] = {'state': parts[1], 'detail': parts[2] if len(parts) > 2 else ''}
  return status

# Descriptions for containers that /g2admin can restart, by container name.
CONTAINER_LABELS = {
  'ices': 'The stream. If you hear bees, it is still running but cannot get new songs; a restart may help. Cuts the stream for everyone for a few seconds.',
  'linkbot': 'Shoes_Linkbot (Discord/IRC)',
  'ircbot': 'Socks (IRC)',
  'shoes-shoes-1': 'Shoes (Discord)',
}

def restarter(method, path):
  """Call the restarter container (docker/restarter). Returns the decoded JSON
  answer, or None if it is not configured or cannot be reached."""
  if not settings.RESTARTER_TOKEN:
    return None
  request = urllib.request.Request(settings.RESTARTER_URL + path, method=method,
                                   headers={'Authorization': 'Bearer ' + settings.RESTARTER_TOKEN})
  try:
    with urllib.request.urlopen(request, timeout=60 if method == 'POST' else 5) as response:
      return json.loads(response.read())
  except (OSError, ValueError):
    return None

def _parse_docker_time(value):
  # Docker gives nanoseconds, e.g. 2026-12-30T13:10:02.123456789Z
  if not value or value.startswith('0001-'):
    return None
  try:
    return datetime.datetime.strptime(value[:19], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=datetime.timezone.utc)
  except ValueError:
    return None

def _ago(moment, now):
  seconds = int((now - moment).total_seconds())
  days, seconds = divmod(seconds, 86400)
  hours, seconds = divmod(seconds, 3600)
  minutes = seconds // 60
  if days:
    return f'{days} d {hours} h'
  if hours:
    return f'{hours} h {minutes} min'
  return f'{minutes} min'

def container_status():
  """Status of the containers the restarter reports on, as a list of dicts
  for the template, or None if the restarter cannot be reached."""
  answer = restarter('GET', '/status')
  if answer is None:
    return None
  now = datetime.datetime.now(datetime.timezone.utc)
  containers = []
  for name, info in answer.items():
    started = _parse_docker_time(info.get('started_at'))
    finished = _parse_docker_time(info.get('finished_at'))
    state = info.get('state', 'unknown')
    if state == 'running' and started:
      since = f'up {_ago(started, now)} (since {started.astimezone():%d %b %H:%M})'
    elif finished:
      since = f'exit code {info.get("exit_code")}, stopped {_ago(finished, now)} ago'
    else:
      since = ''
    containers.append({
      'name': name,
      'label': CONTAINER_LABELS.get(name, ''),
      'state': state,
      'health': info.get('health'),
      'ok': state == 'running' and info.get('health') in (None, 'healthy'),
      'since': since,
      'restart_count': info.get('restart_count'),
      'image': info.get('image') or '',
      'restartable': info.get('restartable', False),
    })
  # Restartable ones (stream, bots) first, then the rest by name.
  containers.sort(key=lambda c: (not c['restartable'], c['name']))
  return containers

def restart_container(name):
  """Ask the restarter to restart a container. True if it did."""
  answer = restarter('POST', '/restart/' + urllib.parse.quote(name, safe=''))
  return bool(answer and answer.get('restarted') == name)

def getObj(table, name, oldid=None):
  #get album/artist object if it exists; otherwise create it
  try:
    entry = table.objects.get(name__exact=name)
    entry.name = name
    entry.save()
    return entry
  except table.DoesNotExist:
    t = table(name=name)
    t.save()
    return t


#def listenerCount(url):
#  try:
#    socket.setdefaulttimeout(5)
#    opener = urllib2.build_opener()
#    opener.addheaders = [('User-agent', 'Mozilla/5.0')]
#    s = opener.open(url).read()
#  except urllib2.URLError:
#    return "??"
#  try:
#    return listeners.search(s).group(1)
#  except (IndexError, AttributeError):
#    return "?"

def listenerCount():
  with open(GBSFM_DIR + '/listeners.txt', 'r') as listenerfile:
    listeners = listenerfile.read()
  listenerfile.close()
  return listeners

def gbsfmListenerCount():
  return listenerCount()

def ffprobe_tags_from_file(file):
  tags = {}
  try:
    p = Popen(["ffprobe", file], stdout=PIPE, stderr=PIPE)
    (ffOutput, ffErr) = p.communicate()
    # the output is in ffErr, weird
    durationpattern = re.compile(r"(?<=Duration\:\ )(.*?)(?=\,)")
    bitratepattern = re.compile(r"(?<=bitrate:\ )(.*?)(?=\ [a-zA-Z])")
    hours, minutes, seconds = durationpattern.search(str(ffErr))[0].split(':')
    length = round(float(hours)*60*60 + float(minutes)*60 + float(seconds))
    bitrate = round(float(bitratepattern.search(str(ffErr))[0]))
    tags['length'] = length
    tags['bitrate'] = bitrate

  except UnicodeDecodeError:
    pass
  return tags


def try_read(file):
    content = False
    try:
        f = open(file, 'r', encoding='utf-8')
        content = f.read()
    except UnicodeDecodeError:
        pass

    # try again with different encoding
    if not content:
        f = open(file, 'r', encoding='iso-8859-1')
        content = f.read()

    f.close()
    return content.encode('utf-8')
