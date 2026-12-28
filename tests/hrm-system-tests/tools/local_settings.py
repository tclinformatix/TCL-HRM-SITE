"""Django settings for the local test stack (see local_stack.py).

The backend's own test settings, moved to a local test database and cut off from
everything outside this machine: no mail, no real ERP, private Redis slots.
"""

import os

from tcl_hrm_api.settings.true_test import *  # noqa: F401,F403

DATABASES["default"]["NAME"] = os.environ["SQA_DB_NAME"]  # noqa: F405
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
# the temporary ERP when there is one, else a closed port: screens need a value, nothing is sent out
ERP_WEBHOOK_URL = os.environ.get("SQA_ERP_WEBHOOK_URL", "http://127.0.0.1:9/api/webhook/")

_REDIS = "redis://127.0.0.1:6379"
CELERY_BROKER_URL = CELERY_RESULT_BACKEND = f"{_REDIS}/14"  # only the worker of this run listens here
CACHES = {"default": {**CACHES["default"], "LOCATION": f"{_REDIS}/15"}}  # noqa: F405
CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
