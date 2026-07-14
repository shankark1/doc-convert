import os

# Supported file extensions for conversion
ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.bmp'}

def allowed_file(filename):
    """
    Checks if the filename has a supported extension.
    
    :param filename: String containing the file name
    :return: True if supported, False otherwise
    """
    if not filename:
        return False
    _, ext = os.path.splitext(filename.lower())
    return ext in ALLOWED_EXTENSIONS

def format_size(bytes_size):
    """
    Converts file size in bytes to a human-readable string format.
    
    :param bytes_size: File size in bytes (int)
    :return: Formatted string (e.g. "1.54 MB")
    """
    if bytes_size is None or bytes_size < 0:
        return "0 Bytes"
        
    for unit in ['Bytes', 'KB', 'MB', 'GB']:
        if bytes_size < 1024.0:
            # Avoid decimal place for exact Bytes
            if unit == 'Bytes':
                return f"{int(bytes_size)} Bytes"
            return f"{bytes_size:.2f} {unit}"
        bytes_size /= 1024.0
        
    return f"{bytes_size:.2f} TB"
