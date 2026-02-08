from django.db import models
from django.utils import timezone

class Tenant(models.Model):
    nombre = models.CharField(max_length=150)
    subdominio = models.CharField(max_length=100, unique=True,
                                  help_text="Solo el subdominio (ej: 'cliente1' para cliente1.miapp.com)")
    activo = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(default=timezone.now)

    class Meta:
        verbose_name = "Tenant"
        verbose_name_plural = "Tenants"
        ordering = ["-fecha_creacion"]

    def __str__(self):
        return f"{self.nombre} ({self.subdominio})"


class TenantConfig(models.Model):
    tenant = models.OneToOneField(Tenant, on_delete=models.CASCADE, related_name="config")
    settings = models.JSONField(blank=True, null=True,
                                help_text="Configuración específica del tenant en JSON")
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Configuración de Tenant"
        verbose_name_plural = "Configuraciones de Tenants"

    def __str__(self):
        return f"Config {self.tenant.subdominio}"
