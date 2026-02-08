"""
Admin para gestionar Organizaciones (Tenants).
"""
from django.contrib import admin
from django_tenants.admin import TenantAdminMixin
from .models import Organization, Domain


@admin.register(Organization)
class OrganizationAdmin(TenantAdminMixin, admin.ModelAdmin):
    list_display = ("name", "slug", "schema_name", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("name", "slug", "schema_name")
    ordering = ("-created_at",)
    readonly_fields = ("encryption_key", "created_at", "updated_at")
    
    fieldsets = (
        ("Información General", {
            "fields": ("name", "slug", "schema_name", "is_active")
        }),
        ("Seguridad", {
            "fields": ("encryption_key",),
            "classes": ("collapse",),
        }),
        ("Metadata", {
            "fields": ("created_at", "updated_at"),
            "classes": ("collapse",),
        }),
    )


@admin.register(Domain)
class DomainAdmin(admin.ModelAdmin):
    list_display = ("domain", "tenant", "is_primary")
    list_filter = ("is_primary",)
    search_fields = ("domain", "tenant__name")
