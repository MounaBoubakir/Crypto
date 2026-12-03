# apps/users/views.py
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.db import transaction

from .models import User
from .serializers import RegisterSerializer, UserSerializer
from apps.crypto.hybrid_encryption import HybridEncryption

from django.contrib.auth import update_session_auth_hash
from .serializers import ChangePasswordSerializer

# Importer le modèle File pour compter les fichiers
from apps.files.models import File


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        try:
            with transaction.atomic():
                user = serializer.save()
                
                try:
                    crypto = HybridEncryption()
                    
                    #  Créer la KEK (AES) pour le chiffrement quotidien
                    kek_ref = crypto.vault.create_kek(user.id)
                    user.vault_kek_ref = kek_ref
                    
                    #  NOUVEAU : Créer les clés RSA pour le partage
                    rsa_ref = crypto.vault.create_rsa_keys(user.id)
                    user.vault_rsa_ref = rsa_ref
                    
                    user.save(update_fields=['vault_kek_ref', 'vault_rsa_ref'])
                    
                except Exception as e:
                    user.delete()
                    return Response(
                        {'error': f'Erreur Vault: {str(e)}'},
                        status=status.HTTP_500_INTERNAL_SERVER_ERROR
                    )
                
                refresh = RefreshToken.for_user(user)
                
                return Response({
                    'user': UserSerializer(user).data,
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }, status=status.HTTP_201_CREATED)
                
        except Exception as e:
            return Response(
                {'error': f'Erreur inscription: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    username = request.data.get('username')
    password = request.data.get('password')
    
    user = authenticate(username=username, password=password)
    
    if user:
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': UserSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        })
    
    return Response({'error': 'Identifiants invalides'}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        
        return Response({'message': 'Déconnexion réussie'})
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_me(request):
    user = request.user
    data = UserSerializer(user).data
    
    # Informations quota
    data['quota_remaining'] = user.get_available_quota()
    data['quota_percentage'] = user.get_quota_percentage()
    data['quota_remaining_display'] = user.get_quota_remaining_display()
    data['quota_used_display'] = user.get_quota_used_display()
    data['quota_max_display'] = user.get_quota_max_display()
    
    # Informations Vault
    data['has_vault_key'] = bool(user.vault_kek_ref)
    data['has_rsa_key'] = bool(user.vault_rsa_ref)
    
    # Ajouter les infos d'alerte quota
    quota_alert = user.get_quota_alert()
    data['quota_alert'] = quota_alert
    
    # Compter les fichiers
    data['files_count'] = File.objects.filter(user=user).count()
    
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_quota(request):
    """
    Vue améliorée pour le quota avec alertes et nombre de fichiers
    """
    user = request.user
    
    # Récupérer l'alerte quota
    quota_alert = user.get_quota_alert()
    
    # Compter le nombre de fichiers de l'utilisateur
    files_count = File.objects.filter(user=user).count()
    
    # Retourner les informations complètes
    return Response({
        # Informations de base
        'max': user.quota_max,
        'max_display': user.get_quota_max_display(),
        'used': user.quota_used,
        'used_display': user.get_quota_used_display(),
        'remaining': user.get_available_quota(),
        'remaining_display': user.get_quota_remaining_display(),
        'percent': quota_alert['percent'],
        
        # Alertes et actions
        'level': quota_alert['level'],
        'message': quota_alert['message'],
        'action_required': quota_alert['action_required'],
        'action_text': quota_alert['action_text'],
        
        # Statistiques supplémentaires
        'files_count': files_count,
        
        # Pour compatibilité avec l'ancienne API
        'max_mb': user.quota_max / (1024 * 1024),
        'used_mb': user.quota_used / (1024 * 1024),
        'available_mb': user.get_available_quota() / (1024 * 1024),
        'percentage': quota_alert['percent'],
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def check_quota_before_upload(request):
    """
    Vérifie si l'upload d'un fichier est possible avant de commencer
    """
    user = request.user
    file_size = request.data.get('file_size')
    
    if not file_size:
        return Response({'error': 'Taille du fichier requise'}, status=400)
    
    try:
        file_size = int(file_size)
    except ValueError:
        return Response({'error': 'Taille invalide'}, status=400)
    
    # Vérifier le quota
    quota_alert = user.get_quota_alert()
    
    # Vérifier si le quota est bloqué
    if quota_alert['level'] == 'BLOCKED':
        return Response({
            'can_upload': False,
            'error': 'QUOTA_EPUISE',
            'message': 'Votre espace de stockage est plein. Veuillez supprimer des fichiers avant d\'en ajouter.',
            'quota_info': quota_alert
        }, status=403)
    
    # Vérifier si le fichier va dépasser le quota
    if user.quota_used + file_size > user.quota_max:
        return Response({
            'can_upload': False,
            'error': 'QUOTA_INSUFFISANT',
            'message': f'Ce fichier ({user._format_bytes(file_size)}) dépasse votre espace restant ({quota_alert["remaining_display"]})',
            'quota_info': quota_alert
        }, status=403)
    
    # Tout est bon
    return Response({
        'can_upload': True,
        'message': 'Upload possible',
        'remaining_after_upload': user.quota_max - (user.quota_used + file_size),
        'remaining_after_upload_display': user._format_bytes(user.quota_max - (user.quota_used + file_size)),
        'quota_info': quota_alert
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    """
    Permet à l'utilisateur connecté de changer son mot de passe
    """
    serializer = ChangePasswordSerializer(data=request.data)
    
    if serializer.is_valid():
        user = request.user
        old_password = serializer.validated_data['old_password']
        new_password = serializer.validated_data['new_password']
        
        # Vérifier l'ancien mot de passe
        if not user.check_password(old_password):
            return Response(
                {'error': 'Ancien mot de passe incorrect'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Changer le mot de passe
        user.set_password(new_password)
        user.save()
        
        # Important : Garder la session active (si session-based auth)
        update_session_auth_hash(request, user)
        
        return Response({
            'message': 'Mot de passe changé avec succès'
        }, status=status.HTTP_200_OK)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_request(request):
    """
    Demande de réinitialisation de mot de passe
    """
    email = request.data.get('email')
    if not email:
        return Response({'error': 'Email requis'}, status=400)
    
    try:
        user = User.objects.get(email=email)
        # Générer un token unique
        from django.utils.crypto import get_random_string
        from django.utils import timezone
        from .models import PasswordReset
        
        reset_token = get_random_string(64)
        
        # Créer le token de réinitialisation
        PasswordReset.objects.create(
            user=user,
            token=reset_token
        )
        
        # Ici tu peux envoyer un email avec le lien
        # Pour l'instant, on retourne le token (à enlever en production)
        return Response({
            'message': 'Email envoyé si le compte existe',
            'token': reset_token  # À enlever en production
        })
    except User.DoesNotExist:
        # Ne pas révéler si l'email existe ou non (sécurité)
        return Response({'message': 'Email envoyé si le compte existe'})


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_confirm(request):
    """
    Confirme la réinitialisation avec le token
    """
    token = request.data.get('token')
    new_password = request.data.get('new_password')
    new_password2 = request.data.get('new_password2')
    
    if not token:
        return Response({'error': 'Token requis'}, status=400)
    
    if not new_password or new_password != new_password2:
        return Response({'error': 'Les mots de passe ne correspondent pas'}, status=400)
    
    try:
        from .models import PasswordReset
        
        reset_obj = PasswordReset.objects.get(token=token, used=False)
        
        # Vérifier si le token a expiré
        if reset_obj.is_expired():
            return Response({'error': 'Token expiré'}, status=400)
        
        # Réinitialiser le mot de passe
        user = reset_obj.user
        user.set_password(new_password)
        user.save()
        
        # Marquer le token comme utilisé
        reset_obj.used = True
        reset_obj.save()
        
        return Response({'message': 'Mot de passe réinitialisé avec succès'})
        
    except PasswordReset.DoesNotExist:
        return Response({'error': 'Token invalide'}, status=400)
# Ajouter à la fin de views.py

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def request_quota_extension(request):
    """
    L'utilisateur demande une extension de quota
    """
    requested_mb = request.data.get('requested_quota_mb')
    reason = request.data.get('reason', '')

    # Valider le plan choisi
    valid_plans = [500, 1024, 5120]
    if not requested_mb or int(requested_mb) not in valid_plans:
        return Response(
            {'error': 'Plan invalide. Choisissez 500, 1024 ou 5120 MB'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Vérifier si une demande est déjà en attente
    from .models import QuotaExtensionRequest
    existing = QuotaExtensionRequest.objects.filter(
        user=request.user,
        status='pending'
    ).first()

    if existing:
        return Response(
            {'error': 'Vous avez déjà une demande en attente'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Créer la demande
    extension_request = QuotaExtensionRequest.objects.create(
        user=request.user,
        requested_quota_mb=int(requested_mb),
        reason=reason
    )

    return Response({
        'message': 'Demande envoyée avec succès ! Un administrateur va examiner votre demande.',
        'request_id': extension_request.id,
        'status': 'pending'
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_quota_extension_status(request):
    """
    Vérifie le statut de la demande d'extension
    """
    from .models import QuotaExtensionRequest
    
    latest = QuotaExtensionRequest.objects.filter(
        user=request.user
    ).order_by('-created_at').first()

    if not latest:
        return Response({'status': None})

    return Response({
        'status': latest.status,
        'requested_quota_mb': latest.requested_quota_mb,
        'created_at': latest.created_at,
    })