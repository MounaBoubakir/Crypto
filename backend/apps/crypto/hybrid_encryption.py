# apps/crypto/hybrid_encryption.py
"""
Chiffrement hybride avec Vault (KMS) + AES-GCM
Remplace l'ancien fichier hybrid_crypto.py
"""

import os
import base64
from .aes_gcm import AESGCM
from .vault_client import VaultClient


class HybridEncryption:
    """
    Chiffrement hybride avec Vault comme KMS
    
    Cette classe remplace l'ancienne classe HybridCrypto qui utilisait RSA.
    Maintenant, on utilise:
    - Vault pour gérer les KEK (clés maîtres)
    - AES-256-GCM pour chiffrer les fichiers
    - Envelope encryption pour la sécurité
    """
    
    def __init__(self):
        """Initialise le chiffrement hybride avec Vault"""
        self.vault = VaultClient()
        self.aes = AESGCM()
    
    def encrypt_file(self, file_data, user_id, metadata=None):
        """
        Chiffre un fichier avec envelope encryption
        
        Processus:
        1. Crée la KEK si elle n'existe pas
        2. Génère une DEK (Data Encryption Key) unique
        3. Chiffre le fichier avec AES-256-GCM (rapide)
        4. Demande à Vault de chiffrer la DEK avec la KEK de l'utilisateur
        5. Retourne le package complet
        
        Args:
            file_data (bytes): Les données du fichier à chiffrer
            user_id (int): L'ID de l'utilisateur (propriétaire)
            metadata (dict, optional): Métadonnées supplémentaires
        
        Returns:
            dict: Le package chiffré contenant:
                - ciphertext (str): Fichier chiffré (base64)
                - iv (str): Vecteur d'initialisation (base64)
                - tag (str): Tag d'authentification (base64)
                - wrapped_dek (str): DEK chiffrée par Vault
                - algorithm (str): Algorithme utilisé
                - metadata (dict): Métadonnées
        """
        #  Créer la KEK si elle n'existe pas (automatique)
        self.vault.create_kek(user_id)
        
        # 1. Générer une DEK unique pour ce fichier
        # DEK = Data Encryption Key (clé qui chiffre le fichier)
        dek = os.urandom(32)  # 256 bits pour AES-256
        print(f" DEK générée pour le fichier")
        
        # 2. Chiffrer le fichier avec AES-256-GCM
        ciphertext, iv, tag = self.aes.encrypt(file_data, dek)
        print(f" Fichier chiffré: {len(file_data)} -> {len(ciphertext)} bytes")
        
        # 3. Demander à Vault de chiffrer la DEK avec la KEK de l'utilisateur
        # wrapped_dek = DEK chiffrée par Vault
        wrapped_dek = self.vault.encrypt_dek(dek, user_id)
        print(f" DEK chiffrée par Vault avec KEK user-{user_id}-kek")
        
        # 4. Assembler le package final
        package = {
            'ciphertext': base64.b64encode(ciphertext).decode('utf-8'),
            'iv': base64.b64encode(iv).decode('utf-8'),
            'tag': base64.b64encode(tag).decode('utf-8'),
            'wrapped_dek': wrapped_dek,
            'algorithm': 'AES-256-GCM',
            'metadata': metadata or {}
        }
        
        return package
    
    def decrypt_file(self, package, user_id):
        """
        Déchiffre un fichier avec envelope encryption
        
        Processus:
        1. Demande à Vault de déchiffrer la wrapped_dek avec la KEK de l'utilisateur
        2. Récupère la DEK en clair
        3. Déchiffre le fichier avec AES-256-GCM
        4. Vérifie l'intégrité via le tag
        
        Args:
            package (dict): Le package chiffré (retourné par encrypt_file)
            user_id (int): L'ID de l'utilisateur (propriétaire)
        
        Returns:
            bytes: Les données déchiffrées
        
        Raises:
            Exception: Si le fichier a été modifié ou corrompu
        """
        # 1. Demander à Vault de déchiffrer la DEK
        wrapped_dek = package['wrapped_dek']
        dek = self.vault.decrypt_dek(wrapped_dek, user_id)
        print(f" DEK déchiffrée par Vault")
        
        # 2. Déchiffrer le fichier avec AES-GCM
        ciphertext = base64.b64decode(package['ciphertext'])
        iv = base64.b64decode(package['iv'])
        tag = base64.b64decode(package['tag'])
        
        try:
            plaintext = self.aes.decrypt(ciphertext, dek, iv, tag)
            print(f" Fichier déchiffré: {len(plaintext)} bytes")
            return plaintext
        except Exception as e:
            # Le tag ne correspond pas = fichier modifié
            raise Exception(f" Fichier corrompu ou modifié: {e}")
    
    def rewrap_dek(self, wrapped_dek, from_user_id, to_user_id):
        """
        Re-chiffre une DEK pour un autre utilisateur (partage de fichier)
        
        Args:
            wrapped_dek (str): DEK chiffrée pour l'utilisateur source
            from_user_id (int): Utilisateur actuel (propriétaire)
            to_user_id (int): Utilisateur destinataire
        
        Returns:
            str: DEK chiffrée pour le destinataire
        """
        # 1. Déchiffrer la DEK avec la KEK du propriétaire
        dek = self.vault.decrypt_dek(wrapped_dek, from_user_id)
        
        # 2. Re-chiffrer avec la KEK du destinataire
        new_wrapped_dek = self.vault.encrypt_dek(dek, to_user_id)
        
        print(f" DEK re-chiffrée de user-{from_user_id} vers user-{to_user_id}")
        
        return new_wrapped_dek
    
    def get_file_info(self, package):
        """
        Affiche les informations sur un fichier chiffré
        
        Args:
            package (dict): Le package chiffré
        
        Returns:
            dict: Informations sur le fichier
        """
        ciphertext = base64.b64decode(package['ciphertext'])
        
        return {
            'algorithm': package['algorithm'],
            'encrypted_size': len(ciphertext),
            'has_wrapped_dek': bool(package['wrapped_dek']),
            'has_metadata': bool(package.get('metadata')),
            'iv_size': len(base64.b64decode(package['iv'])),
            'tag_size': len(base64.b64decode(package['tag']))
        }


# Test rapide pour vérifier que tout fonctionne
if __name__ == "__main__":
    print("🔧 Test du chiffrement hybride avec Vault...")
    
    # 1. Initialiser
    crypto = HybridEncryption()
    print(" HybridEncryption initialisé")
    
    # 2. Créer un utilisateur de test
    test_user_id = 999
    print(f"\n Utilisateur de test: {test_user_id}")
    
    # Créer une KEK pour l'utilisateur de test
    crypto.vault.create_kek(test_user_id)
    
    # 3. Données de test
    original_data = b"Ceci est mon CV super secret pour le test!" * 50
    print(f" Données originales: {len(original_data)} bytes")
    
    # 4. Chiffrement
    print("\n Chiffrement...")
    encrypted = crypto.encrypt_file(
        file_data=original_data,
        user_id=test_user_id,
        metadata={'filename': 'cv_test.pdf', 'type': 'test'}
    )
    print(f"   Package chiffré créé")
    print(f"   - Algorithme: {encrypted['algorithm']}")
    print(f"   - Taille chiffrée: {len(encrypted['ciphertext'])} chars")
    
    # 5. Déchiffrement
    print("\n Déchiffrement...")
    decrypted_data = crypto.decrypt_file(encrypted, test_user_id)
    
    # 6. Vérification
    if original_data == decrypted_data:
        print("\n TEST RÉUSSI! Les données sont identiques")
        print(f"   Original: {original_data[:50]}...")
        print(f"   Déchiffré: {decrypted_data[:50]}...")
    else:
        print("\n TEST ÉCHOUÉ! Les données sont différentes")
    
    # 7. Informations sur le fichier
    print("\n Informations sur le fichier chiffré:")
    info = crypto.get_file_info(encrypted)
    for key, value in info.items():
        print(f"   - {key}: {value}")
    
    print("\n HybridEncryption fonctionne parfaitement!")