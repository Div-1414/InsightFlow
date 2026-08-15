from rest_framework import serializers
from .models import (
    Category, Supplier, Product, StockMovement, PurchaseOrder,
    PurchaseOrderItem, InventoryAlert, Warehouse, WarehouseStock, WarehouseTransfer
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = [
            'id', 'supplier_code', 'name', 'email', 'phone',
            'address', 'contact_person', 'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'supplier_code', 'created_at', 'updated_at']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    stock_status = serializers.CharField(read_only=True)
    stock_value = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    
    class Meta:
        model = Product
        fields = [
            'id', 'sku', 'name', 'description', 'category', 'category_name',
            'supplier', 'supplier_name', 'unit_price', 'cost_price',
            'quantity_in_stock', 'reorder_level', 'max_stock_level',
            'unit_of_measure', 'is_active', 'expiry_date', 'image',
            'stock_status', 'stock_value', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'quantity_in_stock', 'created_at', 'updated_at']


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    warehouse_name = serializers.SerializerMethodField()
    user_name = serializers.SerializerMethodField()

    def get_warehouse_name(self, obj):
        if obj.warehouse:
            return obj.warehouse.name
        return None

    def get_user_name(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.first_name or obj.user.email
        return 'System'
    
    class Meta:
        model = StockMovement
        fields = [
            'id', 'product', 'product_name', 'warehouse', 'warehouse_name',
            'movement_type', 'quantity', 'previous_stock', 'new_stock',
            'unit_price', 'total_value', 'reference', 'transfer_ref',
            'notes', 'user', 'user_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = PurchaseOrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'total_price']
        read_only_fields = ['id', 'total_price']


class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    supplier_code = serializers.CharField(source='supplier.supplier_code', read_only=True)
    received_warehouse_name = serializers.CharField(source='received_warehouse.name', read_only=True)
    items = PurchaseOrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = PurchaseOrder
        fields = [
            'id', 'supplier', 'supplier_name', 'supplier_code', 'order_number', 'status',
            'total_amount', 'order_date', 'expected_date', 'received_date',
            'received_warehouse', 'received_warehouse_name', 'notes', 'items'
        ]
        read_only_fields = ['id', 'order_date', 'total_amount']


class InventoryAlertSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    
    class Meta:
        model = InventoryAlert
        fields = ['id', 'product', 'product_name', 'product_sku', 'alert_type', 'message', 'status', 'created_at', 'resolved_at']
        read_only_fields = ['id', 'created_at']


class WarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Warehouse
        fields = ['id', 'name', 'location', 'contact_phone', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class WarehouseStockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    warehouse_location = serializers.CharField(source='warehouse.location', read_only=True)

    class Meta:
        model = WarehouseStock
        fields = ['id', 'warehouse', 'warehouse_name', 'warehouse_location', 'product', 'product_name', 'product_sku', 'quantity', 'updated_at']
        read_only_fields = ['id', 'updated_at']


class WarehouseTransferSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    source_warehouse_name = serializers.CharField(source='source_warehouse.name', read_only=True)
    destination_warehouse_name = serializers.CharField(source='destination_warehouse.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.first_name or obj.created_by.email
        return 'System'

    class Meta:
        model = WarehouseTransfer
        fields = [
            'id', 'transfer_ref', 'product', 'product_name', 'product_sku',
            'source_warehouse', 'source_warehouse_name',
            'destination_warehouse', 'destination_warehouse_name',
            'quantity', 'remarks', 'status', 'created_by', 'created_by_name', 'created_at'
        ]
        read_only_fields = ['id', 'transfer_ref', 'status', 'created_at']
