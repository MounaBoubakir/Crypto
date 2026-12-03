# apps/crypto/vault_client.py
import hvac
import base64
from django.conf import settings

class VaultClient:
    def __init__(self):
        self.vault_addr = getattr(settings, 'VAULT_ADDR', 'http://localhost:8200')
        self.vault_token = getattr(settings, 'VAULT_TOKEN', 'root-token')
        
        self.client = hvac.Client(
            url=self.vault_addr,
            token=self.vault_token
        )
        
        if not self.client.is_authenticated():
            raise Exception(" Impossible de se connecter à Vault")
        
        print(f" Connecté à Vault: {self.vault_addr}")
        self._setup_transit_engine()
    
    def _setup_transit_engine(self):
        """Active le moteur Transit automatiquement s'il n'existe pas"""
        try:
            mounts = self.client.sys.list_mounted_secrets_engines()
            
            # Vérifier si 'transit/' est dans les clés du dictionnaire
            if 'transit/' in mounts.get('data', {}).keys():
                print("ℹ️ Moteur Transit déjà activé")
                return
            
            self.client.sys.enable_secrets_engine(
                backend_type='transit',
                path='transit'
            )
            print(" Moteur Transit activé automatiquement")
            
        except Exception as e:
            print(f" Erreur: {e}")
            print("   Si l'upload ne fonctionne pas, active-le manuellement avec:")
            print("   vault secrets enable -address=http://127.0.0.1:8200 transit")
    
    # ============================================
    # MÉTHODES AES (KEK) - Chiffrement quotidien
    # ============================================
    
    def create_kek(self, user_id):
        """
        Crée une KEK (AES) pour un utilisateur
        Utilisée pour le chiffrement quotidien des fichiers
        """
        key_name = f"user-{user_id}-kek"
        try:
            self.client.secrets.transit.read_key(key_name)
            print(f"ℹ️ KEK existe déjà pour {user_id}")
        except Exception:
            self.client.secrets.transit.create_key(
                name=key_name,
                key_type='aes256-gcm96',
                exportable=False
            )
            print(f" KEK créée pour {user_id}: {key_name}")
        return key_name
    
    def encrypt_dek(self, dek, user_id):
        """
        Chiffre une DEK avec la KEK AES de l'utilisateur
        """
        key_name = f"user-{user_id}-kek"
        result = self.client.secrets.transit.encrypt_data(
            name=key_name,
            plaintext=base64.b64encode(dek).decode('utf-8')
        )
        return result['data']['ciphertext']
    
    def decrypt_dek(self, wrapped_dek, user_id):
        """
        Déchiffre une DEK avec la KEK AES de l'utilisateur
        """
        key_name = f"user-{user_id}-kek"
        result = self.client.secrets.transit.decrypt_data(
            name=key_name,
            ciphertext=wrapped_dek
        )
        return base64.b64decode(result['data']['plaintext'])
    
    # ============================================
    # MÉTHODES RSA - Pour le partage de fichiers
    # ============================================
    
    def create_rsa_keys(self, user_id):
        """
        Crée une paire de clés RSA pour un utilisateur
        Utilisée pour le partage de fichiers avec d'autres utilisateurs
        """
        key_name = f"user-{user_id}-rsa"
        
        try:
            # Vérifier si la clé existe déjà
            self.client.secrets.transit.read_key(key_name)
            print(f"ℹ️ Clé RSA existe déjà pour {user_id}")
        except Exception:
            # Créer une nouvelle clé RSA
            self.client.secrets.transit.create_key(
                name=key_name,
                key_type='rsa-2048',
                exportable=True  # Pour pouvoir exporter la clé publique
            )
            print(f" Clé RSA créée pour {user_id}")
        
        return key_name
    
    def get_public_key(self, user_id):
        """
        Récupère la clé publique RSA d'un utilisateur
        Utilisée pour chiffrer la DEK pour le destinataire
        """
        key_name = f"user-{user_id}-rsa"
        
        try:
            result = self.client.secrets.transit.export_key(
                name=key_name,
                key_type='public-key'
            )
            # La clé publique est dans result['data']['keys']['1']
            return result['data']['keys']['1']
        except Exception as e:
            print(f" Erreur récupération clé publique pour {user_id}: {e}")
            return None
    
    def encrypt_with_rsa(self, data, target_user_id):
        """
        Chiffre des données avec la clé publique RSA du destinataire
        Utilisée pour chiffrer la DEK lors du partage
        """
        key_name = f"user-{target_user_id}-rsa"
        
        result = self.client.secrets.transit.encrypt_data(
            name=key_name,
            plaintext=base64.b64encode(data).decode('utf-8')
        )
        
        return result['data']['ciphertext']
    
    def decrypt_with_rsa(self, ciphertext, user_id):
        """
        Déchiffre des données avec la clé privée RSA de l'utilisateur
        Utilisée pour déchiffrer la DEK partagée
        """
        key_name = f"user-{user_id}-rsa"
        
        result = self.client.secrets.transit.decrypt_data(
            name=key_name,
            ciphertext=ciphertext
        )
        
        return base64.b64decode(result['data']['plaintext'])
    
    def get_rsa_key_info(self, user_id):
        """
        Récupère les informations sur la clé RSA d'un utilisateur
        """
        key_name = f"user-{user_id}-rsa"
        
        try:
            info = self.client.secrets.transit.read_key(key_name)
            return {
                'name': key_name,
                'type': info['data']['type'],
                'latest_version': info['data']['latest_version'],
                'exportable': info['data']['exportable']
            }
        except Exception:
            return None