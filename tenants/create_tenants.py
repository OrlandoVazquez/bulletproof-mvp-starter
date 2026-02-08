"""
Script para crear el tenant público y una organización de prueba.
Ejecutar con: python manage.py shell < tenants/create_tenants.py
"""
from tenants.models import Organization, Domain

# 1. Crear tenant público (requerido por django-tenants)
public, created = Organization.objects.get_or_create(
    schema_name='public',
    defaults={
        'name': 'SaaS Platform',
        'slug': 'public',
        'is_active': True,
    }
)

if created:
    print(f"✅ Tenant público creado: {public.name}")
    # Crear domain para localhost
    Domain.objects.get_or_create(
        domain='localhost',
        tenant=public,
        defaults={'is_primary': True}
    )
    print("✅ Domain localhost creado para tenant público")
else:
    print(f"ℹ️  Tenant público ya existe: {public.name}")

# 2. Crear organización de prueba
demo, created = Organization.objects.get_or_create(
    schema_name='tenant_demo',
    defaults={
        'name': 'Tenant Demo',
        'slug': 'tenant-demo',
        'is_active': True,
    }
)

if created:
    print(f"✅ Organización de prueba creada: {demo.name} (schema: {demo.schema_name})")
    # Crear domain para la organización demo
    Domain.objects.get_or_create(
        domain='tenant-demo.localhost',
        tenant=demo,
        defaults={'is_primary': True}
    )
    print("✅ Domain tenant-demo.localhost creado")
else:
    print(f"ℹ️  Organización demo ya existe: {demo.name}")

print("\n📋 Resumen de Tenants:")
for org in Organization.objects.all():
    print(f"  - {org.name} (schema: {org.schema_name})")
