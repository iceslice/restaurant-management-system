from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.db.models.deletion import ProtectedError
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminOrReadOnly, IsAdminRole, IsCustomer, IsStaffOrAdmin

from .models import Cart, CartItem, Category, FoodItem, Order, OrderItem, Payment, RestaurantTable
from .serializers import (
    CartItemSerializer,
    CartSerializer,
    CategorySerializer,
    CustomerSerializer,
    FoodItemSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    OrderStatusSerializer,
    PaymentSerializer,
    RestaurantTableSerializer,
)
from .services import money, place_order

User = get_user_model()


class SafeDeleteMixin:
    """Return a clear 400 instead of a server error when a protected row is deleted."""

    protected_message = "This item is in use and cannot be deleted."

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({"detail": self.protected_message}, status=status.HTTP_400_BAD_REQUEST)


# ----- Categories, foods, tables ---------------------------------------------------------------

class CategoryViewSet(SafeDeleteMixin, viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    protected_message = "This category still has food items. Move or delete them first."

    def get_queryset(self):
        return Category.objects.annotate(food_count=Count("foods"))


class FoodViewSet(viewsets.ModelViewSet):
    serializer_class = FoodItemSerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = FoodItem.objects.select_related("category")
        user = self.request.user
        # Customers and visitors only ever see available food (business rule 3).
        if not (user.is_authenticated and user.role == "admin"):
            qs = qs.filter(is_available=True)
        params = self.request.query_params
        if params.get("category", "").isdigit():
            qs = qs.filter(category_id=int(params["category"]))
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(Q(name__icontains=term) | Q(description__icontains=term))
        return qs


class TableViewSet(viewsets.ModelViewSet):
    serializer_class = RestaurantTableSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsAuthenticated()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = RestaurantTable.objects.all()
        if self.request.user.role == "customer":
            qs = qs.filter(status=RestaurantTable.Status.AVAILABLE)
        return qs


# ----- Cart ------------------------------------------------------------------------------------

def get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        return Response(CartSerializer(get_cart(request.user)).data)

    def delete(self, request):
        cart = get_cart(request.user)
        cart.items.all().delete()
        return Response(CartSerializer(cart).data)


class CartItemListView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request):
        cart = get_cart(request.user)
        serializer = CartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        food = serializer.validated_data["food"]
        quantity = serializer.validated_data.get("quantity", 1)
        item, created = CartItem.objects.get_or_create(
            cart=cart, food=food, defaults={"quantity": quantity}
        )
        if not created:
            item.quantity += quantity
            item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    permission_classes = [IsCustomer]

    def _item(self, request, pk):
        return get_object_or_404(CartItem, pk=pk, cart__user=request.user)

    def patch(self, request, pk):
        item = self._item(request, pk)
        serializer = CartItemSerializer(item, data={"quantity": request.data.get("quantity")}, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(CartSerializer(item.cart).data)

    def delete(self, request, pk):
        item = self._item(request, pk)
        cart = item.cart
        item.delete()
        return Response(CartSerializer(cart).data)


# ----- Orders and payments ---------------------------------------------------------------------

class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = OrderSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsCustomer()]
        if self.action == "set_status":
            return [IsStaffOrAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Order.objects.select_related("customer", "table", "payment").prefetch_related("items")
        user = self.request.user
        # Customers can only ever reach their own orders (business rule 4).
        if user.role == "customer":
            qs = qs.filter(customer=user)
        params = self.request.query_params
        if params.get("status") in Order.Status.values:
            qs = qs.filter(status=params["status"])
        if params.get("search") and user.role != "customer":
            term = params["search"]
            qs = qs.filter(
                Q(order_number__icontains=term)
                | Q(customer__username__icontains=term)
                | Q(customer__first_name__icontains=term)
                | Q(customer__last_name__icontains=term)
            )
        return qs

    def create(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = place_order(request.user, **serializer.validated_data)
        return Response(
            OrderSerializer(self.get_queryset().get(pk=order.pk)).data, status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=["patch"], url_path="status")
    def set_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusSerializer(data=request.data, context={"order": order})
        serializer.is_valid(raise_exception=True)
        order.status = serializer.validated_data["status"]
        order.save(update_fields=["status", "updated_at"])
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"], url_path="pay")
    def pay(self, request, pk=None):
        """Simulated payment: marks the order's payment as paid."""
        order = self.get_object()
        payment = order.payment
        if order.status == Order.Status.CANCELLED:
            raise ValidationError({"detail": "A cancelled order cannot be paid."})
        if payment.status == Payment.Status.PAID:
            raise ValidationError({"detail": "This order is already paid."})
        method = request.data.get("method")
        if method:
            if method not in Payment.Method.values:
                raise ValidationError({"method": "Choose cash, card or mobile_banking."})
            payment.method = method
        payment.status = Payment.Status.PAID
        payment.paid_at = timezone.now()
        payment.save()
        return Response(OrderSerializer(order).data)


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsStaffOrAdmin]

    def get_queryset(self):
        qs = Payment.objects.select_related("order__customer").order_by("-order__created_at")
        if self.request.query_params.get("status") in Payment.Status.values:
            qs = qs.filter(status=self.request.query_params["status"])
        return qs


# ----- Customers, dashboard, reports (admin) ---------------------------------------------------

class CustomerViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                      viewsets.GenericViewSet):
    serializer_class = CustomerSerializer
    permission_classes = [IsAdminRole]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = (
            User.objects.filter(role="customer")
            .annotate(
                order_count=Count("orders", distinct=True),
                total_spent=Sum("orders__total", filter=Q(orders__status="completed")),
            )
            .order_by("-date_joined")
        )
        term = self.request.query_params.get("search")
        if term:
            qs = qs.filter(
                Q(username__icontains=term) | Q(email__icontains=term)
                | Q(first_name__icontains=term) | Q(last_name__icontains=term)
            )
        return qs


def sales_by_day(days):
    """Completed orders only: cancelled orders are never counted as sales (business rule 10)."""
    start = timezone.localdate() - timedelta(days=days - 1)
    rows = (
        Order.objects.filter(status=Order.Status.COMPLETED, created_at__date__gte=start)
        .annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(total=Sum("total"), orders=Count("id"))
    )
    by_day = {r["day"]: r for r in rows}
    result = []
    for i in range(days):
        day = start + timedelta(days=i)
        row = by_day.get(day)
        result.append(
            {
                "date": day.isoformat(),
                "total": str(money(row["total"])) if row else "0.00",
                "orders": row["orders"] if row else 0,
            }
        )
    return result


class DashboardView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        today = timezone.localdate()
        completed = Order.objects.filter(status=Order.Status.COMPLETED)
        counts = dict(Order.objects.values_list("status").annotate(n=Count("id")))
        recent = Order.objects.select_related("customer", "table", "payment").prefetch_related("items")[:5]
        return Response(
            {
                "total_foods": FoodItem.objects.count(),
                "total_categories": Category.objects.count(),
                "total_customers": User.objects.filter(role="customer").count(),
                "total_orders": Order.objects.count(),
                "todays_orders": Order.objects.filter(created_at__date=today).count(),
                "total_sales": str(money(completed.aggregate(t=Sum("total"))["t"] or 0)),
                "orders_by_status": {s: counts.get(s, 0) for s in Order.Status.values},
                "sales_last_7_days": sales_by_day(7),
                "recent_orders": OrderSerializer(recent, many=True).data,
            }
        )


class SalesReportView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        try:
            days = min(max(int(request.query_params.get("days", 30)), 1), 365)
        except ValueError:
            days = 30
        start = timezone.localdate() - timedelta(days=days - 1)
        in_range = Order.objects.filter(created_at__date__gte=start)
        completed = in_range.filter(status=Order.Status.COMPLETED)
        totals = completed.aggregate(total=Sum("total"), orders=Count("id"))
        total_sales = money(totals["total"] or 0)
        top_items = (
            OrderItem.objects.filter(order__in=completed)
            .values("food_name")
            .annotate(quantity=Sum("quantity"), revenue=Sum("line_total"))
            .order_by("-quantity")[:5]
        )
        return Response(
            {
                "days": days,
                "total_sales": str(total_sales),
                "completed_orders": totals["orders"],
                "cancelled_orders": in_range.filter(status=Order.Status.CANCELLED).count(),
                "average_order": str(money(total_sales / totals["orders"])) if totals["orders"] else "0.00",
                "daily": sales_by_day(days),
                "top_items": [
                    {"name": r["food_name"], "quantity": r["quantity"], "revenue": str(money(r["revenue"]))}
                    for r in top_items
                ],
            }
        )
