from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from datetime import datetime
from django.contrib.auth.decorators import login_required


def login_view(request):
    if request.user.is_authenticated:
        return redirect('platform_dashboard')

    if request.method == 'POST':
        user = request.POST.get('username')
        pwd = request.POST.get('password')

        usuario = authenticate(request, username=user, password=pwd)

        if usuario:
            login(request, usuario)
            return redirect('platform_dashboard')

    return render(request, 'login.html', {'year': datetime.now().year})

@login_required
def logout_view(request):
    logout(request)
    return redirect('login')