from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.db import transaction
from rest_framework import serializers

from .models import Cart, Order, OrderItem, Payment

ORDER_FLOW = ["pending", "confirmed", "preparing", "ready", "completed"]
FINAL_STATUSES = ("completed", "cancelled")


def money(value):
    return Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_totals(subtotal):
    """Single source of truth for subtotal / tax / total, used by the cart and by orders."""
    subtotal = money(subtotal)
    tax = money(subtotal * settings.TAX_RATE)
    return subtotal, tax, subtotal + tax


def validate_status_change(current, new):
    if current in FINAL_STATUSES:
        raise serializers.ValidationError(f"A {current} order can no longer be changed.")
    if new == "cancelled":
        return
    if ORDER_FLOW.index(new) <= ORDER_FLOW.index(current):
        raise serializers.ValidationError(f"An order cannot go back from {current} to {new}.")


@transaction.atomic
def place_order(user, table=None, notes="", payment_method="cash"):
    """Turn the customer's server-side cart into an order. Prices come from the database."""
    cart = Cart.objects.select_for_update().filter(user=user).first()
    items = list(cart.items.select_related("food")) if cart else []
    if not items:
        raise serializers.ValidationError({"detail": "Your cart is empty."})

    unavailable = [i.food.name for i in items if not i.food.is_available]
    if unavailable:
        raise serializers.ValidationError(
            {"detail": "These items are no longer available: " + ", ".join(unavailable) + "."}
        )
    if any(i.quantity < 1 for i in items):
        raise serializers.ValidationError({"detail": "Quantities must be greater than zero."})

    subtotal, tax, total = calculate_totals(sum(i.line_total for i in items))
    order = Order.objects.create(
        customer=user, table=table, notes=notes, subtotal=subtotal, tax=tax, total=total
    )
    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                food=i.food,
                food_name=i.food.name,
                unit_price=i.food.price,
                quantity=i.quantity,
                line_total=money(i.line_total),
            )
            for i in items
        ]
    )
    Payment.objects.create(order=order, method=payment_method, amount=total)
    cart.items.all().delete()
    return order
