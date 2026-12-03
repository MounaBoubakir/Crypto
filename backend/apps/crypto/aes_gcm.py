# aes_gcm.py
"""
Chiffrement AES-256-GCM avec authentification intégrée
À placer à la racine du projet Django
"""

import os
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes


class AESGCM:
    """
    Chiffrement AES-256-GCM
    GCM = Galois/Counter Mode = Chiffrement + Authentification intégrée
    """
    
    @staticmethod
    def encrypt(data, key):
        """
        Chiffre des données avec AES-256-GCM
        
        Args:
            data (bytes): Les données à chiffrer
            key (bytes): La clé de chiffrement (32 bytes pour AES-256)
        
        Returns:
            tuple: (ciphertext, iv, tag)
                - ciphertext (bytes): Les données chiffrées
                - iv (bytes): Vecteur d'initialisation (12 bytes)
                - tag (bytes): Tag d'authentification (16 bytes)
        """
        # IV de 12 bytes (96 bits) - standard recommandé pour GCM
        iv = get_random_bytes(12)
        
        # Créer le cipher GCM
        cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
        
        # Chiffrer et obtenir le tag d'authentification
        ciphertext, tag = cipher.encrypt_and_digest(data)
        
        return ciphertext, iv, tag
    
    @staticmethod
    def decrypt(ciphertext, key, iv, tag):
        """
        Déchiffre des données avec AES-256-GCM
        Vérifie automatiquement l'intégrité via le tag
        
        Args:
            ciphertext (bytes): Les données chiffrées
            key (bytes): La clé de chiffrement (32 bytes)
            iv (bytes): Le vecteur d'initialisation (12 bytes)
            tag (bytes): Le tag d'authentification (16 bytes)
        
        Returns:
            bytes: Les données déchiffrées
        
        Raises:
            ValueError: Si le tag ne correspond pas (fichier corrompu/modifié)
        """
        # Créer le cipher GCM avec le tag
        cipher = AES.new(key, AES.MODE_GCM, nonce=iv)
        
        try:
            # Déchiffrer et vérifier le tag
            plaintext = cipher.decrypt_and_verify(ciphertext, tag)
            return plaintext
        except ValueError as e:
            # Le tag ne correspond pas = fichier modifié ou corrompu
            raise Exception(f" Fichier corrompu ou modifié: {e}")
    
    @staticmethod
    def encrypt_file(filepath, key, output_path=None):
        """
        Chiffre un fichier entier (utile pour les gros fichiers)
        
        Args:
            filepath (str): Chemin du fichier à chiffrer
            key (bytes): Clé de chiffrement (32 bytes)
            output_path (str): Chemin de sortie (optionnel)
        
        Returns:
            tuple: (ciphertext, iv, tag) ou (output_path, iv, tag) si output_path fourni
        """
        with open(filepath, 'rb') as f:
            data = f.read()
        
        ciphertext, iv, tag = AESGCM.encrypt(data, key)
        
        if output_path:
            with open(output_path, 'wb') as f:
                f.write(ciphertext)
            return output_path, iv, tag
        
        return ciphertext, iv, tag
    
    @staticmethod
    def decrypt_file(filepath, key, iv, tag, output_path=None):
        """
        Déchiffre un fichier entier
        
        Args:
            filepath (str): Chemin du fichier chiffré
            key (bytes): Clé de chiffrement (32 bytes)
            iv (bytes): Vecteur d'initialisation
            tag (bytes): Tag d'authentification
            output_path (str): Chemin de sortie (optionnel)
        
        Returns:
            bytes: Données déchiffrées
        """
        with open(filepath, 'rb') as f:
            ciphertext = f.read()
        
        plaintext = AESGCM.decrypt(ciphertext, key, iv, tag)
        
        if output_path:
            with open(output_path, 'wb') as f:
                f.write(plaintext)
            return output_path
        
        return plaintext


# Test rapide pour vérifier que tout fonctionne
if __name__ == "__main__":
    print("🔧 Test du chiffrement AES-GCM...")
    
    # 1. Générer une clé
    key = os.urandom(32)  # 256 bits
    print(f" Clé générée: {key.hex()[:32]}...")
    
    # 2. Données de test
    original_data = b"Ceci est un message secret pour mon cloud chiffre !" * 10
    print(f" Données originales: {len(original_data)} bytes")
    
    # 3. Chiffrement
    ciphertext, iv, tag = AESGCM.encrypt(original_data, key)
    print(f" Chiffrement réussi:")
    print(f"   - Données chiffrées: {len(ciphertext)} bytes")
    print(f"   - IV: {iv.hex()[:16]}...")
    print(f"   - Tag: {tag.hex()[:16]}...")
    
    # 4. Déchiffrement
    decrypted_data = AESGCM.decrypt(ciphertext, key, iv, tag)
    print(f" Déchiffrement réussi: {len(decrypted_data)} bytes")
    
    # 5. Vérification
    if original_data == decrypted_data:
        print(" VÉRIFICATION: Les données sont identiques!")
    else:
        print(" ERREUR: Les données sont différentes!")
    
    # 6. Test de détection de corruption
    print("\n Test de détection de corruption...")
    corrupted_ciphertext = ciphertext[:50] + b"X" + ciphertext[51:]
    
    try:
        AESGCM.decrypt(corrupted_ciphertext, key, iv, tag)
        print(" ERREUR: La corruption n'a pas été détectée!")
    except Exception as e:
        print(f" SUCCÈS: Corruption détectée!")
        print(f"   Message: {e}")
    
    print("\n AES-GCM fonctionne parfaitement!")