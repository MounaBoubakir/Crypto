# apps/users/models.py
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings


class User(AbstractUser):
    """
    Modèle utilisateur personnalisé
    
     KEK (AES) dans Vault pour le chiffrement quotidien
     Clés RSA dans Vault pour le partage de fichiers
     On garde juste des références dans PostgreSQL
    """
    
    # Quota utilisateur
    quota_max = models.BigIntegerField(
        default=settings.DEFAULT_QUOTA_BYTES,
        help_text="Quota maximum en bytes"
    )
    quota_used = models.BigIntegerField(
        default=0,
        help_text="Espace utilisé en bytes"
    )
    
    #  Référence vers la KEK (AES) dans Vault
    vault_kek_ref = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Référence vers la Key Encryption Key (AES) dans Vault (ex: user-123-kek)"
    )
    
    #  NOUVEAU - Référence vers les clés RSA dans Vault (pour le partage)
    vault_rsa_ref = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Référence vers la paire de clés RSA dans Vault (ex: user-123-rsa)"
    )
    
    #  Algorithme de chiffrement préféré
    encryption_algorithm = models.CharField(
        max_length=50,
        default=settings.DEFAULT_ENCRYPTION_ALGORITHM,
        help_text="Algorithme utilisé pour chiffrer les fichiers"
    )
    
    def check_quota(self, file_size):
        """Vérifie si l'ajout du fichier respecte le quota"""
        return self.quota_used + file_size <= self.quota_max
    
    def update_quota(self, size_delta):
        """Met à jour l'espace utilisé"""
        self.quota_used += size_delta
        self.save()
    
    def get_available_quota(self):
        """Retourne l'espace disponible en bytes"""
        return self.quota_max - self.quota_used
    
    def get_quota_percentage(self):
        """Retourne le pourcentage d'utilisation du quota"""
        if self.quota_max == 0:
            return 0
        return (self.quota_used / self.quota_max) * 100
    
    def get_quota_used_display(self):
        """Retourne l'espace utilisé formaté (ex: 1.5 GB)"""
        return self._format_bytes(self.quota_used)
    
    def get_quota_max_display(self):
        """Retourne le quota maximum formaté (ex: 10 GB)"""
        return self._format_bytes(self.quota_max)
    
    def get_quota_remaining_display(self):
        """Retourne l'espace restant formaté"""
        return self._format_bytes(self.get_available_quota())
    
    def _format_bytes(self, bytes_value):
        """Formate les bytes en unité lisible"""
        if bytes_value == 0:
            return "0 B"
        
        units = ['B', 'KB', 'MB', 'GB', 'TB']
        unit_index = 0
        size = float(bytes_value)
        
        while size >= 1024 and unit_index < len(units) - 1:
            size /= 1024
            unit_index += 1
        
        return f"{size:.1f} {units[unit_index]}"
    
    # ========== NOUVELLE MÉTHODE POUR LES ALERTES QUOTA ==========
    
    def get_quota_alert(self):
        """
        Retourne le niveau d'alerte basé sur le pourcentage d'utilisation du quota
        
        Returns:
            dict: {
                'level': 'OK' | 'WARNING' | 'HIGH' | 'CRITICAL' | 'BLOCKED',
                'message': str,
                'percent': float,
                'action_required': str,
                'action_text': str,
                'used': int,
                'max': int,
                'remaining': int,
                'used_display': str,
                'max_display': str,
                'remaining_display': str
            }
        """
        percent = self.get_quota_percentage()
        
        # Déterminer le niveau d'alerte
        if percent >= 100:
            level = "BLOCKED"
            message = "🚫 QUOTA ÉPUISÉ ! Upload impossible. Veuillez supprimer des fichiers."
            action_required = "delete_files"
            action_text = "Supprimer des fichiers"
            
        elif percent >= 99:
            level = "CRITICAL"
            message = f"🔥 ALERTE CRITIQUE ! Quota presque épuisé ({percent:.1f}%). Plus que {self.get_quota_remaining_display()} !"
            action_required = "urgent_action"
            action_text = "Libérer de l'espace maintenant"
            
        elif percent >= 95:
            level = "HIGH"
            message = f"⚠️ Alerte haute : quota à {percent:.1f}% utilisé. {self.get_quota_remaining_display()} restant."
            action_required = "cleanup"
            action_text = "Nettoyer l'espace"
            
        elif percent >= 80:
            level = "WARNING"
            message = f"⚠️ Attention : quota à {percent:.1f}% utilisé. Pensez à libérer de l'espace."
            action_required = "monitor"
            action_text = "Voir les fichiers"
            
        else:
            level = "OK"
            message = f"✓ Stockage OK ({percent:.1f}% utilisé)"
            action_required = "none"
            action_text = ""
        
        return {
            'level': level,
            'message': message,
            'percent': round(percent, 2),
            'action_required': action_required,
            'action_text': action_text,
            'used': self.quota_used,
            'max': self.quota_max,
            'remaining': max(0, self.quota_max - self.quota_used),
            'used_display': self.get_quota_used_display(),
            'max_display': self.get_quota_max_display(),
            'remaining_display': self.get_quota_remaining_display(),
        }
    
    def get_vault_key_name(self):
        """Retourne le nom de la KEK (AES) dans Vault"""
        if self.vault_kek_ref:
            return self.vault_kek_ref
        return f"user-{self.id}-kek"
    
    def get_rsa_key_name(self):
        """Retourne le nom de la clé RSA dans Vault"""
        if self.vault_rsa_ref:
            return self.vault_rsa_ref
        return f"user-{self.id}-rsa"
    
    def has_vault_key(self):
        """Vérifie si l'utilisateur a une KEK (AES) dans Vault"""
        return bool(self.vault_kek_ref)
    
    def has_rsa_key(self):
        """Vérifie si l'utilisateur a des clés RSA dans Vault"""
        return bool(self.vault_rsa_ref)
    
    def __str__(self):
        return self.username


class PasswordReset(models.Model):
    """
    Modèle pour gérer les demandes de réinitialisation de mot de passe
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    token = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    used = models.BooleanField(default=False)
    
    def is_expired(self):
        """Token expire après 24h"""
        from django.utils import timezone
        return timezone.now() > self.created_at + timezone.timedelta(hours=24)
    
    def __str__(self):
        return f"Reset for {self.user.username} - {self.created_at}"
    
    
class QuotaExtensionRequest(models.Model):
    """
    Demande d'extension de quota par un utilisateur
    """
    STATUS_CHOICES = [
        ('pending', 'En attente'),
        ('approved', 'Approuvée'),
        ('rejected', 'Rejetée'),
    ]

    PLAN_CHOICES = [
        (500, 'Standard — 500 MB'),
        (1024, 'Premium — 1 GB'),
        (5120, 'Pro — 5 GB'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    requested_quota_mb = models.IntegerField(choices=PLAN_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reason = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"{self.user.username} → {self.requested_quota_mb} MB ({self.status})"