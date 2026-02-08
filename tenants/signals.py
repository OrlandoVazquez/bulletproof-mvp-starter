"""
Signals para el módulo de Tenants (Organizaciones).
Se ejecutan automáticamente cuando se crea una nueva Organización.
"""
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Organization


@receiver(post_save, sender=Organization)
def organization_post_save(sender, instance, created, **kwargs):
    """
    Signal que se ejecuta después de crear una Organización.
    - Crea el schema automáticamente (via TenantMixin.auto_create_schema)
    - Puede crear configuraciones iniciales si es necesario
    """
    if created:
        print(f"[OK] Nueva Organización creada: {instance.name} (schema: {instance.schema_name})")
