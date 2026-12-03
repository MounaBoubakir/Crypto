# apps/users/admin.py
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, PasswordReset, QuotaExtensionRequest


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['username', 'email', 'quota_used', 'quota_max', 'is_staff']
    list_filter = ['is_staff', 'is_active']


@admin.register(QuotaExtensionRequest)
class QuotaExtensionRequestAdmin(admin.ModelAdmin):
    list_display = ['user', 'requested_quota_mb', 'status', 'created_at']
    list_filter = ['status']
    actions = ['approve_request', 'reject_request']

    def approve_request(self, request, queryset):
        for req in queryset:
            req.status = 'approved'
            req.save()
            req.user.quota_max = req.requested_quota_mb * 1024 * 1024
            req.user.save()
        self.message_user(request, f"{queryset.count()} demande(s) approuvée(s)")
    approve_request.short_description = " Approuver"

    def reject_request(self, request, queryset):
        queryset.update(status='rejected')
        self.message_user(request, f"{queryset.count()} demande(s) rejetée(s)")
    reject_request.short_description = " Rejeter"


@admin.register(PasswordReset)
class PasswordResetAdmin(admin.ModelAdmin):
    list_display = ['user', 'created_at', 'used']