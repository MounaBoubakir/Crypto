# apps/files/views.py
import os
import base64
import uuid
from django.core.files.base import ContentFile
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import File, SharedFile
from .serializers import FileSerializer, SharedFileSerializer
from apps.crypto.hybrid_encryption import HybridEncryption
from apps.users.models import User


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_file(request):
    """Upload et chiffre un fichier"""
    try:
        if 'file' not in request.FILES:
            return Response({'error': 'Aucun fichier fourni'}, status=status.HTTP_400_BAD_REQUEST)
        
        file_obj = request.FILES['file']
        file_data = file_obj.read()
        file_size = len(file_data)
        
        # Vérifier le quota
        if not request.user.check_quota(file_size):
            return Response({
                'error': f'Quota dépassé. Espace disponible: {request.user.get_available_quota() / (1024*1024):.1f} MB'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Générer un nom unique pour le fichier
        unique_filename = f"{uuid.uuid4().hex}_{file_obj.name}"
        
        # Chiffrer le fichier
        crypto = HybridEncryption()
        encrypted = crypto.encrypt_file(
            file_data=file_data,
            user_id=request.user.id,
            metadata={'filename': file_obj.name}
        )
        
        # Sauvegarder le fichier chiffré
        encrypted_content = base64.b64decode(encrypted['ciphertext'])
        encrypted_file = ContentFile(encrypted_content)
        
        # Créer l'entrée en base de données
        file_instance = File.objects.create(
            user=request.user,
            filename=unique_filename,
            original_name=file_obj.name,
            size=file_size,
            encrypted_aes_key=encrypted['wrapped_dek'],
            iv=encrypted['iv'],
            tag=encrypted['tag'],
            encrypted_package={
                'tag': encrypted['tag'],
                'iv': encrypted['iv'],
                'wrapped_dek': encrypted['wrapped_dek'],
                'algorithm': encrypted['algorithm']
            }
        )
        
        file_instance.encrypted_file.save(unique_filename, encrypted_file)
        
        # Mettre à jour le quota
        request.user.update_quota(file_size)
        
        return Response({
            'message': 'Fichier uploadé et chiffré avec succès',
            'file': FileSerializer(file_instance).data
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def download_file(request, file_id):
    """Télécharge et déchiffre un fichier"""
    try:
        file_instance = File.objects.get(id=file_id, user=request.user)
        
        # Lire le fichier chiffré
        with file_instance.encrypted_file.open('rb') as f:
            encrypted_file_data = f.read()
        
        # Reconstruire le package
        crypto = HybridEncryption()
        package = {
            'ciphertext': base64.b64encode(encrypted_file_data).decode('utf-8'),
            'iv': file_instance.iv,
            'tag': file_instance.tag or '',
            'wrapped_dek': file_instance.encrypted_aes_key,
            'algorithm': 'AES-256-GCM'
        }
        
        # Déchiffrer
        decrypted_data = crypto.decrypt_file(package, request.user.id)
        
        # Retourner le fichier
        response = HttpResponse(decrypted_data, content_type='application/octet-stream')
        response['Content-Disposition'] = f'attachment; filename="{file_instance.original_name}"'
        return response
        
    except File.DoesNotExist:
        return Response({'error': 'Fichier non trouvé'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_files(request):
    """Liste les fichiers de l'utilisateur"""
    files = File.objects.filter(user=request.user)
    serializer = FileSerializer(files, many=True)
    return Response(serializer.data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_file(request, file_id):
    """Supprime un fichier et libère le quota"""
    try:
        file_instance = File.objects.get(id=file_id, user=request.user)
        
        # Libérer le quota
        request.user.update_quota(-file_instance.size)
        
        # Supprimer le fichier
        file_instance.encrypted_file.delete()
        file_instance.delete()
        
        return Response({'message': 'Fichier supprimé avec succès'})
        
    except File.DoesNotExist:
        return Response({'error': 'Fichier non trouvé'}, status=status.HTTP_404_NOT_FOUND)


# ============================================
# PARTAGE DE FICHIERS (RSA)
# ============================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def share_file(request, file_id):
    """
    Partager un fichier avec un autre utilisateur
    Permet le repartage si l'utilisateur a la permission can_share
    """
    user = request.user
    file_obj = get_object_or_404(File, id=file_id)
    
    #  Vérifier que l'utilisateur a le droit de partager
    is_owner = (file_obj.user == user)
    
    if not is_owner:
        # Vérifier s'il a un partage actif avec permission de repartager
        has_share_permission = SharedFile.objects.filter(
            file=file_obj,
            shared_with=user,
            can_share=True
        ).exists()
        
        # Vérifier aussi l'expiration
        active_share = SharedFile.objects.filter(
            file=file_obj,
            shared_with=user,
            can_share=True
        ).first()
        
        if active_share and active_share.is_expired():
            has_share_permission = False
        
        if not has_share_permission:
            return Response({'error': 'Vous n\'avez pas la permission de partager ce fichier'}, status=403)
    
    username = request.data.get('username')
    if not username:
        return Response({'error': 'Nom d\'utilisateur requis'}, status=400)
    
    recipient = get_object_or_404(User, username=username)
    
    if recipient == user:
        return Response({'error': 'Vous ne pouvez pas partager avec vous-même'}, status=400)
    
    # Vérifier si déjà partagé avec ce destinataire
    if SharedFile.objects.filter(file=file_obj, shared_with=recipient).exists():
        return Response({'error': 'Fichier déjà partagé avec cet utilisateur'}, status=400)
    
    expires_days = request.data.get('expires_days')
    can_share = request.data.get('can_share', False)
    message = request.data.get('message', '')
    
    try:
        crypto = HybridEncryption()
        
        #  Récupérer la DEK (toujours avec la KEK du PROPRIÉTAIRE)
        dek = crypto.vault.decrypt_dek(file_obj.encrypted_aes_key, file_obj.user.id)
        
        # Chiffrer la DEK avec la clé publique RSA du destinataire
        encrypted_dek = crypto.vault.encrypt_with_rsa(dek, recipient.id)
        
        expires_at = None
        if expires_days:
            expires_at = timezone.now() + timezone.timedelta(days=int(expires_days))
        
        share = SharedFile.objects.create(
            file=file_obj,
            shared_by=user,  # celui qui partage (peut être différent du propriétaire)
            shared_with=recipient,
            encrypted_dek=encrypted_dek,
            can_download=True,
            can_share=can_share,
            message=message,
            expires_at=expires_at
        )
        
        return Response({
            'message': f'Fichier partagé avec {recipient.username}',
            'share': SharedFileSerializer(share).data
        }, status=201)
        
    except Exception as e:
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_shared_files(request):
    """
    Liste les fichiers partagés avec l'utilisateur connecté
    """
    user = request.user
    shares = SharedFile.objects.filter(shared_with=user)
    
    # Filtrer les expirés
    shares = [s for s in shares if not s.is_expired()]
    
    serializer = SharedFileSerializer(shares, many=True)
    return Response({
        'count': len(shares),
        'shares': serializer.data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def download_shared_file(request, share_id):
    """
    Télécharger un fichier partagé
    """
    user = request.user
    share = get_object_or_404(SharedFile, id=share_id, shared_with=user)
    
    # Vérifier l'expiration
    if share.is_expired():
        return Response({'error': 'Ce partage a expiré'}, status=403)
    
    # Vérifier la permission
    if not share.can_download:
        return Response({'error': 'Vous n\'avez pas la permission de télécharger ce fichier'}, status=403)
    
    file_obj = share.file
    
    try:
        crypto = HybridEncryption()
        
        # Déchiffrer la DEK avec la clé privée RSA de l'utilisateur
        dek = crypto.vault.decrypt_with_rsa(share.encrypted_dek, user.id)
        
        # Lire le fichier chiffré
        with file_obj.encrypted_file.open('rb') as f:
            ciphertext = f.read()
        
        # Déchiffrer le fichier avec la DEK
        iv = base64.b64decode(file_obj.iv)
        tag = base64.b64decode(file_obj.tag) if file_obj.tag else b''
        
        plaintext = crypto.aes.decrypt(ciphertext, dek, iv, tag)
        
        # Retourner le fichier
        response = HttpResponse(plaintext, content_type='application/octet-stream')
        response['Content-Disposition'] = f'attachment; filename="{file_obj.original_name}"'
        return response
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def unshare_file(request, share_id):
    """
    Révoquer un partage (supprimer l'accès)
    """
    user = request.user
    share = get_object_or_404(SharedFile, id=share_id, shared_by=user)
    
    share.delete()
    
    return Response({'message': 'Partage révoqué avec succès'})