from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Sum, F, Q
from django.utils import timezone
from accounts.middleware import TenantMiddleware
from .models import (
    Category, Supplier, generate_supplier_code, Product, StockMovement, PurchaseOrder,
    PurchaseOrderItem, InventoryAlert, Warehouse, WarehouseStock, WarehouseTransfer
)
from .serializers import (
    CategorySerializer, SupplierSerializer, ProductSerializer,
    StockMovementSerializer, PurchaseOrderSerializer, PurchaseOrderItemSerializer,
    InventoryAlertSerializer, WarehouseSerializer, WarehouseStockSerializer,
    WarehouseTransferSerializer
)
from accounts.models import Subscription
import datetime


# ---------------------------------------------------------------------------
# Permissions
# ---------------------------------------------------------------------------

class IsInventorySubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner:
            return True
        try:
            if not request.user.can_access_inventory:
                return False
            
            # Allow views to define their specific explicit permissions, default to inventory
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_inventory', 'manage': 'manage_inventory'})
            
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def sync_product_stock(product):
    """
    Recompute product.quantity_in_stock as the SUM of all WarehouseStock
    entries for this product. This is the single place where the mirror field
    is updated — never write quantity_in_stock directly elsewhere.
    """
    total = WarehouseStock.objects.filter(product=product).aggregate(
        total=Sum('quantity')
    )['total'] or 0
    product.quantity_in_stock = total
    product.save(update_fields=['quantity_in_stock'])


def generate_transfer_ref(company):
    """
    Generate a professional transfer reference number: TRF-YYYYMM-XXXX
    Sequential within the month for this company.
    """
    month_str = datetime.date.today().strftime('%Y%m')
    prefix = f"TRF-{month_str}-"
    last = WarehouseTransfer.objects.filter(
        company=company,
        transfer_ref__startswith=prefix
    ).order_by('-transfer_ref').first()

    if last:
        try:
            last_num = int(last.transfer_ref.split('-')[-1])
            new_num = last_num + 1
        except (ValueError, IndexError):
            new_num = 1
    else:
        new_num = 1

    return f"{prefix}{new_num:04d}"


def _get_active_warehouse(warehouse_id, company):
    """
    Fetch a warehouse by ID, validating it belongs to the company and is active.
    Returns (warehouse, error_response) — one will always be None.
    """
    try:
        wh = Warehouse.objects.get(id=warehouse_id, company=company)
    except Warehouse.DoesNotExist:
        return None, Response(
            {'error': 'Warehouse not found or does not belong to your company.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    if not wh.is_active:
        return None, Response(
            {'error': f'Warehouse "{wh.name}" is inactive. Please select an active warehouse.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    return wh, None


# ---------------------------------------------------------------------------
# Base ViewSet
# ---------------------------------------------------------------------------

class BaseTenantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsInventorySubscriberPermission]
    
    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return self.queryset_model.objects.all()
        return self.queryset_model.objects.filter(company=self.request.user.company)
    
    def perform_create(self, serializer):
        serializer.save(company=self.request.user.company)


# ---------------------------------------------------------------------------
# Category / Supplier
# ---------------------------------------------------------------------------

class CategoryViewSet(BaseTenantViewSet):
    queryset_model = Category
    serializer_class = CategorySerializer


class SupplierViewSet(BaseTenantViewSet):
    explicit_permissions = {'view': 'view_suppliers', 'manage': 'manage_suppliers'}
    queryset_model = Supplier
    serializer_class = SupplierSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['supplier_code', 'name', 'contact_person', 'email', 'phone']
    ordering_fields = ['supplier_code', 'name', 'created_at']

    def perform_create(self, serializer):
        company = self.request.user.company
        code = generate_supplier_code(company)
        serializer.save(company=company, supplier_code=code)


# ---------------------------------------------------------------------------
# Product
# ---------------------------------------------------------------------------

class ProductViewSet(BaseTenantViewSet):
    queryset_model = Product
    serializer_class = ProductSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['sku', 'name', 'description']
    ordering_fields = ['name', 'quantity_in_stock', 'unit_price', 'created_at']

    def get_queryset(self):
        queryset = super().get_queryset().select_related('category', 'supplier')
        
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category_id=category)
            
        supplier = self.request.query_params.get('supplier')
        if supplier:
            queryset = queryset.filter(supplier_id=supplier)
            
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
            
        in_stock = self.request.query_params.get('in_stock')
        if in_stock == 'true':
            queryset = queryset.filter(quantity_in_stock__gt=0)
            
        filter_status = self.request.query_params.get('status')
        if filter_status:
            if filter_status == 'low_stock':
                queryset = queryset.filter(quantity_in_stock__lte=F('reorder_level'), quantity_in_stock__gt=0)
            elif filter_status == 'out_of_stock':
                queryset = queryset.filter(quantity_in_stock__lte=0)
            elif filter_status == 'overstock':
                queryset = queryset.filter(quantity_in_stock__gte=F('max_stock_level'))
        return queryset

    def perform_create(self, serializer):
        # Products always start with quantity_in_stock = 0.
        # Opening stock must be added through the opening_stock action.
        serializer.save(company=self.request.user.company, quantity_in_stock=0)

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def opening_stock(self, request, pk=None):
        """
        Add Opening Stock to a product via a specific warehouse.
        This is the ONLY way to initialize product stock during setup.
        Flow: WarehouseStock -> sync_product_stock -> StockMovement
        """
        product = self.get_object()
        company = request.user.company

        warehouse_id = request.data.get('warehouse_id')
        quantity = request.data.get('quantity', 0)
        remarks = request.data.get('remarks', '')

        if not warehouse_id:
            return Response({'error': 'Warehouse is required to add Opening Stock.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({'error': 'Quantity must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({'error': 'Opening Stock quantity must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate warehouse
        warehouse, err = _get_active_warehouse(warehouse_id, company)
        if err:
            return err

        # Check for active warehouses message
        active_warehouses = Warehouse.objects.filter(company=company, is_active=True)
        if not active_warehouses.exists():
            return Response(
                {'error': 'No warehouse exists. Please create a warehouse before adding inventory.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get or create WarehouseStock entry
        wh_stock, _ = WarehouseStock.objects.get_or_create(
            company=company,
            warehouse=warehouse,
            product=product,
            defaults={'quantity': 0}
        )

        previous_wh_qty = wh_stock.quantity
        wh_stock.quantity += quantity
        wh_stock.save()

        # Sync product mirror field
        previous_product_stock = product.quantity_in_stock
        sync_product_stock(product)
        product.refresh_from_db()

        # Audit trail
        StockMovement.objects.create(
            company=company,
            product=product,
            warehouse=warehouse,
            movement_type='opening',
            quantity=quantity,
            previous_stock=previous_product_stock,
            new_stock=product.quantity_in_stock,
            unit_price=product.cost_price,
            reference='Opening Stock',
            notes=remarks or f'Opening Stock added to {warehouse.name}',
            user=request.user
        )

        return Response({
            'success': True,
            'warehouse': warehouse.name,
            'quantity_added': quantity,
            'warehouse_quantity': wh_stock.quantity,
            'total_product_stock': product.quantity_in_stock,
        })

    @action(detail=True, methods=['get'])
    def warehouse_distribution(self, request, pk=None):
        """
        Return warehouse-by-warehouse stock breakdown for a product.
        Feature 7: Warehouse Distribution panel.
        """
        product = self.get_object()
        company = request.user.company if not request.user.is_platform_owner else None

        qs = WarehouseStock.objects.select_related('warehouse').filter(product=product, quantity__gt=0)
        if company:
            qs = qs.filter(company=company)

        data = [
            {
                'warehouse_id': str(ws.warehouse.id),
                'warehouse_name': ws.warehouse.name,
                'location': ws.warehouse.location or '',
                'quantity': ws.quantity,
                'is_active': ws.warehouse.is_active,
            }
            for ws in qs
        ]
        return Response({
            'product_id': str(product.id),
            'product_name': product.name,
            'total_stock': product.quantity_in_stock,
            'distribution': data,
        })

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def stock_in(self, request, pk=None):
        """Manual stock-in — requires a warehouse."""
        product = self.get_object()
        company = request.user.company
        quantity = request.data.get('quantity', 0)
        warehouse_id = request.data.get('warehouse_id')
        unit_price = request.data.get('unit_price', product.cost_price)

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({'error': 'Quantity must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({'error': 'Quantity must be positive.'}, status=status.HTTP_400_BAD_REQUEST)

        if not warehouse_id:
            return Response({'error': 'Warehouse is required for Stock In.'}, status=status.HTTP_400_BAD_REQUEST)

        warehouse, err = _get_active_warehouse(warehouse_id, company)
        if err:
            return err

        wh_stock, _ = WarehouseStock.objects.get_or_create(
            company=company, warehouse=warehouse, product=product, defaults={'quantity': 0}
        )
        wh_stock.quantity += quantity
        wh_stock.save()

        previous_stock = product.quantity_in_stock
        sync_product_stock(product)
        product.refresh_from_db()

        StockMovement.objects.create(
            company=product.company,
            product=product,
            warehouse=warehouse,
            movement_type='in',
            quantity=quantity,
            previous_stock=previous_stock,
            new_stock=product.quantity_in_stock,
            unit_price=unit_price,
            reference=request.data.get('reference', ''),
            notes=request.data.get('notes', ''),
            user=request.user
        )

        return Response(ProductSerializer(product).data)

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def stock_out(self, request, pk=None):
        """Manual stock-out — requires a warehouse."""
        product = self.get_object()
        company = request.user.company
        quantity = request.data.get('quantity', 0)
        warehouse_id = request.data.get('warehouse_id')

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({'error': 'Quantity must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({'error': 'Quantity must be positive.'}, status=status.HTTP_400_BAD_REQUEST)

        if not warehouse_id:
            return Response({'error': 'Warehouse is required for Stock Out.'}, status=status.HTTP_400_BAD_REQUEST)

        warehouse, err = _get_active_warehouse(warehouse_id, company)
        if err:
            return err

        try:
            wh_stock = WarehouseStock.objects.get(warehouse=warehouse, product=product, company=company)
        except WarehouseStock.DoesNotExist:
            return Response({'error': f'No stock found for this product in {warehouse.name}.'}, status=status.HTTP_400_BAD_REQUEST)

        if wh_stock.quantity < quantity:
            return Response(
                {'error': f'Insufficient stock in {warehouse.name}. Available: {wh_stock.quantity}, Requested: {quantity}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        wh_stock.quantity -= quantity
        wh_stock.save()

        previous_stock = product.quantity_in_stock
        sync_product_stock(product)
        product.refresh_from_db()

        StockMovement.objects.create(
            company=product.company,
            product=product,
            warehouse=warehouse,
            movement_type='out',
            quantity=quantity,
            previous_stock=previous_stock,
            new_stock=product.quantity_in_stock,
            unit_price=product.cost_price,
            reference=request.data.get('reference', ''),
            notes=request.data.get('notes', ''),
            user=request.user
        )

        return Response(ProductSerializer(product).data)

    @action(detail=False, methods=['get'])
    def stock_summary(self, request):
        queryset = self.get_queryset()
        
        total_products = queryset.count()
        total_stock_value = sum(p.stock_value for p in queryset)
        low_stock = queryset.filter(quantity_in_stock__lte=F('reorder_level'), quantity_in_stock__gt=0).count()
        out_of_stock = queryset.filter(quantity_in_stock__lte=0).count()
        overstock = queryset.filter(quantity_in_stock__gte=F('max_stock_level')).count()
        
        return Response({
            'total_products': total_products,
            'total_stock_value': total_stock_value,
            'low_stock': low_stock,
            'out_of_stock': out_of_stock,
            'overstock': overstock,
        })


# ---------------------------------------------------------------------------
# Stock Movements
# ---------------------------------------------------------------------------

class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockMovementSerializer
    permission_classes = [IsInventorySubscriberPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['product__name', 'reference', 'transfer_ref']
    ordering_fields = ['created_at', 'quantity']

    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return StockMovement.objects.select_related('product', 'warehouse', 'user').all()
        return StockMovement.objects.select_related('product', 'warehouse', 'user').filter(
            company=self.request.user.company
        )


# ---------------------------------------------------------------------------
# Purchase Orders
# ---------------------------------------------------------------------------

class PurchaseOrderViewSet(viewsets.ModelViewSet):
    explicit_permissions = {'view': 'view_purchases', 'manage': 'manage_purchases'}
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsInventorySubscriberPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['order_number', 'supplier__name', 'supplier__supplier_code']
    ordering_fields = ['order_date', 'status', 'total_amount']

    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return PurchaseOrder.objects.all()
        return PurchaseOrder.objects.filter(company=self.request.user.company)

    def perform_create(self, serializer):
        order = serializer.save(company=self.request.user.company)
        if order.status == 'received':
            self._record_treasury_out(order)

    def perform_update(self, serializer):
        order = serializer.save()
        if order.status == 'received':
            self._record_treasury_out(order)

    @action(detail=True, methods=['post'])
    def add_item(self, request, pk=None):
        order = self.get_object()
        serializer = PurchaseOrderItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        product = serializer.validated_data['product']
        if product.supplier_id != order.supplier_id:
            return Response(
                {'error': f"Product '{product.name}' does not belong to the selected supplier ({order.supplier.name})."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer.save(purchase_order=order)
        
        # Recalculate total
        order.total_amount = sum(item.total_price for item in order.items.all())
        order.save()
        
        return Response(PurchaseOrderSerializer(order).data)

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def receive(self, request, pk=None):
        """
        Receive a purchase order into a specific warehouse.
        Requires: warehouse_id in POST body.
        Each item increases WarehouseStock for the selected warehouse only.
        Product.quantity_in_stock is synchronized automatically.
        """
        order = self.get_object()
        if order.status != 'pending':
            return Response({'error': 'Order must be pending to be received.'}, status=status.HTTP_400_BAD_REQUEST)

        warehouse_id = request.data.get('warehouse_id')
        if not warehouse_id:
            return Response(
                {'error': 'Warehouse is required for receiving. Please select the warehouse where goods are being stored.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        warehouse, err = _get_active_warehouse(warehouse_id, request.user.company)
        if err:
            return err

        for item in order.items.all():
            product = item.product

            # Update WarehouseStock
            wh_stock, _ = WarehouseStock.objects.get_or_create(
                company=order.company,
                warehouse=warehouse,
                product=product,
                defaults={'quantity': 0}
            )
            wh_stock.quantity += item.quantity
            wh_stock.save()

            # Sync mirror field
            previous_stock = product.quantity_in_stock
            sync_product_stock(product)
            product.refresh_from_db()

            # Audit trail
            StockMovement.objects.create(
                company=order.company,
                product=product,
                warehouse=warehouse,
                movement_type='in',
                quantity=item.quantity,
                previous_stock=previous_stock,
                new_stock=product.quantity_in_stock,
                unit_price=item.unit_price,
                reference=f"PO: {order.order_number}",
                notes=f"Goods received at {warehouse.name}",
                user=request.user
            )

        order.status = 'received'
        order.received_date = request.data.get('received_date')
        order.received_warehouse = warehouse
        order.save()
        self._record_treasury_out(order)
        
        return Response(PurchaseOrderSerializer(order).data)

    def _record_treasury_out(self, order):
        try:
            sub = getattr(order.company, 'subscription', None)
            if sub and getattr(sub, 'can_access_business_advisor', False):
                from accounts.models import SuiteTreasury
                if not SuiteTreasury.objects.filter(company=order.company, reference_type='purchase', reference_id=str(order.id)).exists():
                    SuiteTreasury.objects.create(
                        company=order.company,
                        category='purchase_expense',
                        transaction_type='out',
                        amount=order.total_amount,
                        transaction_source=f"Purchase {order.order_number}",
                        reference_type='purchase',
                        reference_id=str(order.id),
                        remarks=order.notes or f"Expense for received PO {order.order_number}",
                        date=order.received_date.date() if hasattr(order.received_date, 'date') else (order.received_date or order.order_date.date() if hasattr(order.order_date, 'date') else order.order_date),
                        created_by=self.request.user if hasattr(self, 'request') and self.request and hasattr(self.request, 'user') else None
                    )
                    from accounts.suite_treasury_views import evaluate_low_balance_alert
                    evaluate_low_balance_alert(order.company)
            else:
                from accounts.models import TreasuryTransaction
                if not TreasuryTransaction.objects.filter(company=order.company, reference_type='purchase', reference_id=str(order.id)).exists():
                    TreasuryTransaction.objects.create(
                        company=order.company,
                        category='purchase_expense',
                        transaction_type='out',
                        amount=order.total_amount,
                        transaction_source=f"Purchase {order.order_number}",
                        reference_type='purchase',
                        reference_id=str(order.id),
                        remarks=order.notes or f"Expense for received PO {order.order_number}",
                        date=order.received_date.date() if hasattr(order.received_date, 'date') else (order.received_date or order.order_date.date() if hasattr(order.order_date, 'date') else order.order_date),
                        created_by=self.request.user if hasattr(self, 'request') and self.request and hasattr(self.request, 'user') else None
                    )
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Inventory Alerts
# ---------------------------------------------------------------------------

class InventoryAlertViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InventoryAlertSerializer
    permission_classes = [IsInventorySubscriberPermission]

    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return InventoryAlert.objects.all()
        return InventoryAlert.objects.filter(company=self.request.user.company)

    @action(detail=True, methods=['post'])
    def acknowledge(self, request, pk=None):
        alert = self.get_object()
        alert.status = 'acknowledged'
        alert.save()
        return Response(InventoryAlertSerializer(alert).data)

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.status = 'resolved'
        alert.resolved_at = timezone.now()
        alert.save()
        return Response(InventoryAlertSerializer(alert).data)


# ---------------------------------------------------------------------------
# Inventory Report
# ---------------------------------------------------------------------------

class InventoryReportViewSet(viewsets.ViewSet):
    permission_classes = [IsInventorySubscriberPermission]

    def list(self, request):
        company = request.user.company if not request.user.is_platform_owner else None
        if company:
            products = Product.objects.filter(company=company)
        else:
            products = Product.objects.all()
        
        return Response({
            'total_products': products.count(),
            'total_stock_value': sum(p.stock_value for p in products),
            'low_stock_count': products.filter(quantity_in_stock__lte=F('reorder_level'), quantity_in_stock__gt=0).count(),
            'out_of_stock_count': products.filter(quantity_in_stock__lte=0).count(),
            'overstock_count': products.filter(quantity_in_stock__gte=F('max_stock_level')).count(),
            'category_breakdown': [
                {'name': c.name, 'count': c.product_set.count()}
                for c in Category.objects.filter(company=company)
            ] if company else [],
        })


# ---------------------------------------------------------------------------
# Warehouse
# ---------------------------------------------------------------------------

class WarehouseViewSet(BaseTenantViewSet):
    explicit_permissions = {'view': 'view_inventory', 'manage': 'manage_warehouses'}
    queryset_model = Warehouse
    serializer_class = WarehouseSerializer

    @action(detail=True, methods=['post'])
    def assign_stock(self, request, pk=None):
        """
        Legacy opening stock assignment — sets warehouse quantity to a specific value.
        Kept for backward compatibility. Prefer the opening_stock action on ProductViewSet.
        """
        warehouse = self.get_object()
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity', 0)

        if not product_id:
            return Response({'error': 'Product ID is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({'error': 'Quantity must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity < 0:
            return Response({'error': 'Quantity cannot be negative.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            product = Product.objects.get(id=product_id, company=request.user.company)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)

        stock_obj, created = WarehouseStock.objects.get_or_create(
            company=request.user.company,
            warehouse=warehouse,
            product=product,
            defaults={'quantity': 0}
        )

        old_quantity = stock_obj.quantity
        diff = quantity - old_quantity
        stock_obj.quantity = quantity
        stock_obj.save()

        # Sync mirror field
        previous_stock = product.quantity_in_stock
        sync_product_stock(product)
        product.refresh_from_db()

        # Log movement
        if diff != 0:
            StockMovement.objects.create(
                company=request.user.company,
                product=product,
                warehouse=warehouse,
                movement_type='adjustment',
                quantity=diff,
                previous_stock=previous_stock,
                new_stock=product.quantity_in_stock,
                unit_price=product.cost_price,
                reference=f"WH Assignment: {warehouse.name}",
                notes=f"Manual stock assignment to {warehouse.name}. Delta: {diff}",
                user=request.user
            )

        return Response(WarehouseStockSerializer(stock_obj).data)

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def transfer_stock(self, request, pk=None):
        """
        Transfer stock from this warehouse to another.
        Creates a formal WarehouseTransfer record with a professional reference number.
        Creates two StockMovement records (transfer_out + transfer_in) linked by transfer_ref.
        Overall product.quantity_in_stock remains unchanged.
        """
        src_warehouse = self.get_object()
        dest_warehouse_id = request.data.get('destination_warehouse_id')
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity', 0)
        remarks = request.data.get('remarks', '')
        company = request.user.company

        # --- Validate inputs ---
        if not dest_warehouse_id:
            return Response({'error': 'Destination warehouse is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not product_id:
            return Response({'error': 'Product is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({'error': 'Quantity must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({'error': 'Transfer quantity must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

        if str(dest_warehouse_id) == str(src_warehouse.id):
            return Response({'error': 'Source and destination warehouses must be different.'}, status=status.HTTP_400_BAD_REQUEST)

        # --- Validate destination warehouse ---
        dest_warehouse, err = _get_active_warehouse(dest_warehouse_id, company)
        if err:
            return err

        # --- Validate source warehouse is active ---
        if not src_warehouse.is_active:
            return Response({'error': f'Source warehouse "{src_warehouse.name}" is inactive.'}, status=status.HTTP_400_BAD_REQUEST)

        # --- Validate product ---
        try:
            product = Product.objects.get(id=product_id, company=company)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found or does not belong to your company.'}, status=status.HTTP_404_NOT_FOUND)

        # --- Validate source stock ---
        try:
            src_stock = WarehouseStock.objects.get(warehouse=src_warehouse, product=product, company=company)
        except WarehouseStock.DoesNotExist:
            return Response({'error': f'No stock found for this product in {src_warehouse.name}.'}, status=status.HTTP_400_BAD_REQUEST)

        if src_stock.quantity < quantity:
            return Response(
                {'error': f'Insufficient stock in {src_warehouse.name}. Available: {src_stock.quantity}, Requested: {quantity}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # --- Perform transfer ---
        dest_stock, _ = WarehouseStock.objects.get_or_create(
            company=company,
            warehouse=dest_warehouse,
            product=product,
            defaults={'quantity': 0}
        )

        src_stock.quantity -= quantity
        src_stock.save()

        dest_stock.quantity += quantity
        dest_stock.save()

        # Generate formal transfer reference
        transfer_ref = generate_transfer_ref(company)

        # Create WarehouseTransfer audit record
        transfer = WarehouseTransfer.objects.create(
            company=company,
            transfer_ref=transfer_ref,
            product=product,
            source_warehouse=src_warehouse,
            destination_warehouse=dest_warehouse,
            quantity=quantity,
            remarks=remarks,
            status='completed',
            created_by=request.user
        )

        # Create two StockMovement records linked by transfer_ref
        # Product total remains unchanged — do NOT call sync_product_stock here
        StockMovement.objects.create(
            company=company,
            product=product,
            warehouse=src_warehouse,
            movement_type='transfer_out',
            quantity=quantity,
            previous_stock=src_stock.quantity + quantity,
            new_stock=src_stock.quantity,
            unit_price=product.cost_price,
            reference=f"Transfer to {dest_warehouse.name}",
            transfer_ref=transfer_ref,
            notes=remarks or f"Stock transferred to {dest_warehouse.name}",
            user=request.user
        )

        StockMovement.objects.create(
            company=company,
            product=product,
            warehouse=dest_warehouse,
            movement_type='transfer_in',
            quantity=quantity,
            previous_stock=dest_stock.quantity - quantity,
            new_stock=dest_stock.quantity,
            unit_price=product.cost_price,
            reference=f"Transfer from {src_warehouse.name}",
            transfer_ref=transfer_ref,
            notes=remarks or f"Stock received from {src_warehouse.name}",
            user=request.user
        )

        return Response({
            'success': True,
            'transfer_ref': transfer_ref,
            'product': product.name,
            'from_warehouse': src_warehouse.name,
            'to_warehouse': dest_warehouse.name,
            'quantity': quantity,
            'source_remaining': src_stock.quantity,
            'destination_total': dest_stock.quantity,
        })


# ---------------------------------------------------------------------------
# Warehouse Stock
# ---------------------------------------------------------------------------

class WarehouseStockViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = WarehouseStockSerializer
    permission_classes = [IsInventorySubscriberPermission]

    def get_queryset(self):
        qs = WarehouseStock.objects.select_related('warehouse', 'product').all()
        if not self.request.user.is_platform_owner:
            qs = qs.filter(company=self.request.user.company)
        warehouse_id = self.request.query_params.get('warehouse')
        product_id = self.request.query_params.get('product')
        if warehouse_id:
            qs = qs.filter(warehouse_id=warehouse_id)
        if product_id:
            qs = qs.filter(product_id=product_id)
        return qs


# ---------------------------------------------------------------------------
# Warehouse Transfers
# ---------------------------------------------------------------------------

class WarehouseTransferViewSet(viewsets.ReadOnlyModelViewSet):
    explicit_permissions = {'view': 'view_inventory', 'manage': 'manage_stock'}
    """
    Read-only view of all Warehouse Transfers (Transfer History).
    Transfers are created through the WarehouseViewSet.transfer_stock action.
    """
    serializer_class = WarehouseTransferSerializer
    permission_classes = [IsInventorySubscriberPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['transfer_ref', 'product__name', 'source_warehouse__name', 'destination_warehouse__name']
    ordering_fields = ['created_at', 'quantity', 'transfer_ref']

    def get_queryset(self):
        qs = WarehouseTransfer.objects.select_related(
            'product', 'source_warehouse', 'destination_warehouse', 'created_by'
        ).all()
        if not self.request.user.is_platform_owner:
            qs = qs.filter(company=self.request.user.company)
        # Optional filters
        product_id = self.request.query_params.get('product')
        src_id = self.request.query_params.get('source_warehouse')
        dst_id = self.request.query_params.get('destination_warehouse')
        if product_id:
            qs = qs.filter(product_id=product_id)
        if src_id:
            qs = qs.filter(source_warehouse_id=src_id)
        if dst_id:
            qs = qs.filter(destination_warehouse_id=dst_id)
        return qs
