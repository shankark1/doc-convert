# DocConvert — High-Performance Image to PDF Utility

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.9%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python Version">
  <img src="https://img.shields.io/badge/Flask-2.2%2B-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/Pillow-9.4%2B-11557c?style=for-the-badge" alt="Pillow">
  <img src="https://img.shields.io/badge/Vanilla%20JS-ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="Vanilla JS">
  <img src="https://img.shields.io/badge/CSS3-Design%20System-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
</p>

**DocConvert** is a fast, secure, and production-ready web application built for converting multiple images (`.jpg`, `.jpeg`, `.png`, `.bmp`) into a single, highly polished **standard A4 PDF document**. Designed with privacy, speed, and visual precision in mind, DocConvert features drag-and-drop batch uploading, interactive preview management, and server-side alpha-channel transparency flattening.

---

## ✨ Key Features

- **🚀 Multi-File Drag & Drop Interface**: Upload multiple image files simultaneously or select them from your device. Includes real-time client-side validation to block unsupported formats, oversized files (> 10 MB per file), or duplicates instantly.
- **🖼️ Interactive Thumbnail Preview**: Powered by browser Object URLs for instantaneous, zero-memory-leak visual previews. Easily review, inspect file sizes, or remove individual images before compiling.
- **🎨 Alpha-Channel Transparency Flattening**: Automatically detects transparent `RGBA`, `LA`, or Palette layers in PNGs and composites them cleanly onto a crisp white background to prevent dark artifacts during PDF conversion.
- **📐 Standard A4 Layout Precision**: Images are scaled down or up with **Lanczos resampling** to perfectly fit inside standard A4 printable margins (210 × 297 mm at 150 DPI) while strictly preserving their aspect ratio.
- **🛡️ Privacy & Security First**: Built-in automatic server-side cleanup routines (`cleanup_files`) guarantee that temporary image payloads and generated documents are safely deleted once processed.
- **⚡ Async Progress & Blob Downloads**: Smooth AJAX progress bars track real-time upload status, while Blob-based download handling bypasses browser navigation quirks to trigger instant, reliable file downloads.

---

## 📁 Project Structure

```text
document-converter/
├── app.py                # Main Flask application & secure file route handlers
├── converter.py          # Core image processing, scaling, & A4 PDF compilation engine
├── requirements.txt      # Minimal, locked Python dependencies (Flask, Pillow)
├── .gitignore            # Comprehensive tracking exclusions (venv, logs, temp files)
├── .gitattributes        # Automatic cross-platform line-ending normalization (LF)
├── utils/
│   └── helpers.py        # Validation (`allowed_file`) and byte formatting utilities
├── static/
│   ├── css/style.css     # Premium design system with CSS tokens & micro-animations
│   └── js/script.js      # Client-side state machine, XHR uploader & memory management
├── templates/
│   └── index.html        # Semantic HTML5 application interface
├── uploads/              # Temporary upload staging folder (with .gitkeep)
└── outputs/              # Compiled PDF destination folder (with .gitkeep)
```

---

## 🛠️ Installation & Setup

### Prerequisites
- [Python 3.9+](https://www.python.org/downloads/) installed on your local system.

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/document-converter.git
cd document-converter
```

### 2. Create and Activate a Virtual Environment
It is recommended to run the application inside an isolated virtual environment to keep your system clean.

- **Windows (PowerShell):**
  ```powershell
  python -m venv venv
  .\venv\Scripts\activate
  ```
- **macOS / Linux:**
  ```bash
  python3 -m venv venv
  source venv/bin/activate
  ```

### 3. Install Dependencies
Install the required packages (`Flask` and `Pillow`):
```bash
pip install -r requirements.txt
```

### 4. Run the Application Locally
Launch the development server:
```bash
python app.py
```
Once initialized, open your web browser and navigate to:
👉 **`http://127.0.0.1:5000`**

---

## ⚙️ Configuration & Limits

You can adjust core system constraints inside `app.py` or `converter.py`:
- **Max Batch Payload Limit:** Default `50 MB` total request capacity (`app.config['MAX_CONTENT_LENGTH']`).
- **Single File Size Limit:** Default `10 MB` per image checked dynamically on upload.
- **DPI & Margins:** Standard A4 dimensions configured at `150 DPI` (`1240 × 1754 px`) with a `60 px` white margin (`converter.py`).

---

## 🔒 Security & Best Practices

- **Sanitized Filenames:** All user-submitted filenames are sanitized using `werkzeug.utils.secure_filename` to prevent path traversal attacks.
- **UUID Transaction Tracking:** Every conversion job generates a unique `UUID` to prevent file collisions and ensure secure download endpoints.
- **Git Hygiene:** Temporary `.pdf` outputs and `uploads/` files are excluded via `.gitignore`, preserving clean commits.

---

## 📄 License

This project is open-source and free to use for personal or commercial projects.
