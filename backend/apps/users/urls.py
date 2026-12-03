from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('me/', views.get_me, name='me'),
    
    # Quota
    path('quota/', views.get_quota, name='quota'),
    path('check-quota/', views.check_quota_before_upload, name='check-quota'),
     path('quota-extension/', views.request_quota_extension, name='quota-extension'),
    path('quota-extension/status/', views.get_quota_extension_status, name='quota-extension-status'),

    #added for password
    path('change-password/', views.change_password, name='change_password'),
    path('reset-password-request/', views.reset_password_request, name='reset_password_request'),
    path('reset-password/<str:token>/', views.reset_password_confirm, name='reset_password_confirm'),
]
