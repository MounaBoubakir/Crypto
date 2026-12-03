# apps/files/serializers.py
from rest_framework import serializers
from .models import File, SharedFile


class FileSerializer(serializers.ModelSerializer):
    size_mb = serializers.SerializerMethodField()
    
    class Meta:
        model = File
        fields = ('id', 'filename', 'original_name', 'size', 'size_mb', 'uploaded_at')
        read_only_fields = ('id', 'size', 'uploaded_at')
    
    def get_size_mb(self, obj):
        return round(obj.size / (1024 * 1024), 2)


# ============================================
# SERIALIZER POUR LES FICHIERS PARTAGÉS
# ============================================

class SharedFileSerializer(serializers.ModelSerializer):
    """Serializer pour les fichiers partagés"""
    
    # Champs additionnels pour faciliter l'affichage
    file_id = serializers.IntegerField(source='file.id', read_only=True)
    filename = serializers.CharField(source='file.filename', read_only=True)
    original_name = serializers.CharField(source='file.original_name', read_only=True)
    file_size = serializers.IntegerField(source='file.size', read_only=True)
    file_size_mb = serializers.SerializerMethodField()
    shared_by_name = serializers.CharField(source='shared_by.username', read_only=True)
    shared_with_name = serializers.CharField(source='shared_with.username', read_only=True)
    is_expired = serializers.SerializerMethodField()
    is_active = serializers.SerializerMethodField()
    
    class Meta:
        model = SharedFile
        fields = (
            'id', 
            'file_id', 
            'filename', 
            'original_name',
            'file_size', 
            'file_size_mb',
            'shared_by', 
            'shared_by_name',
            'shared_with', 
            'shared_with_name',
            'encrypted_dek',
            'can_download', 
            'can_share', 
            'message',
            'expires_at', 
            'created_at',
            'is_expired', 
            'is_active'
        )
        read_only_fields = ('id', 'created_at', 'encrypted_dek')
    
    def get_file_size_mb(self, obj):
        """Retourne la taille du fichier en MB"""
        return round(obj.file.size / (1024 * 1024), 2)
    
    def get_is_expired(self, obj):
        """Vérifie si le partage a expiré"""
        return obj.is_expired()
    
    def get_is_active(self, obj):
        """Vérifie si le partage est actif"""
        return obj.is_active()