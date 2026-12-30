import sys, os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

# Secrets and per-install values come from environment variables. For local
# development they can instead be put in gbsfm/other_settings.py (see
# other_settings.py.example); an environment variable wins over that file.
try:
  import gbsfm.other_settings as other_settings
except ImportError:
  other_settings = None

_REQUIRED = object()

def env(name, default=_REQUIRED):
  value = os.environ.get(name)
  if value is None and other_settings is not None:
    value = getattr(other_settings, name, None)
  if value is None:
    if default is _REQUIRED:
      raise ImproperlyConfigured(f'Set the {name} environment variable (or put it in gbsfm/other_settings.py).')
    return default
  return value

def env_bool(name, default=False):
  value = env(name, default)
  if isinstance(value, str):
    return value.strip().lower() in ('1', 'true', 'yes', 'on')
  return bool(value)

def env_list(name, default):
  value = env(name, default)
  if isinstance(value, str):
    return [item.strip() for item in value.split(',') if item.strip()]
  return list(value)

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


sys.path.append(os.path.join(BASE_DIR, 'apps')) #to make forum work

# SECURITY WARNING: don't run with debug turned on in production!
# Off unless DEBUG is set to true (only do that on a development machine).
DEBUG = env_bool('DEBUG', False)

# Database
# https://docs.djangoproject.com/en/4.0/ref/settings/#databases

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': env('DATABASE_NAME', 'gbsfm'),
        'USER': env('DATABASE_USERNAME'),
        'PASSWORD': env('DATABASE_PASSWORD'),
        'HOST': env('DATABASE_HOST'),
        'ATOMIC_REQUESTS': True
    }
}

# Comma-separated in the environment. Keep localhost/127.0.0.1: the metadata
# updater in the container talks to uWSGI on 127.0.0.1:9000. gbsfm-web is the
# container's name on the Docker network.
ALLOWED_HOSTS = env_list('ALLOWED_HOSTS', ['gbs.fm', 'www.gbs.fm', 'localhost', '127.0.0.1', 'gbsfm-web'])

# HTTPS. Caddy terminates TLS and sets X-Forwarded-Proto; uWSGI's port is only
# reachable on the Docker network, through Caddy, so the header can be trusted.
# Requests from inside the container (helpers, healthcheck) arrive without it
# and count as plain HTTP.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
# Off with DEBUG, so a development server on plain http:// still works.
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
# One day for now; raise it once the site has run with HSTS for a while.
SECURE_HSTS_SECONDS = 0 if DEBUG else 86400
# Pages may be framed by gbs.fm itself (the preview on /effects), not by
# other sites.
X_FRAME_OPTIONS = 'SAMEORIGIN'

TIME_ZONE = 'Europe/London'

# Internationalization
# https://docs.djangoproject.com/en/4.0/topics/i18n/
LANGUAGE_CODE = 'en-uk'

SITE_ID = 1

# If you set this to False, Django will make some optimizations so as not
# to load the internationalization machinery.
USE_I18N = False

USE_TZ = True

# Make this unique, and don't share it with anybody.
SECRET_KEY = env('SECRET_KEY')

# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/4.0/howto/static-files/
STATIC_ROOT = os.path.join(BASE_DIR, 'static')
STATIC_URL = 'static/'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                "django.template.context_processors.i18n",
                "django.template.context_processors.media",
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'playlist.context.SQLLogContextProcessor',
                'playlist.context.listenersContextProcessor',
                'playlist.context.positionContextProcessor',
                'playlist.context.commentProcessor',
                "playlist.context.nowPlayingContextProcessor",
                "playlist.context.newEditsContextProcessor",
                "playlist.context.newReportsContextProcessor",
                "playlist.context.siteEffectContextProcessor",
                "django.contrib.messages.context_processors.messages"
            ],
        },
    },
]

WSGI_APPLICATION = 'gbsfm.wsgi.application'

# Password validation
# https://docs.djangoproject.com/en/4.0/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

ATOMIC_REQUESTS = True

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'gbsfm.urls'

INSTALLED_APPS = [
    'playlist',
    'forum',
    'Plex',
    # 'markdown_deux',doesnt look like its used
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',  # delete?
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites'

]

FILE_UPLOAD_MAX_MEMORY_SIZE = 0

LOGIN_REDIRECT_URL = 'playlist'

# Default primary key field type
# https://docs.djangoproject.com/en/4.0/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

SERIALIZATION_MODULES = { 'json': 'wadofstuff.django.serializers.json' }

# GBSFM settings

# IMPORTANT - SA validation will not happen if this is set to False
IS_LIVE = True

IMAGES_DIR = os.path.join(BASE_DIR, 'playlist', 'images')

# The password for the /next endpoint
NEXT_PASSWORD = env('NEXT_PASSWORD')

#MAX_UPLOAD_SIZE = 115000000
MAX_UPLOAD_SIZE = 536870912
DATA_UPLOAD_MAX_MEMORY_SIZE = 714038313 # 133 % of MAX_UPLOAD_SIZE (base64)
MAX_SONG_LENGTH = 660

# SA account used to verify new users' forum accounts
SA_USERNAME = env('SA_USERNAME', '')
SA_PASSWORD = env('SA_PASSWORD', '')

# Max number of songs allowed to be queued by a user without tokens
PLAYLIST_MAX = 1

# How long before a song can be played again, in hours
REPLAY_INTERVAL = 24 * 8

# The restarter container (docker/restarter): restarts the stream and the chat
# bots and reports container status for /g2admin. With an empty token that
# part of the page is off.
RESTARTER_URL = env('RESTARTER_URL', 'http://gbsfm-restarter:8080')
RESTARTER_TOKEN = env('RESTARTER_TOKEN', '')

SHOW_QUERIES = False
EMOTICONS_URL = "http://forums.somethingawful.com/misc.php?action=showsmilies"