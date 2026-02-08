# platform/views.py
"""
Vistas para gestión centralizada de tenants.
Solo accesible por superusuarios desde el schema public.
"""
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib import messages
from django.views.decorators.csrf import csrf_protect
from django.db import connection, transaction
from django.utils.text import slugify
from django_tenants.utils import schema_context

from tenants.models import Organization, Domain


def is_superuser(user):
    """Verifica que el usuario sea superusuario."""
    return user.is_authenticated and user.is_superuser


def get_tenant_stats(tenant):
    """
    Obtiene estadísticas de un tenant específico.
    Usa schema_context para cambiar al schema del tenant.
    """
    stats = {
        'usuarios': 0,
    }
    
    if tenant.schema_name == 'public':
        return stats
    
    try:
        with schema_context(tenant.schema_name):
            # Importar modelos dentro del contexto para evitar problemas
            from django.contrib.auth.models import User
            
            stats['usuarios'] = User.objects.filter(is_active=True).count()
            
    except Exception as e:
        # Si el schema no tiene las tablas (ej: migraciones pendientes)
        stats['error'] = str(e)
    
    return stats


@login_required
@user_passes_test(is_superuser, login_url='/')
def platform_dashboard_view(request):
    """
    Dashboard principal de la plataforma.
    Muestra lista de organizaciones con estadísticas agregadas.
    """
    # Obtener todas las organizaciones (excepto public)
    organizaciones = Organization.objects.exclude(schema_name='public').order_by('name')
    
    # Calcular estadísticas globales
    total_organizaciones = organizaciones.count()
    organizaciones_activas = organizaciones.filter(is_active=True).count()
    
    # Obtener estadísticas por organización
    organizaciones_con_stats = []
    total_usuarios = 0
    
    for org in organizaciones:
        stats = get_tenant_stats(org)
        total_usuarios += stats.get('usuarios', 0)
        
        # Obtener dominio principal
        dominio = Domain.objects.filter(tenant=org, is_primary=True).first()
        
        organizaciones_con_stats.append({
            'organization': org,
            'stats': stats,
            'dominio': dominio.domain if dominio else f"{org.slug}.localhost",
        })
    
    context = {
        'organizaciones': organizaciones_con_stats,
        'total_organizaciones': total_organizaciones,
        'organizaciones_activas': organizaciones_activas,
        'total_usuarios': total_usuarios,
    }
    
    return render(request, 'platform/dashboard.html', context)


@login_required
@user_passes_test(is_superuser, login_url='/')
@csrf_protect
@transaction.atomic
def crear_tenant_view(request):
    """
    Crear nueva organización/tenant.
    Genera automáticamente schema_name y domain.
    """
    if request.method != 'POST':
        messages.error(request, "Método no permitido.")
        return redirect('platform_dashboard')
    
    nombre = request.POST.get('nombre', '').strip()
    
    if not nombre:
        messages.error(request, "El nombre de la organización es obligatorio.")
        return redirect('platform_dashboard')
    
    if len(nombre) < 3:
        messages.error(request, "El nombre debe tener al menos 3 caracteres.")
        return redirect('platform_dashboard')
    
    # Generar slug y schema_name
    slug = slugify(nombre)
    schema_name = slug.replace('-', '_')
    
    # Validar unicidad
    if Organization.objects.filter(slug=slug).exists():
        messages.error(request, f"Ya existe una organización con el slug '{slug}'.")
        return redirect('platform_dashboard')
    
    if Organization.objects.filter(schema_name=schema_name).exists():
        messages.error(request, f"Ya existe una organización con el schema '{schema_name}'.")
        return redirect('platform_dashboard')
    
    try:
        # Crear organización (Tenant)
        org = Organization.objects.create(
            name=nombre,
            slug=slug,
            schema_name=schema_name,
            is_active=True,
        )
        
        # Crear dominio
        Domain.objects.create(
            domain=f"{slug}.localhost",
            tenant=org,
            is_primary=True,
        )
        
        messages.success(
            request,
            f"✅ Organización '{nombre}' creada correctamente. "
            f"Accede en: http://{slug}.localhost:8000/"
        )
        
    except Exception as e:
        messages.error(request, f"Error al crear organización: {str(e)}")
    
    return redirect('platform_dashboard')


@login_required
@user_passes_test(is_superuser, login_url='/')
@csrf_protect
def toggle_tenant_view(request, tenant_id):
    """
    Activar/desactivar una organización.
    """
    if request.method != 'POST':
        messages.error(request, "Método no permitido.")
        return redirect('platform_dashboard')
    
    org = get_object_or_404(Organization, id=tenant_id)
    
    if org.schema_name == 'public':
        messages.error(request, "No se puede desactivar el tenant público.")
        return redirect('platform_dashboard')
    
    org.is_active = not org.is_active
    org.save(update_fields=['is_active', 'updated_at'])
    
    estado = "activada" if org.is_active else "desactivada"
    messages.success(request, f"Organización '{org.name}' {estado}.")
    
    return redirect('platform_dashboard')
