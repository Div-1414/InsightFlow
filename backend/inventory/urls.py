from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CategoryViewSet, SupplierViewSet, ProductViewSet,
    StockMovementViewSet, PurchaseOrderViewSet, InventoryAlertViewSet,
    InventoryReportViewSet, WarehouseViewSet, WarehouseStockViewSet,
    WarehouseTransferViewSet
)

router = DefaultRouter()
router.register('categories', CategoryViewSet, basename='category')
router.register('suppliers', SupplierViewSet, basename='supplier')
router.register('products', ProductViewSet, basename='product')
router.register('stock-movements', StockMovementViewSet, basename='stock-movement')
router.register('purchase-orders', PurchaseOrderViewSet, basename='purchase-order')
router.register('alerts', InventoryAlertViewSet, basename='alert')
router.register('reports', InventoryReportViewSet, basename='inventory-report')
router.register('warehouses', WarehouseViewSet, basename='warehouse')
router.register('warehouse-stock', WarehouseStockViewSet, basename='warehouse-stock')
router.register('transfers', WarehouseTransferViewSet, basename='warehouse-transfer')

urlpatterns = [
    path('', include(router.urls)),
]
