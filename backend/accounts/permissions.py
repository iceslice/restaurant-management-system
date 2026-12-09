from rest_framework.permissions import SAFE_METHODS, BasePermission


def _role(request):
    user = request.user
    return user.role if user and user.is_authenticated else None


class IsAdminRole(BasePermission):
    message = "Only administrators can do this."

    def has_permission(self, request, view):
        return _role(request) == "admin"


class IsStaffOrAdmin(BasePermission):
    message = "Only restaurant staff can do this."

    def has_permission(self, request, view):
        return _role(request) in ("admin", "staff")


class IsCustomer(BasePermission):
    message = "Only customers can do this."

    def has_permission(self, request, view):
        return _role(request) == "customer"


class IsAdminOrReadOnly(BasePermission):
    """Anyone can read; only administrators can write."""

    message = "Only administrators can change this."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return _role(request) == "admin"
