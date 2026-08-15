from rest_framework import serializers
from .models import SuiteTreasury, CompanySettings
from decimal import Decimal


class SuiteTreasurySerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    transaction_type = serializers.CharField(required=False)
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    reference_type_display = serializers.CharField(source='get_reference_type_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    credit = serializers.SerializerMethodField()
    debit = serializers.SerializerMethodField()
    balance_before = serializers.SerializerMethodField()
    balance_after = serializers.SerializerMethodField()
    is_read_only = serializers.SerializerMethodField()
    
    class Meta:
        model = SuiteTreasury
        fields = [
            'id', 'company', 'category', 'category_display',
            'transaction_type', 'transaction_type_display',
            'amount', 'transaction_source', 'reference_type', 'reference_type_display',
            'reference_id', 'remarks', 'date', 'created_by', 'created_by_name',
            'created_at', 'updated_at', 'credit', 'debit',
            'balance_before', 'balance_after', 'is_read_only'
        ]
        read_only_fields = [
            'id', 'company', 'created_by', 'created_at', 'updated_at',
            'reference_type', 'reference_id', 'transaction_source',
            'credit', 'debit', 'balance_before', 'balance_after', 'is_read_only'
        ]
        extra_kwargs = {'transaction_type': {'required': False}}

    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name()
            return full_name if full_name.strip() else obj.created_by.username
        return 'System'

    def _get_map_val(self, obj, key, default=0.0):
        bmap = self.context.get('balance_map', {})
        res = bmap.get(str(obj.id))
        if res is not None and key in res:
            return res[key]
        return default

    def get_credit(self, obj):
        default_val = float(obj.amount) if obj.transaction_type == 'in' else 0.0
        return self._get_map_val(obj, 'credit', default_val)

    def get_debit(self, obj):
        default_val = float(obj.amount) if obj.transaction_type == 'out' else 0.0
        return self._get_map_val(obj, 'debit', default_val)

    def get_balance_before(self, obj):
        return self._get_map_val(obj, 'balance_before', 0.0)

    def get_balance_after(self, obj):
        default_val = float(obj.amount) if obj.transaction_type == 'in' else -float(obj.amount)
        return self._get_map_val(obj, 'balance_after', default_val)

    def get_is_read_only(self, obj):
        return obj.reference_type != 'manual'

    def validate_amount(self, value):
        if value <= Decimal('0.00'):
            raise serializers.ValidationError("Transaction amount must be greater than zero.")
        return value

    def validate(self, data):
        # Prevent overdraft on manual withdrawals unless explicitly permitted
        tx_type = data.get('transaction_type', getattr(self.instance, 'transaction_type', None))
        amount = data.get('amount', getattr(self.instance, 'amount', Decimal('0.00')))
        
        # When creating manual withdrawals, check available balance in context if provided
        if not self.instance and tx_type == 'out':
            current_balance = self.context.get('current_balance')
            if current_balance is not None and current_balance < amount:
                raise serializers.ValidationError({"amount": "Insufficient treasury funds for this withdrawal. Overdraft is not permitted."})
        return data

    def update(self, instance, validated_data):
        if instance.reference_type != 'manual':
            raise serializers.ValidationError("Automatically generated system transactions are read-only and cannot be manually modified or deleted.")
        return super().update(instance, validated_data)



class SuiteTreasurySummarySerializer(serializers.Serializer):
    opening_balance = serializers.DecimalField(max_digits=20, decimal_places=2)
    total_cash_in = serializers.DecimalField(max_digits=20, decimal_places=2)
    total_cash_out = serializers.DecimalField(max_digits=20, decimal_places=2)
    current_balance = serializers.DecimalField(max_digits=20, decimal_places=2)
    net_movement = serializers.DecimalField(max_digits=20, decimal_places=2)
    treasury_growth = serializers.FloatField()
    treasury_health = serializers.CharField()
    low_balance_threshold = serializers.DecimalField(max_digits=15, decimal_places=2)
    low_balance_alert = serializers.BooleanField()
    total_transactions_count = serializers.IntegerField()
    last_transaction_date = serializers.DateField(allow_null=True)
    executive_summary = serializers.DictField()


class SuiteTreasurySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanySettings
        fields = ['low_balance_threshold', 'low_balance_alert']

    def validate_low_balance_threshold(self, value):
        if value <= Decimal('0.00'):
            raise serializers.ValidationError("Low balance threshold cannot be negative or zero.")
        return value
