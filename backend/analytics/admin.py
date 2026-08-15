from django.contrib import admin
from .models import Dataset, DataRecord, Dashboard, AIInsight, Forecast, AnomalyDetection, BusinessHealthScore

@admin.register(Dataset)
class DatasetAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'file_type', 'row_count', 'status', 'created_at']
    list_filter = ['file_type', 'status', 'created_at']
    search_fields = ['name', 'description']

@admin.register(DataRecord)
class DataRecordAdmin(admin.ModelAdmin):
    list_display = ['dataset', 'company', 'is_valid', 'created_at']
    list_filter = ['is_valid', 'created_at']

@admin.register(Dashboard)
class DashboardAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'created_by', 'is_default', 'created_at']
    list_filter = ['is_default', 'created_at']
    search_fields = ['name']

@admin.register(AIInsight)
class AIInsightAdmin(admin.ModelAdmin):
    list_display = ['insight_type', 'title', 'company', 'is_read', 'created_at']
    list_filter = ['insight_type', 'is_read', 'created_at']
    search_fields = ['title', 'description']

@admin.register(Forecast)
class ForecastAdmin(admin.ModelAdmin):
    list_display = ['forecast_type', 'model_type', 'company', 'period_start', 'period_end', 'created_at']
    list_filter = ['forecast_type', 'model_type', 'created_at']

@admin.register(AnomalyDetection)
class AnomalyDetectionAdmin(admin.ModelAdmin):
    list_display = ['anomaly_type', 'title', 'company', 'severity', 'is_acknowledged', 'created_at']
    list_filter = ['anomaly_type', 'severity', 'is_acknowledged', 'created_at']
    search_fields = ['title', 'description']

@admin.register(BusinessHealthScore)
class BusinessHealthScoreAdmin(admin.ModelAdmin):
    list_display = ['company', 'score', 'overall_status', 'calculated_at']
    list_filter = ['overall_status', 'calculated_at']
