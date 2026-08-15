from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    WebsiteContentViewSet, TeamMemberViewSet, TestimonialViewSet,
    FAQViewSet, InquiryViewSet, PublicWebsiteView
)

router = DefaultRouter()
router.register('content', WebsiteContentViewSet, basename='website-content')
router.register('team', TeamMemberViewSet, basename='team-member')
router.register('testimonials', TestimonialViewSet, basename='testimonial')
router.register('faqs', FAQViewSet, basename='faq')
router.register('inquiries', InquiryViewSet, basename='inquiry')
urlpatterns = [
    path('', include(router.urls)),
    path('public/', PublicWebsiteView.as_view(), name='public-website'),
]
