from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("email", "full_name", "role", "is_staff")
    ordering = ("email",)
    search_fields = ("email", "full_name")
    fieldsets = UserAdmin.fieldsets + (
        ("Profile", {"fields": ("full_name", "role")}),
    )
