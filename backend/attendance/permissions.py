from rest_framework.permissions import BasePermission

class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        role = request.data.get('role') or request.query_params.get('role') or getattr(request, 'user_role', '')
        return role == 'admin'

class IsStaffUser(BasePermission):
    def has_permission(self, request, view):
        role = request.data.get('role') or request.query_params.get('role') or getattr(request, 'user_role', '')
        return role in ['admin', 'staff']

class IsClassRepOrStaffOrAdmin(BasePermission):
    def has_permission(self, request, view):
        role = request.data.get('role') or request.query_params.get('role') or getattr(request, 'user_role', '')
        is_class_rep = request.data.get('is_class_rep') or request.query_params.get('is_class_rep')
        return role in ['admin', 'staff'] or (role == 'student' and str(is_class_rep).lower() in ['true', '1'])
