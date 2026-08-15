from rest_framework import serializers
from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    company_name    = serializers.SerializerMethodField()
    report_type_display = serializers.CharField(source='get_report_type_display', read_only=True)
    is_platform_report  = serializers.BooleanField(read_only=True)
    scope_label         = serializers.CharField(read_only=True)

    class Meta:
        model  = Report
        fields = [
            'id', 'name', 'description',
            'report_type', 'report_type_display',
            'format', 'period', 'filters',
            'file', 'status',
            'period_start', 'period_end',
            'created_by', 'created_by_name',
            'company', 'company_name',
            'is_platform_report', 'scope_label',
            'report_date',
        ]
        read_only_fields = ['id', 'file', 'status', 'report_date', 'company']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.email
        return None

    def get_company_name(self, obj):
        return obj.company.name if obj.company else 'Platform'
