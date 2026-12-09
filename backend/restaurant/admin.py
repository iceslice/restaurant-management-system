from django.contrib import admin

from .models import Cart, CartItem, Category, FoodItem, Order, OrderItem, Payment, RestaurantTable

admin.site.register([Category, FoodItem, RestaurantTable, Cart, CartItem, Payment])


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("food_name", "unit_price", "quantity", "line_total")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer", "status", "total", "created_at")
    list_filter = ("status",)
    inlines = [OrderItemInline]
