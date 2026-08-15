from django.contrib import admin
from .models import WebsiteContent, TeamMember, Testimonial, FAQ

@admin.register(WebsiteContent)
class WebsiteContentAdmin(admin.ModelAdmin):
    list_display = ['page', 'section', 'key', 'content_type', 'updated_at']
    list_filter = ['page', 'content_type']
    search_fields = ['key', 'value']

@admin.register(TeamMember)
class TeamMemberAdmin(admin.ModelAdmin):
    list_display = ['name', 'role', 'order', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name', 'role']

@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'rating', 'is_active']
    list_filter = ['rating', 'is_active']
    search_fields = ['name', 'company', 'content']

@admin.register(FAQ)
class FAQAdmin(admin.ModelAdmin):
    list_display = ['question', 'category', 'order', 'is_active']
    list_filter = ['category', 'is_active']
    search_fields = ['question', 'answer']
