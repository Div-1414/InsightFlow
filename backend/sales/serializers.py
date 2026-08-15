from rest_framework import serializers
from common.financials import calculate_financials, is_legacy_calculation
from .models import Customer, Sale, SaleItem
from inventory.models import Warehouse
from accounts.serializers import UserSerializer
from inventory.serializers import ProductSerializer

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = [
            'id', 'company', 'name', 'contact_person', 'email', 'phone',
            'address', 'gst_number', 'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['company', 'created_at', 'updated_at']

    def validate(self, attrs):
        company = self.context['request'].user.company

        # Enforce unique email per company
        email = attrs.get('email')
        if email:
            qs = Customer.objects.filter(company=company, email=email)
            if self.instance:
                qs = qs.exclude(id=self.instance.id)
            if qs.exists():
                raise serializers.ValidationError({"email": "A customer with this email already exists in your company."})

        # Enforce unique GST number per company (blank values are always allowed)
        gst_number = attrs.get('gst_number', '').strip()
        if gst_number:
            qs = Customer.objects.filter(company=company, gst_number=gst_number)
            if self.instance:
                qs = qs.exclude(id=self.instance.id)
            if qs.exists():
                raise serializers.ValidationError({"gst_number": "A customer with this GST Number already exists in your company."})

        return attrs

class SaleItemSerializer(serializers.ModelSerializer):
    product_details = ProductSerializer(source='product', read_only=True)
    warehouse_name = serializers.SerializerMethodField()

    def get_warehouse_name(self, obj):
        if obj.warehouse:
            return obj.warehouse.name
        return None

    class Meta:
        model = SaleItem
        fields = ['id', 'product', 'product_details', 'warehouse', 'warehouse_name', 'quantity', 'unit_price', 'total_price']
        read_only_fields = ['total_price', 'warehouse_name']

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    customer_details = CustomerSerializer(source='customer', read_only=True)
    created_by_details = UserSerializer(source='created_by', read_only=True)

    class Meta:
        model = Sale
        fields = [
            'id', 'company', 'customer', 'customer_details', 'invoice_number',
            'status', 'sale_date', 'subtotal', 'tax', 'discount', 'grand_total',
            'notes', 'created_by', 'created_by_details', 'created_at', 'updated_at',
            'items'
        ]
        read_only_fields = [
            'company', 'invoice_number', 'subtotal', 'grand_total', 
            'created_by', 'created_at', 'updated_at'
        ]

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        
        # Calculate totals
        subtotal = 0
        
        # Create sale
        sale = Sale.objects.create(**validated_data)
        
        for item_data in items_data:
            quantity = item_data.get('quantity', 1)
            unit_price = item_data.get('unit_price', 0)
            total_price = quantity * unit_price
            subtotal += total_price
            
            SaleItem.objects.create(
                sale=sale,
                product=item_data.get('product'),
                warehouse=item_data.get('warehouse'),
                quantity=quantity,
                unit_price=unit_price,
                total_price=total_price
            )
            
        tax = validated_data.get('tax', 0)
        discount = validated_data.get('discount', 0)
        
        fin = calculate_financials(subtotal, discount, tax)
        sale.subtotal = fin['subtotal']
        sale.grand_total = fin['grand_total']

            
        sale.save()
        return sale

    def update(self, instance, validated_data):
        # Don't allow changing items directly via update to simplify logic
        # For full edit, you usually handle it via separate actions or recreate.
        # But we'll just update top level fields here for simplicity.
        validated_data.pop('items', None)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        # Re-calc grand total in case tax or discount changed
        fin = calculate_financials(instance.subtotal, instance.discount, instance.tax)
        instance.grand_total = fin['grand_total']
            
        instance.save()
        return instance

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        # Handle legacy vs new calculation for rendering
        if is_legacy_calculation(instance.subtotal, instance.discount, instance.tax, instance.grand_total):
            rep['tax_amount'] = str(instance.tax)
            rep['discount_amount'] = str(instance.discount)
            rep['is_legacy_calculation'] = True
        else:
            fin = calculate_financials(instance.subtotal, instance.discount, instance.tax)
            rep['tax_amount'] = str(fin['tax_amount'])
            rep['discount_amount'] = str(fin['discount_amount'])
            rep['is_legacy_calculation'] = False
        return rep
