"""
Modelos Multi-Tenancy para SaaS Platform.
Cada Organización es un tenant con su propio schema de PostgreSQL.
"""
import secrets
import uuid
from django.db import models
from django_tenants.models import TenantMixin, DomainMixin


class Organization(TenantMixin):
    """
    Modelo principal de tenant. Cada organización/cliente tiene su propio
    schema en PostgreSQL con datos completamente aislados.
    """
    name = models.CharField(
        max_length=150,
        verbose_name="Nombre de la Organización"
    )
    slug = models.SlugField(
        max_length=100,
        unique=True,
        help_text="Identificador único para URLs (ej: 'empresa-demo')"
    )
    
    # Llave de encriptación única por tenant
    encryption_key = models.CharField(
        max_length=128,
        blank=True,
        editable=False,
        help_text="Llave Fernet para encriptar campos sensibles"
    )
    
    # Metadata
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Configuración de django-tenants
    auto_create_schema = True
    auto_drop_schema = True  # ⚠️ Cambiar a False en producción

    class Meta:
        verbose_name = "Organización"
        verbose_name_plural = "Organizaciones"
        ordering = ["name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # Generar llave de encriptación automáticamente
        if not self.encryption_key:
            # Fernet key: 32 bytes base64 encoded
            self.encryption_key = secrets.token_urlsafe(32)
        super().save(*args, **kwargs)


class Domain(DomainMixin):
    """
    Dominios/subdominios asociados a cada Organización.
    Permite múltiples dominios por tenant si es necesario.
    """
    pass


# ==============================================================================
# TenantAwareModel - Clase base para modelos de tenant
# ==============================================================================

class TenantAwareModel(models.Model):
    """
    Clase base abstracta para modelos específicos de tenant.
    
    Provee:
    - UUID como primary key para seguridad interna
    - Campos de auditoría (created_at, updated_at)
    
    IMPORTANTE: Los modelos que hereden de esta clase deben estar en 
    TENANT_APPS para que se creen en el schema del tenant correspondiente.
    El aislamiento por tenant es manejado por django-tenants a nivel de schema.
    NO incluye campo tenant_id ya que django-tenants usa schemas separados.
    
    Uso:
        from tenants.models import TenantAwareModel
        
        class MiModelo(TenantAwareModel):
            nombre = models.CharField(max_length=100)
            
            class Meta(TenantAwareModel.Meta):
                verbose_name = "Mi Modelo"
    """
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
        help_text="Identificador único interno (UUID)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ['-created_at']


# ==============================================================================
# SoftDeleteMixin - Mixin genérico para eliminación lógica
# ==============================================================================

class SoftDeleteManager(models.Manager):
    """
    Manager que filtra automáticamente los objetos eliminados lógicamente.
    """
    def get_queryset(self):
        return super().get_queryset().filter(deleted_at__isnull=True)
    
    def with_deleted(self):
        """Retorna todos los objetos, incluyendo eliminados."""
        return super().get_queryset()
    
    def only_deleted(self):
        """Retorna solo los objetos eliminados lógicamente."""
        return super().get_queryset().filter(deleted_at__isnull=False)


class SoftDeleteMixin(models.Model):
    """
    Mixin para soft-delete (eliminación lógica).
    
    Agrega campos deleted_at y deleted_by para rastrear eliminaciones
    sin perder datos para auditoría.
    
    Uso:
        class MiModelo(SoftDeleteMixin, TenantAwareModel):
            nombre = models.CharField(max_length=100)
            
            # El modelo ahora tiene:
            # - deleted_at: Fecha de eliminación (None = activo)
            # - deleted_by: Usuario que eliminó
            # - objects: Manager que excluye eliminados por defecto
            # - all_objects: Manager que incluye todos
            # - soft_delete(user): Método para eliminar lógicamente
            # - restore(): Método para restaurar
    
    IMPORTANTE: El mixin debe ir ANTES de TenantAwareModel en la herencia.
    """

    
    deleted_at = models.DateTimeField(
        null=True,
        blank=True,
        default=None,
        help_text="Fecha de eliminación lógica (None = activo)"
    )
    deleted_by = models.ForeignKey(
        'auth.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="%(class)s_deleted",
        help_text="Usuario que eliminó el registro"
    )
    
    # Manager por defecto filtra eliminados
    objects = SoftDeleteManager()
    # Manager que incluye todos
    all_objects = models.Manager()
    
    class Meta:
        abstract = True
    
    @property
    def is_deleted(self) -> bool:
        """Indica si el objeto está eliminado lógicamente."""
        return self.deleted_at is not None
    
    def soft_delete(self, user=None):
        """
        Elimina lógicamente el objeto.
        
        Args:
            user: Usuario que realiza la eliminación (opcional)
        """
        from django.utils import timezone
        self.deleted_at = timezone.now()
        self.deleted_by = user
        self.save(update_fields=['deleted_at', 'deleted_by'])
    
    def restore(self):
        """Restaura un objeto eliminado lógicamente."""
        self.deleted_at = None
        self.deleted_by = None
        self.save(update_fields=['deleted_at', 'deleted_by'])

