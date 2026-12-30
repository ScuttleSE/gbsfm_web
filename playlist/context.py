# -*- coding: utf-8 -*-

from playlist.utils import gbsfmListenerCount
from playlist.cue import CueFile
from playlist.models import PlaylistEntry, Rating, SongReport, SongEdit

from django.db import connection
from django.conf import settings

def siteEffectContextProcessor(request):
  """The site effects (snow, ...) that master.html loads, see /effects."""
  import json, time
  from playlist.effects import EFFECTS, page_effects
  # Not on /effects itself: there the preview frame shows them.
  if request.resolver_match and request.resolver_match.url_name == 'effects':
    return {}
  always, upcoming, preview = page_effects(request)
  loaded = {entry[0] for entry in upcoming} | set(always)
  names = [name for name in EFFECTS if name in loaded]  # scripts to load
  if not names:
    return {}
  return {
    'site_effects': names,
    'site_effects_csv': ','.join(always),
    # Times in milliseconds since 1970, like JavaScript's Date.now(), and
    # the random schedule an entry belongs to, if any.
    'site_effects_schedule': json.dumps([[name, int(start.timestamp() * 1000), int(end.timestamp() * 1000)]
                                         + ([group] if group else [])
                                         for name, start, end, group in upcoming]),
    'site_effects_now': int(time.time() * 1000),
    'site_effects_labels': json.dumps({name: EFFECTS[name] for name in names}),
    'site_effects_preview': preview,
  }

def listenersContextProcessor(request):
  if not request.user.is_authenticated: return {}
  return {
    'gbsfm_listeners': gbsfmListenerCount()
  }

def newReportsContextProcessor(request):
  if not request.user.has_perm('playlist.approve_reports'): return {}

  if SongReport.objects.filter(approved=False, denied=False):
    return {'new_reports': True}
  else:
    return {'new_reports': False}

def newEditsContextProcessor(request):
  if not request.user.has_perm("playlist.view_edits"): return {}

  if SongEdit.objects.filter(applied=False, denied=False):
    return {'new_edits': True}
  else:
    return {'new_edits': False}

def positionContextProcessor(request):
  if not request.user.is_authenticated: return {}
  #cue = CueFile(settings.LOGIC_DIR + "/ices.cue")
  cue = CueFile("/remaining/ices2.cue")
  d = {}
  try:
    now_playing = PlaylistEntry.objects.nowPlaying().song
  except PlaylistEntry.DoesNotExist:
    d['song_position'] = d['song_progress'] = d['song_length'] = 0
  else:
    d['song_position'] = cue.getTime(now_playing)
    d['song_progress'] = cue.getProgress()*100 #percentagise
    d['song_length'] = now_playing.length
  return d

def commentProcessor(request):
  if not request.user.is_authenticated: return {}
  try:
    now_playing = PlaylistEntry.objects.nowPlaying().song
  except PlaylistEntry.DoesNotExist:
    return []
  comments = []
  last_comment = 0
  for comment in now_playing.comments.all().order_by("-datetime"):
    html_title = "Made on %s" % comment.datetime.strftime("%d %b %Y")
    details = {
      'body': comment.text,
      'time': comment.datetime.strftime("%H:%M"),
      'html_title': html_title,
      'commenter': comment.user.username
    }
    last_comment = max((last_comment, comment.id))
    comments.append(details)

  return {'curr_comments': comments, 'last_comment': last_comment}

def nowPlayingContextProcessor(request):
  if not request.user.is_authenticated: return {}
  try:
    now_playing = PlaylistEntry.objects.nowPlaying().song
    try:
      user_vote =  int(now_playing.ratings.get(user=request.user).score)
    except Rating.DoesNotExist:
      user_vote = 0
    return {
      'now_playing': now_playing,
      'user_vote': user_vote,
      'accuracy': 1 #for average score
    }
  except PlaylistEntry.DoesNotExist:
    return {}  #fun fallback to avoid errors




def SQLLogContextProcessor(request):

  time = 0.0
  for q in connection.queries:
    time += float(q['time'])
  show_queries = settings.SHOW_QUERIES
  return {'sqllog':connection.queries,'sqlcount':len(connection.queries),'sqltime':time, 'show_queries':show_queries}
