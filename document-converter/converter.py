from PIL import Image

# Standard A4 dimensions at 150 DPI (in pixels)
# 210mm x 297mm = 8.2677in x 11.6929in
A4_WIDTH = 1240
A4_HEIGHT = 1754
A4_DPI = 150.0
MARGIN = 60  # White margin around the printable area in pixels

def process_single_image_to_a4(image_path):
    """
    Opens a single image, handles alpha layers by flattening on a white background,
    and places/scales the image cleanly onto a standard A4 white page canvas.
    
    :param image_path: Path to the source image file
    :return: Processed PIL Image of exact A4 dimensions in 'RGB' mode
    """
    img = Image.open(image_path)
    
    # 1. Handle transparency (RGBA, LA, or Palette transparent modes)
    if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
        background = Image.new('RGB', img.size, (255, 255, 255))
        rgba_image = img.convert('RGBA')
        alpha_mask = rgba_image.split()[3]
        background.paste(rgba_image, mask=alpha_mask)
        rgb_img = background
    else:
        rgb_img = img.convert('RGB')

    # 2. Calculate maximum printable box inside A4 canvas after applying margins
    max_width = A4_WIDTH - (2 * MARGIN)
    max_height = A4_HEIGHT - (2 * MARGIN)

    # 3. Resize image to fit inside the printable box while strictly preserving aspect ratio
    scale = min(max_width / rgb_img.width, max_height / rgb_img.height)
    if scale > 1.0:
        # If image is smaller than the box, scale up cleanly using Lanczos resampling
        new_size = (int(rgb_img.width * scale), int(rgb_img.height * scale))
        resized_img = rgb_img.resize(new_size, Image.Resampling.LANCZOS)
    else:
        # If image is larger than the box, scale down to fit using Lanczos thumbnailing
        resized_img = rgb_img.copy()
        resized_img.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)

    # 4. Create a fresh white A4 page canvas and center the image onto it
    a4_canvas = Image.new('RGB', (A4_WIDTH, A4_HEIGHT), (255, 255, 255))
    offset_x = (A4_WIDTH - resized_img.width) // 2
    offset_y = (A4_HEIGHT - resized_img.height) // 2
    a4_canvas.paste(resized_img, (offset_x, offset_y))
    
    return a4_canvas

def convert_images_to_pdf(image_paths, output_pdf_path):
    """
    Converts a list of images into a single combined A4 multi-page PDF document.
    
    :param image_paths: List of file paths to source images
    :param output_pdf_path: Output file destination path for the PDF
    """
    processed_images = []
    try:
        # 1. Process all images onto standardized A4 canvases
        for path in image_paths:
            img = process_single_image_to_a4(path)
            processed_images.append(img)
            
        if not processed_images:
            raise ValueError("No images were provided for PDF conversion.")
            
        # 2. Extract first image and subsequent ones
        first_image = processed_images[0]
        subsequent_images = processed_images[1:]
        
        # 3. Save as a unified multi-page PDF with exact A4 resolution (150 DPI)
        first_image.save(
            output_pdf_path,
            'PDF',
            save_all=True,
            append_images=subsequent_images,
            resolution=A4_DPI
        )
        
    except Exception as e:
        raise RuntimeError(f"Failed to generate combined A4 PDF: {str(e)}")
        
    finally:
        # 4. Safely close all image resources to release locks and memory
        for img in processed_images:
            try:
                img.close()
            except Exception:
                pass
