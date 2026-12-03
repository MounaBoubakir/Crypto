# apps/files/urls.py
from django.urls import path
from . import views

urlpatterns = [
    # Opérations de base
    path('upload/', views.upload_file, name='upload'),
    path('list/', views.list_files, name='list'),
    path('download/<int:file_id>/', views.download_file, name='download'),
    path('delete/<int:file_id>/', views.delete_file, name='delete'),

    
    
    # ============================================
    # PARTAGE DE FICHIERS (RSA)
    # ============================================
    
    # Partager un fichier
    path('<int:file_id>/share/', views.share_file, name='share_file'),
    
    # Liste des fichiers partagés avec moi
    path('shared/', views.list_shared_files, name='list_shared'),
    
    # Télécharger un fichier partagé
    path('shared/<uuid:share_id>/download/', views.download_shared_file, name='download_shared'),
    
    # Révoquer un partage (supprimer l'accès)
    path('shared/<uuid:share_id>/', views.unshare_file, name='unshare_file'),
]