"""InsightFlow URL Configuration"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import AuthTokenObtainPairView, LogoutView, PasswordResetRequestView, ChangePasswordView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/login/', AuthTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/logout/', LogoutView.as_view(), name='logout'),
    path('api/auth/password-reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('api/auth/change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('api/accounts/', include('accounts.urls')),
    path('api/inventory/', include('inventory.urls')),
    path('api/analytics/', include('analytics.urls')),
    path('api/reports/', include('reports.urls')),
    path('api/branding/', include('branding.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/emails/', include('emails.urls')),
    path('api/support/', include('support.urls')),

    path('api/website/', include('website.urls')),
    path('api/sales/', include('sales.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
