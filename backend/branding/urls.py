from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CompanyBrandingViewSet

router = DefaultRouter()
router.register('company-branding', CompanyBrandingViewSet, basename='company-branding')

urlpatterns = [
    path('', include(router.urls)),
]
