from django.db import models
from accounts.models import Company, User
import uuid


class Dataset(models.Model):
    STATUS_CHOICES = [
        ('uploading', 'Uploading'),
        ('processing', 'Processing'),
        ('ready', 'Ready'),
        ('error', 'Error'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='datasets')
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to='datasets/')
    file_type = models.CharField(max_length=20, choices=[('csv', 'CSV'), ('excel', 'Excel')])
    row_count = models.IntegerField(default=0)
    column_count = models.IntegerField(default=0)
    columns = models.JSONField(default=list)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploading')
    version = models.IntegerField(default=1)
    previous_version = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True)
    validation_errors = models.JSONField(default=list, blank=True)
    validation_summary = models.JSONField(default=dict, blank=True)
    mapped_columns = models.JSONField(default=dict, blank=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.name} v{self.version}"


class DataRecord(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='data_records')
    dataset = models.ForeignKey(Dataset, on_delete=models.CASCADE, related_name='records')
    data = models.JSONField()
    is_valid = models.BooleanField(default=True)
    validation_errors = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']


class Dashboard(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dashboards')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_default = models.BooleanField(default=False)
    widgets = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.name


class AIInsight(models.Model):
    INSIGHT_TYPE_CHOICES = [
        ('best_selling', 'Best Selling Product'),
        ('worst_selling', 'Worst Selling Product'),
        ('revenue_growth', 'Revenue Growth'),
        ('profit_trend', 'Profit Trend'),
        ('demand_trend', 'Demand Trend'),
        ('inventory_turnover', 'Inventory Turnover'),
        ('custom', 'Custom Insight'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='ai_insights')
    insight_type = models.CharField(max_length=50, choices=INSIGHT_TYPE_CHOICES)
    title = models.CharField(max_length=255)
    description = models.TextField()
    data_snapshot = models.JSONField(default=dict)
    confidence_score = models.FloatField(null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title


class Forecast(models.Model):
    FORECAST_TYPE_CHOICES = [
        ('sales', 'Sales Forecast'),
        ('revenue', 'Revenue Forecast'),
        ('inventory', 'Inventory Demand'),
    ]
    
    MODEL_CHOICES = [
        ('linear_regression', 'Linear Regression'),
        ('random_forest', 'Random Forest'),
        ('arima', 'ARIMA'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='forecasts')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    forecast_type = models.CharField(max_length=50, choices=FORECAST_TYPE_CHOICES)
    model_type = models.CharField(max_length=50, choices=MODEL_CHOICES)
    dataset = models.ForeignKey(Dataset, on_delete=models.SET_NULL, null=True, blank=True)
    parameters = models.JSONField(default=dict)
    predictions = models.JSONField(default=list)
    accuracy_metrics = models.JSONField(default=dict)
    chart_data = models.JSONField(default=dict)
    recommendations = models.JSONField(default=list)
    period_start = models.DateField()
    period_end = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.forecast_type} - {self.model_type}"


class AnomalyDetection(models.Model):
    ANOMALY_TYPE_CHOICES = [
        ('revenue_drop', 'Revenue Drop'),
        ('sales_spike', 'Sales Spike'),
        ('inventory_issue', 'Inventory Issue'),
        ('demand_irregularity', 'Demand Irregularity'),
    ]
    
    SEVERITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='anomalies')
    anomaly_type = models.CharField(max_length=50, choices=ANOMALY_TYPE_CHOICES)
    title = models.CharField(max_length=255)
    description = models.TextField()
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    detected_value = models.FloatField()
    expected_value = models.FloatField()
    deviation_percent = models.FloatField()
    is_acknowledged = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title


class BusinessHealthScore(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='health_scores')
    score = models.IntegerField()
    revenue_growth_score = models.IntegerField(default=0)
    profit_margin_score = models.IntegerField(default=0)
    inventory_efficiency_score = models.IntegerField(default=0)
    stock_turnover_score = models.IntegerField(default=0)
    customer_health_score = models.IntegerField(default=0)
    sales_health_score = models.IntegerField(default=0)
    purchase_health_score = models.IntegerField(default=0)
    overall_status = models.CharField(max_length=20, default='Needs Attention')
    factors = models.JSONField(default=list)
    recommendations = models.JSONField(default=list)
    calculated_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-calculated_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.score}"
    
    def save(self, *args, **kwargs):
        if self.score >= 80:
            self.overall_status = 'Excellent'
        elif self.score >= 60:
            self.overall_status = 'Good'
        elif self.score >= 40:
            self.overall_status = 'Needs Attention'
        else:
            self.overall_status = 'Critical'
        super().save(*args, **kwargs)


class AIRecommendation(models.Model):
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    
    CATEGORY_CHOICES = [
        ('sales', 'Sales'),
        ('inventory', 'Inventory'),
        ('customers', 'Customers'),
        ('purchasing', 'Purchasing'),
        ('finance', 'Finance'),
        ('growth', 'Growth'),
        ('marketing', 'Marketing'),
    ]

    STATUS_CHOICES = [
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('dismissed', 'Dismissed'),
    ]

    TYPE_CHOICES = [
        ('risk', 'Business Risk'),
        ('opportunity', 'Business Opportunity'),
        ('strength', 'Business Strength'),
        ('improvement', 'Business Improvement'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='ai_recommendations')
    
    # "What happened? Why did it happen? What should I do next?" structure
    what_happened = models.TextField()
    why_happened = models.TextField()
    recommendation = models.TextField() # "What should I do next"
    
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='sales')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    recommendation_type = models.CharField(max_length=50, choices=TYPE_CHOICES, default='improvement')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.get_priority_display()}] {self.category}: {self.recommendation[:50]}"
