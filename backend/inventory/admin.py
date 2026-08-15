from django.contrib import admin
from .models import Category, Supplier, Product, StockMovement, PurchaseOrder, PurchaseOrderItem, InventoryAlert

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'created_at']
    list_filter = ['company']
    search_fields = ['name']

@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ['name', 'company', 'email', 'phone', 'is_active']
    list_filter = ['is_active', 'company']
    search_fields = ['name', 'email']

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['sku', 'name', 'company', 'category', 'quantity_in_stock', 'unit_price', 'is_active']
    list_filter = ['is_active', 'company', 'category']
    search_fields = ['sku', 'name', 'description']
    readonly_fields = ['created_at', 'updated_at']

@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ['product', 'movement_type', 'quantity', 'total_value', 'created_at']
    list_filter = ['movement_type', 'created_at']
    search_fields = ['product__name', 'reference']

@admin.register(PurchaseOrder)
class PurchaseOrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'supplier', 'status', 'total_amount', 'order_date']
    list_filter = ['status', 'order_date']
    search_fields = ['order_number', 'supplier__name']

@admin.register(PurchaseOrderItem)
class PurchaseOrderItemAdmin(admin.ModelAdmin):
    list_display = ['purchase_order', 'product', 'quantity', 'total_price']
    search_fields = ['product__name']

@admin.register(InventoryAlert)
class InventoryAlertAdmin(admin.ModelAdmin):
    list_display = ['alert_type', 'product', 'status', 'created_at']
    list_filter = ['alert_type', 'status', 'created_at']
    search_fields = ['product__name', 'message']
