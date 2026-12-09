from decimal import Decimal

from rest_framework import serializers

from .models import Cart, CartItem, Category, FoodItem, Order, OrderItem, Payment, RestaurantTable
from .services import calculate_totals, money, validate_status_change


class CategorySerializer(serializers.ModelSerializer):
    food_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "description", "food_count"]


class FoodItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = FoodItem
        fields = [
            "id", "name", "description", "image", "category", "category_name", "price", "is_available",
        ]

    def validate_price(self, value):
        if value <= Decimal("0"):
            raise serializers.ValidationError("Price must be greater than zero.")
        return value


class RestaurantTableSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantTable
        fields = ["id", "number", "capacity", "status"]


# ----- Cart -----------------------------------------------------------------------------------

class CartFoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodItem
        fields = ["id", "name", "image", "price", "is_available"]


class CartItemSerializer(serializers.ModelSerializer):
    food_detail = CartFoodSerializer(source="food", read_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "food", "food_detail", "quantity", "line_total"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate_food(self, food):
        if not food.is_available:
            raise serializers.ValidationError("This item is not available.")
        return food


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()
    tax = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ["id", "items", "subtotal", "tax", "total"]

    def _totals(self, cart):
        return calculate_totals(cart.subtotal)

    def get_subtotal(self, cart):
        return str(self._totals(cart)[0])

    def get_tax(self, cart):
        return str(self._totals(cart)[1])

    def get_total(self, cart):
        return str(self._totals(cart)[2])


# ----- Orders ---------------------------------------------------------------------------------

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "food", "food_name", "unit_price", "quantity", "line_total"]


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    customer_name = serializers.SerializerMethodField()
    order_status = serializers.CharField(source="order.status", read_only=True)
    method_display = serializers.CharField(source="get_method_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id", "order", "order_number", "order_status", "customer_name", "method",
            "method_display", "status", "status_display", "amount", "paid_at",
        ]

    def get_customer_name(self, payment):
        c = payment.order.customer
        return c.get_full_name() or c.username


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)
    customer_name = serializers.SerializerMethodField()
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    customer_phone = serializers.CharField(source="customer.phone", read_only=True)
    table_number = serializers.IntegerField(source="table.number", read_only=True, default=None)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "customer", "customer_name", "customer_email", "customer_phone",
            "table", "table_number", "status", "status_display", "notes", "items",
            "subtotal", "tax", "total", "payment", "created_at",
        ]
        read_only_fields = fields

    def get_customer_name(self, order):
        return order.customer.get_full_name() or order.customer.username


class OrderCreateSerializer(serializers.Serializer):
    table = serializers.PrimaryKeyRelatedField(
        queryset=RestaurantTable.objects.all(), required=False, allow_null=True
    )
    notes = serializers.CharField(required=False, allow_blank=True, max_length=255)
    payment_method = serializers.ChoiceField(choices=Payment.Method.choices, default="cash")

    def validate_table(self, table):
        if table and table.status != RestaurantTable.Status.AVAILABLE:
            raise serializers.ValidationError("This table is not available.")
        return table


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)

    def validate_status(self, value):
        validate_status_change(self.context["order"].status, value)
        return value


# ----- Customers (admin only) -----------------------------------------------------------------

from django.contrib.auth import get_user_model  # noqa: E402

User = get_user_model()


class CustomerSerializer(serializers.ModelSerializer):
    order_count = serializers.IntegerField(read_only=True)
    total_spent = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "phone", "address",
            "is_active", "date_joined", "order_count", "total_spent",
        ]
        read_only_fields = [f for f in fields if f != "is_active"]
