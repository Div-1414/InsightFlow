from rest_framework import viewsets, generics
from rest_framework.permissions import IsAuthenticated, AllowAny
from accounts.views import IsPlatformOwnerPermission
from rest_framework.response import Response
from .models import WebsiteContent, TeamMember, Testimonial, FAQ, Inquiry
from notifications.services import NotificationService
from .serializers import WebsiteContentSerializer, TeamMemberSerializer, TestimonialSerializer, FAQSerializer, InquirySerializer
from accounts.models import SystemSettings

class WebsiteContentViewSet(viewsets.ModelViewSet):
    queryset = WebsiteContent.objects.all()
    serializer_class = WebsiteContentSerializer
    permission_classes = [IsAuthenticated]

class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.filter(is_active=True)
    serializer_class = TeamMemberSerializer
    permission_classes = [IsAuthenticated]

class TestimonialViewSet(viewsets.ModelViewSet):
    queryset = Testimonial.objects.filter(is_active=True)
    serializer_class = TestimonialSerializer
    permission_classes = [IsAuthenticated]

class FAQViewSet(viewsets.ModelViewSet):
    queryset = FAQ.objects.filter(is_active=True)
    serializer_class = FAQSerializer
    permission_classes = [IsAuthenticated]

class PublicWebsiteView(generics.GenericAPIView):
    permission_classes = [AllowAny]

    def get(self, request):
        sys_settings = SystemSettings.objects.first()
        platform_name = sys_settings.platform_name if sys_settings else 'InsightFlow'

        content = {}
        for item in WebsiteContent.objects.all():
            if item.page not in content:
                content[item.page] = {}
            if item.section not in content[item.page]:
                content[item.page][item.section] = {}
            content[item.page][item.section][item.key] = item.value

        team = TeamMemberSerializer(TeamMember.objects.filter(is_active=True), many=True).data
        testimonials = TestimonialSerializer(Testimonial.objects.filter(is_active=True), many=True).data
        faqs = FAQSerializer(FAQ.objects.filter(is_active=True), many=True).data

        return Response({
            'platform_name': platform_name,
            'content': content,
            'team': team,
            'testimonials': testimonials,
            'faqs': faqs,
        })

class InquiryViewSet(viewsets.ModelViewSet):
    queryset = Inquiry.objects.all()
    serializer_class = InquirySerializer
    
    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsPlatformOwnerPermission()]

    def perform_create(self, serializer):
        inquiry = serializer.save()
        
        # Trigger real-time notification to Platform Owners
        from notifications.models import RecipientType
        NotificationService.send_notification(
            title="New Contact Inquiry",
            message=f"New inquiry from {inquiry.name} regarding '{inquiry.subject}'",
            company=None,  # Platform level
            receiver_user=None, # Broadcast to platform owners
            recipient_type=RecipientType.PLATFORM_OWNER,
            notification_type='new_inquiry',
            category='system',
            priority='high',
            source_module='website',
            action_url='/platform/inquiries'
        )
