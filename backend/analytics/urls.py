from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AnalyticsDataViewSet,
    DatasetViewSet, DashboardViewSet, AIInsightViewSet,
    ForecastViewSet, AnomalyDetectionViewSet, BusinessHealthScoreViewSet,
    AIBusinessAdvisorViewSet
)

router = DefaultRouter()
router.register('datasets', DatasetViewSet, basename='dataset')
router.register('dashboards', DashboardViewSet, basename='dashboard')
router.register('insights', AIInsightViewSet, basename='insight')
router.register('forecasts', ForecastViewSet, basename='forecast')
router.register('anomalies', AnomalyDetectionViewSet, basename='anomaly')
router.register('health-scores', BusinessHealthScoreViewSet, basename='health-score')
router.register('data', AnalyticsDataViewSet, basename='analytics-data')
router.register('advisor', AIBusinessAdvisorViewSet, basename='business-advisor')

urlpatterns = [
    path('', include(router.urls)),
]
