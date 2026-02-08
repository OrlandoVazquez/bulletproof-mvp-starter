from django.apps import AppConfig


class TenantsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'tenants'
    
    def ready(self):
        # importa señales que auto-crean TenantConfig
        import tenants.signals  # noqa
