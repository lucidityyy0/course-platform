from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsInstructor(BasePermission):
    message = "Only instructors can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_instructor
        )


class IsStudent(BasePermission):
    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_student
        )


class IsOwnerInstructorOrReadOnly(BasePermission):
    """Object-level: only the owning instructor may modify; reads allowed."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        owner = getattr(obj, "instructor", None)
        return owner == request.user
