"""Site-wide visual effects that admins choose on /effects.

Each effect is a script, playlist/images/effect-<name>.js, built on
playlist/images/effects.js. Effects are either on (Apply on /effects) or
scheduled for a time span. master.html loads the ones that are on or
scheduled and shows an on/off link in the sidebar for each visitor.
"""
import datetime
import json
import uuid
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from playlist.models import Settings

SETTINGS_KEY = 'site_effects'
PREVIEW_PARAMETER = 'effects_preview'

# name: label, in the order /effects lists them
EFFECTS = {
  'snow': 'snow',
  'leaves': 'autumn leaves',
  'hearts': 'hearts',
  'fireworks': 'fireworks',
  'blur': 'blurry',
  'mirror': 'mirrored',
  'letters': 'falling letters',
  'gremlins': 'gremlins',
  'zalgo': 'zalgo',
  'fonts': 'font roulette',
  'emoji': 'emoji creep',
  'shy': 'shy letters',
  'googly': 'googly eyes',
  'flashlight': 'flashlight',
  'ripples': 'ripples',
  'drunk': 'drunk',
  'drift': 'continental drift',
  'tilt': 'tilt',
  'melt': 'melting',
  'vhs': 'VHS',
  'bees': 'bees',
  'eater': 'letter-eater',
  'ghosts': 'ghost cursors',
  'dvd': 'DVD logo',
}


def parse(value):
  """Known effect names from a comma-separated string, in EFFECTS order."""
  given = {name.strip() for name in (value or '').split(',')}
  return [name for name in EFFECTS if name in given]


def current_effects():
  """Names of the effects every visitor sees."""
  setting = Settings.objects.filter(key=SETTINGS_KEY).first()
  return parse(setting.value if setting else '')


def set_effects(names):
  setting = Settings.objects.filter(key=SETTINGS_KEY).first() or Settings(key=SETTINGS_KEY)
  setting.value = ','.join(parse(','.join(names)))
  setting.save()


# Scheduled effects ---------------------------------------------------------
#
# Stored as JSON in Settings under SCHEDULE_KEY: a list of
#   {"id": "3f2a9c1e", "effect": "fireworks", "tz": "Europe/Stockholm",
#    "start": "2026-12-31T22:30:00+00:00", "end": "2027-01-01T00:30:00+00:00"}
# with start and end in UTC. tz is the admin's time zone when it was added,
# used to show the times the way they were entered.

SCHEDULE_KEY = 'site_effects_schedule'
MAX_SCHEDULES = 20


def _now():
  return datetime.datetime.now(datetime.timezone.utc)


def schedules():
  """All schedules for known effects, earliest start first."""
  setting = Settings.objects.filter(key=SCHEDULE_KEY).first()
  try:
    entries = json.loads(setting.value) if setting and setting.value else []
  except ValueError:
    entries = []
  result = []
  for entry in entries:
    try:
      if entry['effect'] in EFFECTS:
        entry['start_dt'] = datetime.datetime.fromisoformat(entry['start'])
        entry['end_dt'] = datetime.datetime.fromisoformat(entry['end'])
        result.append(entry)
    except (KeyError, TypeError, ValueError):
      continue
  return sorted(result, key=lambda e: e['start_dt'])


def _save_schedules(entries):
  value = json.dumps([{key: e[key] for key in ('id', 'effect', 'tz', 'start', 'end')} for e in entries])
  if len(value) > Settings._meta.get_field('value').max_length:
    raise ValueError('Too many schedules; remove some first.')
  setting = Settings.objects.filter(key=SCHEDULE_KEY).first() or Settings(key=SCHEDULE_KEY)
  setting.value = value
  setting.save()


def add_schedule(effect, start, end, tz):
  """Add a schedule. start and end are 'YYYY-MM-DDTHH:MM' in time zone tz
  (as a datetime-local field sends them). Raises ValueError with a message
  for the admin if something is wrong."""
  if effect not in EFFECTS:
    raise ValueError('Unknown effect.')
  try:
    zone = ZoneInfo(tz)
  except (ZoneInfoNotFoundError, ValueError):
    raise ValueError(f'Unknown time zone {tz!r}.')
  try:
    start_dt = datetime.datetime.fromisoformat(start).replace(tzinfo=zone).astimezone(datetime.timezone.utc)
    end_dt = datetime.datetime.fromisoformat(end).replace(tzinfo=zone).astimezone(datetime.timezone.utc)
  except ValueError:
    raise ValueError('Give both a start and an end date and time.')
  if end_dt <= start_dt:
    raise ValueError('The end must be after the start.')
  if end_dt <= _now():
    raise ValueError('That time has already passed.')
  entries = [e for e in schedules() if e['end_dt'] > _now()]  # drop ended ones
  if len(entries) >= MAX_SCHEDULES:
    raise ValueError(f'At most {MAX_SCHEDULES} schedules; remove some first.')
  entries.append({'id': uuid.uuid4().hex[:8], 'effect': effect, 'tz': tz,
                  'start': start_dt.isoformat(), 'end': end_dt.isoformat(),
                  'start_dt': start_dt, 'end_dt': end_dt})
  _save_schedules(entries)


def remove_schedule(schedule_id):
  _save_schedules([e for e in schedules() if e['id'] != schedule_id and e['end_dt'] > _now()])


def schedule_rows():
  """Schedules for the /effects page, times shown in the zone they were
  entered in."""
  now = _now()
  rows = []
  for e in schedules():
    zone = ZoneInfo(e['tz'])
    start, end = e['start_dt'].astimezone(zone), e['end_dt'].astimezone(zone)
    rows.append({
      'id': e['id'],
      'label': EFFECTS[e['effect']],
      'start': start.strftime('%a %d %b %Y %H:%M'),
      'end': end.strftime('%a %d %b %Y %H:%M') if end.date() != start.date() else end.strftime('%H:%M'),
      'tz': e['tz'],
      'status': 'ended' if e['end_dt'] <= now else 'running now' if e['start_dt'] <= now else 'upcoming',
    })
  return rows


def page_effects(request):
  """What a page needs: (always, upcoming, preview).
  always: effects that are on now (Apply on /effects).
  upcoming: [(name, start, end)] for schedules that have not ended; the page
  starts and stops these itself, so a page left open picks them up.
  Admins previewing on /effects get the effects from the URL instead."""
  if PREVIEW_PARAMETER in request.GET and request.user.has_perm('playlist.view_g2admin'):
    return parse(request.GET[PREVIEW_PARAMETER]), [], True
  now = _now()
  upcoming = [(e['effect'], e['start_dt'], e['end_dt']) for e in schedules() if e['end_dt'] > now]
  return current_effects(), upcoming, False
