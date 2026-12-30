"""Site-wide visual effects that admins choose on /effects.

Each effect is a script, playlist/images/effect-<name>.js, built on
playlist/images/effects.js. master.html loads the active ones and shows an
on/off link in the sidebar that each visitor can use.
"""
from playlist.models import Settings

SETTINGS_KEY = 'site_effects'
PREVIEW_PARAMETER = 'effects_preview'

# name: label, in the order /effects lists them
EFFECTS = {
  'snow': 'snow',
  'leaves': 'autumn leaves',
  'hearts': 'hearts',
  'fireworks': 'fireworks',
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


def effects_for(request):
  """(names, preview) for a page. Admins previewing on /effects get the
  effects from the URL instead of the saved ones."""
  if PREVIEW_PARAMETER in request.GET and request.user.has_perm('playlist.view_g2admin'):
    return parse(request.GET[PREVIEW_PARAMETER]), True
  return current_effects(), False
