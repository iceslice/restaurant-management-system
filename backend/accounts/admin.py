from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class RestaurantUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("Restaurant", {"fields": ("role", "phone", "address")}),)
    add_fieldsets = UserAdmin.add_fieldsets + (
        ("Restaurant", {"fields": ("email", "role", "phone", "address")}),
    )
    list_display = ("username", "email", "role", "is_active")
    list_filter = ("role", "is_active")
