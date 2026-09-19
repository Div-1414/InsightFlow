import datetime
from django.db import transaction
from django.db.models import Sum, F
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Customer, Sale, SaleItem
from .serializers import CustomerSerializer, SaleSerializer
from .permissions import IsSalesSubscriberPermission
from inventory.models import Product, StockMovement, Warehouse, WarehouseStock
from inventory.views import sync_product_stock
from accounts.models import Company


class CustomerViewSet(viewsets.ModelViewSet):
    explicit_permissions = {'view': 'view_customers', 'manage': 'manage_customers'}
    serializer_class = CustomerSerializer
    permission_classes = [IsSalesSubscriberPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'contact_person', 'gst_number', 'email', 'phone']
    ordering_fields = ['name', 'created_at']
    
    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return Customer.objects.all()
        # Only show active customers by default
        return Customer.objects.filter(company=self.request.user.company, is_active=True)
        
    def perform_create(self, serializer):
        serializer.save(company=self.request.user.company)

    def destroy(self, request, *args, **kwargs):
        """
        Deletion Safety:
        - If the customer has existing sales → soft-delete (is_active=False) to preserve ERP history.
        - If no sales references exist → allow permanent deletion.
        """
        customer = self.get_object()

        has_sales = Sale.objects.filter(customer=customer).exists()

        if has_sales:
            # Soft delete — preserve historical invoices and reports
            customer.is_active = False
            customer.save(update_fields=['is_active'])
            return Response(
                {
                    "detail": "This customer has been deactivated because it is already referenced in business transactions. "
                              "Historical invoices and records remain intact.",
                    "soft_deleted": True,
                },
                status=status.HTTP_200_OK,
            )
        else:
            # No references — safe to permanently delete
            customer.delete()
            return Response(
                {"detail": "Customer permanently deleted.", "soft_deleted": False},
                status=status.HTTP_200_OK,
            )


class SaleViewSet(viewsets.ModelViewSet):
    serializer_class = SaleSerializer
    permission_classes = [IsSalesSubscriberPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['invoice_number', 'customer__name']
    ordering_fields = ['sale_date', 'grand_total']
    
    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return Sale.objects.all()
        return Sale.objects.filter(company=self.request.user.company)
        
    def generate_invoice_number(self):
        company = self.request.user.company
        today = datetime.date.today().strftime('%Y%m')
        
        last_sale = Sale.objects.filter(
            company=company,
            invoice_number__startswith=f"INV-{today}"
        ).order_by('-invoice_number').first()
        
        if last_sale:
            try:
                last_num = int(last_sale.invoice_number.split('-')[-1])
                new_num = last_num + 1
            except ValueError:
                new_num = 1
        else:
            new_num = 1
            
        return f"INV-{today}-{new_num:04d}"

    def _validate_item_warehouse_stock(self, items_data, company):
        """
        Pre-validate all line items for sufficient warehouse stock.
        Returns a list of errors (empty if all valid).
        Each item_data must include: product, warehouse (optional), quantity.
        """
        errors = []
        for i, item_data in enumerate(items_data):
            product_id = item_data.get('product')
            quantity = item_data.get('quantity', 1)
            warehouse_id = item_data.get('warehouse')

            # Resolve product
            try:
                if hasattr(product_id, 'id'):
                    product = product_id
                    product_id = product.id
                else:
                    product = Product.objects.get(id=product_id, company=company)
            except Product.DoesNotExist:
                errors.append(f"Row {i+1}: Product not found.")
                continue

            if not product.is_active:
                errors.append(f"Row {i+1}: Product '{product.name}' is inactive and cannot be sold.")
                continue

            try:
                quantity = int(quantity)
            except (TypeError, ValueError):
                errors.append(f"Row {i+1}: Invalid quantity.")
                continue

            if quantity <= 0:
                errors.append(f"Row {i+1}: Quantity must be greater than zero.")
                continue

            # Warehouse-based validation
            if warehouse_id:
                # Validate specific warehouse
                try:
                    if hasattr(warehouse_id, 'id'):
                        warehouse = warehouse_id
                    else:
                        warehouse = Warehouse.objects.get(id=warehouse_id, company=company)
                except Warehouse.DoesNotExist:
                    errors.append(f"Row {i+1}: Warehouse not found or does not belong to your company.")
                    continue

                if not warehouse.is_active:
                    errors.append(f"Row {i+1}: Warehouse '{warehouse.name}' is inactive.")
                    continue

                try:
                    wh_stock = WarehouseStock.objects.get(warehouse=warehouse, product=product, company=company)
                    if wh_stock.quantity < quantity:
                        errors.append(
                            f"Row {i+1}: Insufficient stock for '{product.name}' in {warehouse.name}. "
                            f"Available: {wh_stock.quantity}, Requested: {quantity}."
                        )
                except WarehouseStock.DoesNotExist:
                    errors.append(
                        f"Row {i+1}: No stock found for '{product.name}' in the selected warehouse."
                    )
            else:
                # No warehouse specified — fall back to total product stock check
                if product.quantity_in_stock < quantity:
                    errors.append(
                        f"Row {i+1}: Insufficient stock for '{product.name}'. "
                        f"Available: {product.quantity_in_stock}, Requested: {quantity}."
                    )

        return errors
        
    @transaction.atomic
    def perform_create(self, serializer):
        company = self.request.user.company
        
        # 1. Validate per-item warehouse stock
        items_data = self.request.data.get('items', [])
        errors = self._validate_item_warehouse_stock(items_data, company)
        if errors:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'error': ' | '.join(errors)})
                
        # 2. Save Sale
        invoice_number = self.generate_invoice_number()
        sale = serializer.save(
            company=company,
            created_by=self.request.user,
            invoice_number=invoice_number
        )
        
        # 3. Synchronize Inventory & Create Stock Movement per warehouse
        if sale.status == 'completed':
            self._sync_inventory_out(sale)
            self._record_treasury_in(sale)

        # 4. Notify on sale creation
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=company,
                receiver_user=None,
                notification_type='system',
                category='report',
                priority='normal',
                source_module='sales',
                title='New Sale Recorded',
                message=f'Invoice {sale.invoice_number} created for {sale.grand_total}.',
                action_url='/company/sales'
            )
            # 5. Check low stock on each sold product
            for item in sale.items.all():
                try:
                    product = item.product
                    if product and product.quantity_in_stock <= product.reorder_level:
                        NotificationService.send_notification(
                            company=company,
                            receiver_user=None,
                            notification_type='alert',
                            category='alert',
                            priority='high',
                            source_module='inventory',
                            title='Low Stock Alert',
                            message=f'{product.name} is running low. Current stock: {product.quantity_in_stock} units.',
                            action_url='/company/products'
                        )
                except Exception:
                    pass
        except Exception:
            pass

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def complete(self, request, pk=None):
        sale = self.get_object()
        if sale.status != 'draft':
            return Response({"error": "Only draft sales can be completed."}, status=status.HTTP_400_BAD_REQUEST)

        # Build items_data from existing SaleItem records for re-validation
        items_data = [
            {
                'product': item.product,
                'quantity': item.quantity,
                'warehouse': item.warehouse,
            }
            for item in sale.items.select_related('product', 'warehouse').all()
        ]

        errors = self._validate_item_warehouse_stock(items_data, sale.company)
        if errors:
            return Response({"error": ' | '.join(errors)}, status=status.HTTP_400_BAD_REQUEST)
                
        sale.status = 'completed'
        sale.save()
        self._sync_inventory_out(sale)
        self._record_treasury_in(sale)
        
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=sale.company,
                receiver_user=None,
                notification_type='system',
                category='report',
                priority='normal',
                source_module='sales',
                title='Sale Completed',
                message=f'Invoice {sale.invoice_number} completed. Total: {sale.grand_total}.',
                action_url='/company/sales'
            )
        except Exception:
            pass
        
        return Response(SaleSerializer(sale).data)
        
    def _record_treasury_in(self, sale):
        try:
            sub = getattr(sale.company, 'subscription', None)
            if sub and getattr(sub, 'can_access_business_advisor', False):
                from accounts.models import SuiteTreasury
                if not SuiteTreasury.objects.filter(company=sale.company, reference_type='sale', reference_id=str(sale.id)).exists():
                    SuiteTreasury.objects.create(
                        company=sale.company,
                        category='sale_income',
                        transaction_type='in',
                        amount=sale.grand_total,
                        transaction_source=f"Sale {sale.invoice_number}",
                        reference_type='sale',
                        reference_id=str(sale.id),
                        remarks=sale.notes or f"Revenue from completed sale {sale.invoice_number}",
                        date=sale.sale_date.date() if hasattr(sale.sale_date, 'date') else sale.sale_date,
                        created_by=sale.created_by
                    )
                    from accounts.suite_treasury_views import evaluate_low_balance_alert
                    evaluate_low_balance_alert(sale.company)
            else:
                from accounts.models import TreasuryTransaction
                if not TreasuryTransaction.objects.filter(company=sale.company, reference_type='sale', reference_id=str(sale.id)).exists():
                    TreasuryTransaction.objects.create(
                        company=sale.company,
                        category='sale_income',
                        transaction_type='in',
                        amount=sale.grand_total,
                        transaction_source=f"Sale {sale.invoice_number}",
                        reference_type='sale',
                        reference_id=str(sale.id),
                        remarks=sale.notes or f"Revenue from completed sale {sale.invoice_number}",
                        date=sale.sale_date.date() if hasattr(sale.sale_date, 'date') else sale.sale_date,
                        created_by=sale.created_by
                    )
        except Exception:
            pass

    def _sync_inventory_out(self, sale):
        """
        Deduct stock from the specific warehouse selected per line item.
        If no warehouse was set (legacy), fall back to total product stock deduction.
        Always generates a StockMovement per item.
        """
        for item in sale.items.select_related('product', 'warehouse').all():
            product = item.product
            if not product:
                continue

            warehouse = item.warehouse

            if warehouse:
                # Warehouse-based deduction (ERP mode)
                try:
                    wh_stock = WarehouseStock.objects.get(
                        warehouse=warehouse, product=product, company=sale.company
                    )
                    wh_stock.quantity -= item.quantity
                    wh_stock.save()
                except WarehouseStock.DoesNotExist:
                    # Defensive: should not happen after validation, but fail safe
                    pass

                previous_stock = product.quantity_in_stock
                sync_product_stock(product)
                product.refresh_from_db()

                StockMovement.objects.create(
                    company=sale.company,
                    product=product,
                    warehouse=warehouse,
                    movement_type='out',
                    quantity=item.quantity,
                    previous_stock=previous_stock,
                    new_stock=product.quantity_in_stock,
                    unit_price=item.unit_price,
                    reference=f"Sale: {sale.invoice_number}",
                    notes=f"Sold from {warehouse.name}",
                    user=sale.created_by
                )
            else:
                # Legacy fallback: deduct from product directly (no warehouse record)
                previous_stock = product.quantity_in_stock
                product.quantity_in_stock -= item.quantity
                product.save()

                StockMovement.objects.create(
                    company=sale.company,
                    product=product,
                    movement_type='out',
                    quantity=item.quantity,
                    previous_stock=previous_stock,
                    new_stock=product.quantity_in_stock,
                    unit_price=item.unit_price,
                    reference=f"Sale: {sale.invoice_number}",
                    user=sale.created_by
                )

    @action(detail=True, methods=['get'])
    def invoice(self, request, pk=None):
        # Dedicated endpoint to retrieve full invoice data for future PDF generation
        sale = self.get_object()
        
        logo_url = None
        company = sale.company
        
        logo_url = company.logo.url if hasattr(company, 'logo') and company.logo else None
        
        invoice_data = {
            "invoice_number": sale.invoice_number,
            "sale_date": sale.sale_date,
            "status": sale.status,
            "company": {
                "name": company.name,
                "email": getattr(company, 'email', ''),
                "phone": getattr(company, 'phone', ''),
                "address": getattr(company, 'address', ''),
                "logo_url": logo_url
            },
            "customer": {
                "name": sale.customer.name if sale.customer else "Guest",
                "contact_person": sale.customer.contact_person if sale.customer else "",
                "email": sale.customer.email if sale.customer else "",
                "phone": sale.customer.phone if sale.customer else "",
                "address": sale.customer.address if sale.customer else "",
                "gst_number": sale.customer.gst_number if sale.customer else "",
            },
            "items": [
                {
                    "product_name": item.product.name if item.product else "Deleted Product",
                    "warehouse_name": item.warehouse.name if item.warehouse else None,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "total_price": item.total_price
                }
                for item in sale.items.select_related('product', 'warehouse').all()
            ],
            "subtotal": sale.subtotal,
            "tax": sale.tax,
            "discount": sale.discount,
            "grand_total": sale.grand_total,
            "notes": sale.notes
        }
        
        return Response(invoice_data)
