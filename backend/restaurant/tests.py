from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Category, FoodItem, Order, RestaurantTable

User = get_user_model()


class RestaurantRulesTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("boss", "boss@example.com", "Str0ng-pass!")
        self.alice = User.objects.create_user("alice", "alice@example.com", "Str0ng-pass!", first_name="Alice")
        self.bob = User.objects.create_user("bob", "bob@example.com", "Str0ng-pass!", first_name="Bob")
        cat = Category.objects.create(name="Pizza")
        self.pizza = FoodItem.objects.create(category=cat, name="Margherita", price=Decimal("10.00"))
        self.hidden = FoodItem.objects.create(category=cat, name="Secret", price=Decimal("5.00"), is_available=False)

    def login(self, user):
        self.client.force_authenticate(user)

    def test_superuser_gets_admin_role_and_register_is_always_customer(self):
        self.assertEqual(self.admin.role, "admin")
        res = self.client.post("/api/register/", {
            "username": "eve", "email": "eve@example.com", "password": "Str0ng-pass!",
            "first_name": "Eve", "role": "admin",
        })
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["user"]["role"], "customer")

    def test_customer_cannot_manage_menu(self):
        self.login(self.alice)
        res = self.client.post("/api/categories/", {"name": "Hack"})
        self.assertEqual(res.status_code, 403)
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 403)

    def test_customers_only_see_available_food(self):
        names = [f["name"] for f in self.client.get("/api/foods/").data]
        self.assertEqual(names, ["Margherita"])

    def test_cannot_add_unavailable_or_zero_quantity(self):
        self.login(self.alice)
        self.assertEqual(self.client.post("/api/cart/items/", {"food": self.hidden.id, "quantity": 1}).status_code, 400)
        self.assertEqual(self.client.post("/api/cart/items/", {"food": self.pizza.id, "quantity": 0}).status_code, 400)

    def test_order_total_is_calculated_on_the_backend_and_price_is_frozen(self):
        self.login(self.alice)
        self.client.post("/api/cart/items/", {"food": self.pizza.id, "quantity": 2, "price": "0.01"})
        res = self.client.post("/api/orders/", {"payment_method": "card"})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Decimal(res.data["subtotal"]), Decimal("20.00"))
        self.pizza.price = Decimal("99.00")
        self.pizza.save()
        item = Order.objects.get().items.get()
        self.assertEqual(item.unit_price, Decimal("10.00"))

    def test_customers_only_see_their_own_orders_and_cannot_change_status(self):
        self.login(self.alice)
        self.client.post("/api/cart/items/", {"food": self.pizza.id, "quantity": 1})
        order_id = self.client.post("/api/orders/", {}).data["id"]
        self.assertEqual(self.client.patch(f"/api/orders/{order_id}/status/", {"status": "completed"}).status_code, 403)
        self.login(self.bob)
        self.assertEqual(self.client.get(f"/api/orders/{order_id}/").status_code, 404)
        self.assertEqual(len(self.client.get("/api/orders/").data), 0)

    def test_cancelled_orders_are_not_sales(self):
        self.login(self.alice)
        self.client.post("/api/cart/items/", {"food": self.pizza.id, "quantity": 1})
        order_id = self.client.post("/api/orders/", {}).data["id"]
        self.login(self.admin)
        self.client.patch(f"/api/orders/{order_id}/status/", {"status": "cancelled"})
        self.assertEqual(Decimal(self.client.get("/api/dashboard/").data["total_sales"]), Decimal("0"))

    def test_occupied_table_cannot_be_chosen(self):
        table = RestaurantTable.objects.create(number=1, capacity=2, status="occupied")
        self.login(self.alice)
        self.client.post("/api/cart/items/", {"food": self.pizza.id, "quantity": 1})
        self.assertEqual(self.client.post("/api/orders/", {"table": table.id}).status_code, 400)
