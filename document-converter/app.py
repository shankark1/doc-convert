import os
import uuid
import logging
from flask import Flask, render_template, request, jsonify, send_from_directory, url_for, abort
from werkzeug.utils import secure_filename
from converter import convert_images_to_pdf
from utils.helpers import allowed_file, format_size

# Initialize Flask application
app = Flask(__name__)

# Configuration setup
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app.config['UPLOAD_FOLDER'] = os.path.join(BASE_DIR, 'uploads')
app.config['OUTPUT_FOLDER'] = os.path.join(BASE_DIR, 'outputs')
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50 MB max payload size for multiple uploads

# Setup application logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Ensure system folders exist on startup
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

def cleanup_files(file_paths):
    """Utility to clean up a list of files from the server."""
    for path in file_paths:
        if path and os.path.exists(path):
            try:
                os.remove(path)
                logger.info(f"Cleaned up temp file: {path}")
            except Exception as e:
                logger.error(f"Failed to delete temp file {path}: {str(e)}")

@app.route('/')
def index():
    """Renders the main upload application interface."""
    return render_template('index.html')

@app.route('/convert', methods=['POST'])
def convert():
    """Handles multiple image uploads, validates formats and sizes, and compiles them into a single PDF."""
    # 1. Verify existence of images in request
    if 'images' not in request.files:
        logger.warning("Conversion request received with no images field.")
        return jsonify({'success': False, 'message': 'No image files uploaded.'}), 400
        
    files = request.files.getlist('images')
    
    # 2. Verify files are selected
    if not files or len(files) == 0 or (len(files) == 1 and files[0].filename == ''):
        logger.warning("Conversion request received with no files selected.")
        return jsonify({'success': False, 'message': 'No files selected.'}), 400
        
    temp_image_paths = []
    task_id = str(uuid.uuid4())
    
    try:
        # 3. Process and validate each file individually
        for file in files:
            if not file.filename:
                continue
                
            # Validate format
            if not allowed_file(file.filename):
                logger.warning(f"Unsupported format blocked: {file.filename}")
                cleanup_files(temp_image_paths)
                return jsonify({
                    'success': False,
                    'message': f"Unsupported format: '{file.filename}'. Use JPG, JPEG, PNG, or BMP."
                }), 400
                
            # Verify file size (max 10MB per file)
            # Find size by seeking to end and returning to start
            file.seek(0, os.SEEK_END)
            size_bytes = file.tell()
            file.seek(0)
            
            if size_bytes > 10 * 1024 * 1024:
                logger.warning(f"File size limit exceeded: {file.filename} ({format_size(size_bytes)})")
                cleanup_files(temp_image_paths)
                return jsonify({
                    'success': False,
                    'message': f"File '{file.filename}' is too large (exceeds 10 MB limit)."
                }), 400
                
            # Save temporary file on server with unique names to prevent collision
            original_filename = secure_filename(file.filename)
            unique_name = f"{uuid.uuid4()}_{original_filename}"
            temp_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_name)
            
            file.save(temp_path)
            temp_image_paths.append(temp_path)

        if not temp_image_paths:
            return jsonify({'success': False, 'message': 'No valid files processed.'}), 400

        # Define PDF download file name based on the first image's filename
        first_file_basename = os.path.splitext(secure_filename(files[0].filename))[0]
        pdf_download_name = f"{first_file_basename}.pdf"
        
        # Output file destination path
        output_pdf_name = f"{task_id}.pdf"
        output_pdf_path = os.path.join(app.config['OUTPUT_FOLDER'], output_pdf_name)

        # 4. Perform compilation of multiple images into one PDF
        logger.info(f"Starting PDF conversion of {len(temp_image_paths)} images -> {output_pdf_path}")
        convert_images_to_pdf(temp_image_paths, output_pdf_path)

        # 5. Clean up temporary uploaded files immediately
        cleanup_files(temp_image_paths)
        temp_image_paths = []

        # Get output file metrics
        pdf_size_bytes = os.path.getsize(output_pdf_path)
        formatted_size = format_size(pdf_size_bytes)
        
        logger.info(f"PDF creation complete. Size: {formatted_size}")
        
        return jsonify({
            'success': True,
            'pdf_name': pdf_download_name,
            'pdf_size': formatted_size,
            'download_url': url_for('download_file', file_id=task_id, filename=pdf_download_name)
        })
        
    except Exception as e:
        logger.error(f"Internal conversion error: {str(e)}", exc_info=True)
        # Clean up any leftover temporary files on failure
        cleanup_files(temp_image_paths)
        return jsonify({
            'success': False, 
            'message': 'An error occurred during server-side conversion. Please ensure the images are not corrupted.'
        }), 500

@app.route('/download/<file_id>/<filename>')
def download_file(file_id, filename):
    """Serves the generated PDF for secure download after validating uuid constraints."""
    # Validate file_id matches UUID format to prevent directory traversal attacks
    try:
        uuid.UUID(file_id)
    except ValueError:
        logger.warning(f"Malformed download request blocked. Invalid UUID: {file_id}")
        return abort(400, description="Invalid transaction identifier.")
        
    pdf_filename = f"{file_id}.pdf"
    pdf_path = os.path.join(app.config['OUTPUT_FOLDER'], pdf_filename)
    
    # Check if target file exists
    if not os.path.exists(pdf_path):
        logger.warning(f"Download request failed. File not found: {pdf_path}")
        return abort(404, description="The requested PDF has expired or does not exist.")
        
    # Sanitize the download name for user safety
    safe_download_name = secure_filename(filename)
    if not safe_download_name.endswith('.pdf'):
        safe_download_name += '.pdf'
        
    logger.info(f"Serving PDF download: {pdf_filename} as {safe_download_name}")
    return send_from_directory(
        app.config['OUTPUT_FOLDER'],
        pdf_filename,
        as_attachment=True,
        download_name=safe_download_name
    )

@app.errorhandler(413)
def request_entity_too_large(error):
    """Gracefully handles Flask upload limit violations."""
    logger.warning("Upload block triggered: Total payload size limit exceeded 50MB.")
    return jsonify({
        'success': False,
        'message': 'Total upload package size is too large. Maximum supported limit is 50 MB.'
    }), 413

@app.errorhandler(404)
def not_found_error(error):
    """Gracefully handles 404 Not Found errors, returning JSON if requested."""
    if request.path.startswith('/convert') or request.headers.get('Accept') == 'application/json':
        return jsonify({'success': False, 'message': 'Resource not found'}), 404
    return render_template('index.html'), 200

if __name__ == '__main__':
    # Start developmental Flask server
    app.run(debug=True, host='127.0.0.1', port=5000)
