# Utilitaires pour les utilisateurs
def format_quota(bytes_value):
    """Formate la taille en unités lisibles"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if bytes_value < 1024:
            return f"{bytes_value:.1f} {unit}"
        bytes_value /= 1024
    return f"{bytes_value:.1f} TB"