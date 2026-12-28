"""Django settings for the ERP of the throw-away local stack (see erp_stack.py).

ERP's own test settings, moved to a temporary database on this machine and cut off from everything
outside it: no mail, private Redis slots. HRM is the local temporary backend.
"""

import os

from nexora_erp.settings.true_test import *  # noqa: F401,F403

DATABASES = {"default": {
    "ENGINE": "django.db.backends.postgresql",
    "NAME": os.environ["SQA_DB_NAME"],
    "HOST": "127.0.0.1",
    "PORT": os.environ["TRUE_TEST_DATABASE_PORT"],
    "USER": os.environ["TRUE_TEST_DATABASE_USER"],
    "PASSWORD": os.environ["TRUE_TEST_DATABASE_PASSWORD"],
}}
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

HRM_API_BASE_URL = f"{os.environ['SQA_HRM_URL']}/api/"
HRM_AUTH_URL = HRM_DEV_AUTH_URL = f"{os.environ['SQA_HRM_URL']}/api/auth/service/validate-token/"

_REDIS = "redis://127.0.0.1:6379"
CELERY_BROKER_URL = CELERY_RESULT_BACKEND = f"{_REDIS}/13"
CACHES = {"default": {**CACHES["default"], "LOCATION": f"{_REDIS}/12"}}  # noqa: F405
CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
