from rest_framework import serializers
from .models import Dataset, DataRecord, Dashboard, AIInsight, Forecast, AnomalyDetection, BusinessHealthScore, AIRecommendation


class DatasetSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.get_full_name', read_only=True)
    
    class Meta:
        model = Dataset
        fields = ['id', 'name', 'description', 'file', 'file_type', 'row_count', 'column_count', 'columns', 'status', 'version', 'previous_version', 'validation_errors', 'uploaded_by', 'uploaded_by_name', 'created_at', 'updated_at']
        read_only_fields = ['id', 'row_count', 'column_count', 'columns', 'status', 'validation_errors', 'created_at', 'updated_at']


class DataRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = DataRecord
        fields = ['id', 'dataset', 'data', 'is_valid', 'validation_errors', 'created_at']


class DashboardSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = Dashboard
        fields = ['id', 'name', 'description', 'is_default', 'widgets', 'created_by', 'created_by_name', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class AIInsightSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIInsight
        fields = ['id', 'insight_type', 'title', 'description', 'data_snapshot', 'confidence_score', 'is_read', 'created_at']
        read_only_fields = ['id', 'created_at']


class ForecastSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = Forecast
        fields = ['id', 'forecast_type', 'model_type', 'dataset', 'parameters', 'predictions', 'accuracy_metrics', 'chart_data', 'recommendations', 'period_start', 'period_end', 'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['id', 'predictions', 'accuracy_metrics', 'chart_data', 'recommendations', 'created_at']


class AnomalyDetectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnomalyDetection
        fields = ['id', 'anomaly_type', 'title', 'description', 'severity', 'detected_value', 'expected_value', 'deviation_percent', 'is_acknowledged', 'created_at']
        read_only_fields = ['id', 'created_at']


class BusinessHealthScoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessHealthScore
        fields = ['id', 'score', 'revenue_growth_score', 'profit_margin_score', 'inventory_efficiency_score', 'stock_turnover_score', 'customer_health_score', 'sales_health_score', 'purchase_health_score', 'overall_status', 'factors', 'recommendations', 'calculated_at']
        read_only_fields = ['id', 'calculated_at']

class AIRecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIRecommendation
        fields = ['id', 'what_happened', 'why_happened', 'recommendation', 'priority', 'category', 'status', 'recommendation_type', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
