# apps/users/serializers.py
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import User
from apps.crypto.hybrid_encryption import HybridEncryption  # ← NOUVEAU (remplace hybrid_crypto)


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer pour l'utilisateur
     MODIFIÉ: Ajout des champs Vault
    """
    full_name = serializers.SerializerMethodField()
    quota_remaining = serializers.SerializerMethodField()
    quota_percentage = serializers.SerializerMethodField()
    has_vault_key = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'quota_max', 'quota_used', 'quota_remaining', 'quota_percentage',
            'date_joined', 'vault_kek_ref', 'has_vault_key'
        )
        read_only_fields = ('id', 'quota_used', 'date_joined', 'vault_kek_ref')
    
    def get_full_name(self, obj):
        return obj.get_full_name()
    
    def get_quota_remaining(self, obj):
        return obj.get_available_quota()
    
    def get_quota_percentage(self, obj):
        return obj.get_quota_percentage()
    
    def get_has_vault_key(self, obj):
        return obj.has_vault_key()


class RegisterSerializer(serializers.ModelSerializer):
    """
    Serializer pour l'inscription
     MODIFIÉ: Plus de génération de clés RSA !
     La KEK sera créée dans Vault par la vue, pas ici
    """
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ('username', 'password', 'password2', 'email', 'first_name', 'last_name')
        extra_kwargs = {
            'first_name': {'required': False},
            'last_name': {'required': False},
            'email': {'required': False},
        }
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Les mots de passe ne correspondent pas."})
        return attrs
    
    def create(self, validated_data):
        """
        Crée l'utilisateur SANS générer de clés RSA
        Les clés Vault seront créées dans la vue après la création
        """
        # Supprimer password2 avant création
        validated_data.pop('password2')
        password = validated_data.pop('password')
        
        # Créer l'utilisateur
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        
        #  PLUS DE GÉNÉRATION DE CLÉS RSA !
        # Les clés RSA sont supprimées du modèle
        # La KEK sera créée dans Vault par la vue register
        
        return user


class LoginSerializer(serializers.Serializer):
    """
    Serializer pour la connexion
    """
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)


class ChangePasswordSerializer(serializers.Serializer):
    """
    Serializer pour changer le mot de passe
    """
    old_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, validators=[validate_password])
    new_password2 = serializers.CharField(required=True, write_only=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password2']:
            raise serializers.ValidationError({"new_password": "Les mots de passe ne correspondent pas."})
        return attrs


class QuotaUpdateSerializer(serializers.Serializer):
    """
    Serializer pour mettre à jour le quota (admin)
    """
    quota_max_mb = serializers.IntegerField(min_value=1, max_value=10240)  # 1 MB à 10 GB