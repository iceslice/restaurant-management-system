from decimal import Decimal

from django.core.management.base import BaseCommand

from restaurant.models import Category, FoodItem, RestaurantTable

MENU = {
    "Fast Food": [("Chicken Nuggets", "Crispy nuggets with dipping sauce", "6.50")],
    "Pizza": [
        ("Margherita Pizza", "Tomato, mozzarella and fresh basil", "9.00"),
        ("Pepperoni Pizza", "Pepperoni and mozzarella", "10.50"),
    ],
    "Burger": [
        ("Classic Beef Burger", "Grilled beef patty, lettuce, tomato, cheese", "8.00"),
        ("Crispy Chicken Burger", "Fried chicken fillet with mayo", "7.50"),
    ],
    "Drinks": [
        ("Fresh Lemonade", "Squeezed to order", "2.50"),
        ("Iced Coffee", "Cold brew over ice", "3.00"),
    ],
    "Desserts": [("Chocolate Brownie", "Warm brownie with vanilla ice cream", "4.50")],
    "Rice and Meals": [
        ("Chicken Biryani", "Fragrant rice with spiced chicken", "9.50"),
        ("Beef Fried Rice", "Wok-fried rice with beef and vegetables", "8.50"),
    ],
}


class Command(BaseCommand):
    help = "Create sample categories, food items and tables (safe to run more than once)."

    def handle(self, *args, **options):
        for category_name, foods in MENU.items():
            category, _ = Category.objects.get_or_create(name=category_name)
            for name, description, price in foods:
                FoodItem.objects.get_or_create(
                    name=name,
                    category=category,
                    defaults={"description": description, "price": Decimal(price)},
                )
        for number, capacity in [(1, 2), (2, 2), (3, 4), (4, 4), (5, 6), (6, 8)]:
            RestaurantTable.objects.get_or_create(number=number, defaults={"capacity": capacity})
        self.stdout.write(self.style.SUCCESS("Sample menu and tables are ready."))
