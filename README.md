# ⚡ BulletproofMVP Starter

Production-ready Django multi-tenant SaaS boilerplate with NeoBrutalism UI.

![Python](https://img.shields.io/badge/Python-3.12-blue)
![Django](https://img.shields.io/badge/Django-5.2-green)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)

## What's included

- 🏢 **Multi-tenancy** — Each organization gets its own PostgreSQL schema (django-tenants)
- 🔐 **Auth system** — Login, logout, superuser management
- 🛡️ **Field encryption** — Fernet encryption for sensitive data per tenant
- 📊 **Platform admin** — Superuser dashboard to manage all tenants
- 🏗️ **Tenant admin** — Per-organization admin panel with user management
- 🐳 **Docker ready** — One command to run: `docker-compose up --build`
- 🎨 **NeoBrutalism UI** — Bulletproof Steel design system with Space Grotesk
- 🧩 **Base models** — TenantAwareModel (UUID + audit) and SoftDeleteMixin included

## Quick Start

```bash
git clone https://github.com/OrlandoVazquez/bulletproof-mvp-starter.git
cd bulletproof-mvp-starter
cp .env.example .env
docker-compose up --build
```
Then visit http://localhost:8000
Create your first tenant
```bash
# Create superuser
docker-compose exec web python manage.py createsuperuser

# Create initial tenants (Linux/Mac)
docker-compose exec web python manage.py shell < tenants/create_tenants.py

# Create initial tenants (Windows PowerShell)
Get-Content tenants/create_tenants.py | docker-compose exec -T web python manage.py shell
```
## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Django 5.2, Django REST Framework |
| **Database** | PostgreSQL 17 with schema isolation |
| **Multi-tenancy** | django-tenants |
| **Encryption** | django-encrypted-model-fields (Fernet) |
| **Frontend** | Tailwind CSS, Space Grotesk |
| **DevOps** | Docker, Docker Compose |

## Project Structure
```
bulletproof-mvp-starter/
├── config/          # Django settings, URLs, WSGI/ASGI
├── tenants/         # Organization model, Domain, signals
├── platform_admin/  # Superuser tenant management
├── templates/       # NeoBrutalism UI templates
├── static/          # JS widgets (DataTable, ResizableTable)
├── scripts/         # Utility scripts
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

## Building on top of this
Create your app models inheriting from the included base:
```python
from tenants.models import TenantAwareModel, SoftDeleteMixin

class MyModel(SoftDeleteMixin, TenantAwareModel):
    name = models.CharField(max_length=100)
    
    class Meta(TenantAwareModel.Meta):
        verbose_name = "My Model"
```
Add your app to `TENANT_APPS` in `config/settings.py` and you're ready.

## License
MIT — Use it, fork it, build your MVP on it.

Built with 🛡️ by BulletproofMVP