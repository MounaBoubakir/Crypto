# apps/files/models.py
from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid


class File(models.Model):
    """Modèle pour les fichiers stockés et chiffrés"""
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='files'
    )
    filename = models.CharField(max_length=255)
    original_name = models.CharField(max_length=255)
    size = models.BigIntegerField()
    encrypted_file = models.FileField(upload_to='files/%Y/%m/%d/')
    
    # Données de chiffrement (stockées en base)
    encrypted_aes_key = models.TextField()  # wrapped_dek
    iv = models.CharField(max_length=64)    # vecteur d'initialisation
    tag = models.CharField(max_length=64, blank=True, null=True)  # tag GCM
    
    # Package complet pour flexibilité (optionnel)
    encrypted_package = models.JSONField(default=dict, blank=True)
    
    # Horodatage
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-uploaded_at']
        unique_together = ['user', 'filename']
        db_table = 'files'
    
    def __str__(self):
        return f"{self.filename} - {self.user.username}"
    
    def get_file_extension(self):
        """Retourne l'extension du fichier"""
        import os
        return os.path.splitext(self.original_name)[1].lower()


# ============================================
# MODÈLE POUR LE PARTAGE DE FICHIERS (RSA)
# ============================================

class SharedFile(models.Model):
    """
    Modèle pour les fichiers partagés entre utilisateurs
    La DEK est chiffrée avec la clé publique RSA du destinataire
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Relations
    file = models.ForeignKey(
        File,
        on_delete=models.CASCADE,
        related_name='shares',
        help_text="Fichier partagé"
    )
    
    shared_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='shared_files',
        help_text="Utilisateur qui partage le fichier"
    )
    
    shared_with = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='received_files',
        help_text="Utilisateur avec qui le fichier est partagé"
    )
    
    # DEK chiffrée avec RSA
    encrypted_dek = models.TextField(
        help_text="DEK chiffrée avec la clé publique RSA du destinataire"
    )
    
    # Permissions
    can_download = models.BooleanField(
        default=True,
        help_text="Le destinataire peut-il télécharger ?"
    )
    
    can_share = models.BooleanField(
        default=False,
        help_text="Le destinataire peut-il re-partager ?"
    )
    
    # Métadonnées
    message = models.TextField(
        blank=True,
        help_text="Message accompagnant le partage"
    )
    
    # Expiration
    expires_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Date d'expiration du partage (null = jamais)"
    )
    
    # Horodatage
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'shared_files'
        ordering = ['-created_at']
        unique_together = ['file', 'shared_with']
        indexes = [
            models.Index(fields=['shared_with', 'created_at']),
            models.Index(fields=['expires_at']),
        ]
    
    def __str__(self):
        return f"{self.file.filename} → {self.shared_with.username}"
    
    def is_expired(self):
        """Vérifie si le partage a expiré"""
        if self.expires_at:
            return timezone.now() > self.expires_at
        return False
    
    def is_active(self):
        """Vérifie si le partage est actif (non expiré)"""
        return not self.is_expired()