from django.contrib import admin
from .models import Report

@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'report_type', 'format', 'period', 'status', 'report_date']
    list_filter = ['report_type', 'format', 'period', 'status', 'report_date']
    search_fields = ['name', 'description']
