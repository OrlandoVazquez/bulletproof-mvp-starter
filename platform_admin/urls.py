# platform/urls.py
"""
URLs para gestión de plataforma.
"""
from django.urls import path
from . import views

urlpatterns = [
    path('', views.platform_dashboard_view, name='platform_dashboard'),
    path('tenants/crear/', views.crear_tenant_view, name='platform_crear_tenant'),
    path('tenants/<int:tenant_id>/toggle/', views.toggle_tenant_view, name='platform_toggle_tenant'),
]
