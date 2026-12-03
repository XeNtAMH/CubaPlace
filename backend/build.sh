#!/usr/bin/env bash
# Build de producción para Render.
# Se ejecuta desde backend/ (rootDir en render.yaml).
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --noinput
python manage.py migrate --noinput
