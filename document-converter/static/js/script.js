/* -------------------------------------------------------------
   DocConvert Client Side Script (Multi-File Edition)
   Manages drag-and-drop, multi-file validation, object URL previews,
   memory leak prevention, AJAX conversion, and UI states.
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const fileInput = document.getElementById('fileInput');
    const dropZone = document.getElementById('dropZone');
    const uploadState = document.getElementById('uploadState');
    
    const previewState = document.getElementById('previewState');
    const previewListContainer = document.getElementById('previewListContainer');
    const fileCount = document.getElementById('fileCount');
    const addMoreBtn = document.getElementById('addMoreBtn');
    const addMoreInput = document.getElementById('addMoreInput');
    
    const convertBtn = document.getElementById('convertBtn');
    const loadingState = document.getElementById('loadingState');
    const loadingStatusTitle = document.getElementById('loadingStatusTitle');
    const loadingStatusText = document.getElementById('loadingStatusText');
    const progressBar = document.getElementById('progressBar');
    
    const successState = document.getElementById('successState');
    const pdfName = document.getElementById('pdfName');
    const pdfSize = document.getElementById('pdfSize');
    const downloadBtn = document.getElementById('downloadBtn');
    const resetBtn = document.getElementById('resetBtn');
    
    const errorAlert = document.getElementById('errorAlert');
    const errorMessage = document.getElementById('errorMessage');
    const closeErrorBtn = document.getElementById('closeErrorBtn');

    // Selected files state store
    let selectedFiles = [];
    // Track object URLs to revoke them and prevent memory leaks
    let objectUrls = [];

    // Supported formats and size limit (10MB per file)
    const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/bmp'];
    const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.bmp'];
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB in bytes

    // Drag and Drop Event Listeners
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('drag-over');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('drag-over');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            handleFilesSelection(files);
        }
    });

    // Traditional File Selector Event Listener
    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFilesSelection(e.target.files);
        }
    });

    // "Add More" Button Event Listeners
    addMoreBtn.addEventListener('click', () => {
        addMoreInput.click();
    });

    addMoreInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFilesSelection(e.target.files);
        }
        // Reset input value so the same files can be chosen again if removed
        addMoreInput.value = '';
    });

    // Process & Validate Multi-File Selection
    function handleFilesSelection(fileList) {
        hideError();
        
        let skippedFiles = [];
        let addedCount = 0;

        for (let i = 0; i < fileList.length; i++) {
            const file = fileList[i];
            const fileType = file.type;
            const fileExt = '.' + file.name.split('.').pop().toLowerCase();
            
            // Validate Type
            const isValidType = SUPPORTED_TYPES.includes(fileType) || SUPPORTED_EXTENSIONS.includes(fileExt);
            if (!isValidType) {
                skippedFiles.push(`${file.name} (unsupported format)`);
                continue;
            }

            // Validate Size
            if (file.size > MAX_FILE_SIZE) {
                skippedFiles.push(`${file.name} (exceeds 10MB)`);
                continue;
            }

            // Avoid adding duplicates (same name and size)
            const isDuplicate = selectedFiles.some(existing => 
                existing.name === file.name && existing.size === file.size
            );
            if (isDuplicate) {
                continue;
            }

            selectedFiles.push(file);
            addedCount++;
        }

        // Show feedback warning if any files were skipped
        if (skippedFiles.length > 0) {
            showError(`Skipped ${skippedFiles.length} file(s): ${skippedFiles.join(', ')}`);
        }

        // Re-render and transition view states
        if (selectedFiles.length > 0) {
            renderPreviewList();
            uploadState.classList.add('hidden');
            previewState.classList.remove('hidden');
        }
    }

    // Render Preview Items Grid
    function renderPreviewList() {
        // Clear previous previews
        clearPreviewListDOM();

        fileCount.textContent = selectedFiles.length;

        selectedFiles.forEach((file, index) => {
            // Generate temporary object URL for visual preview (very fast/memory-efficient)
            const objectUrl = URL.createObjectURL(file);
            objectUrls.push(objectUrl);

            // Create Preview Item Card
            const previewItem = document.createElement('div');
            previewItem.className = 'preview-item';
            
            previewItem.innerHTML = `
                <div class="preview-item-details">
                    <div class="preview-item-thumb-wrapper">
                        <img src="${objectUrl}" alt="Thumbnail preview">
                    </div>
                    <div class="preview-item-meta">
                        <span class="preview-item-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
                        <span class="preview-item-size">${formatBytes(file.size)}</span>
                    </div>
                </div>
                <button class="preview-item-remove-btn" data-index="${index}" title="Remove file">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;

            // Bind Remove Listener for this item
            previewItem.querySelector('.preview-item-remove-btn').addEventListener('click', (e) => {
                const removeIdx = parseInt(e.currentTarget.getAttribute('data-index'), 10);
                removeFile(removeIdx);
            });

            previewListContainer.appendChild(previewItem);
        });
    }

    // Remove single file from array
    function removeFile(index) {
        selectedFiles.splice(index, 1);
        if (selectedFiles.length === 0) {
            resetToUploadState();
        } else {
            renderPreviewList();
        }
    }

    // Clear previews and free memory
    function clearPreviewListDOM() {
        previewListContainer.innerHTML = '';
        // Revoke old object URLs to release memory
        objectUrls.forEach(url => URL.revokeObjectURL(url));
        objectUrls = [];
    }

    // Handle PDF Conversion Action
    convertBtn.addEventListener('click', () => {
        if (selectedFiles.length === 0) return;

        // Transition to loading state
        previewState.classList.add('hidden');
        loadingState.classList.remove('hidden');
        hideError();
        
        // Reset Progress Bar
        progressBar.style.width = '0%';
        loadingStatusTitle.textContent = 'Uploading files...';
        loadingStatusText.textContent = `Preparing ${selectedFiles.length} image(s) for transmission.`;

        // Assemble Multi-part Form Data
        const formData = new FormData();
        selectedFiles.forEach(file => {
            formData.append('images', file);
        });

        // AJAX Request using XHR to track real-time upload progress
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/convert', true);

        // Map upload process up to 75%
        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percentage = Math.round((e.loaded / e.total) * 75);
                progressBar.style.width = `${percentage}%`;
                loadingStatusText.textContent = `Uploading files... ${percentage}%`;
                if (percentage >= 75) {
                    loadingStatusTitle.textContent = 'Generating PDF...';
                    loadingStatusText.textContent = 'Merging images and compiling PDF. Please wait.';
                }
            }
        });

        // Handle completion
        xhr.onreadystatechange = () => {
            if (xhr.readyState === XMLHttpRequest.DONE) {
                if (xhr.status === 200) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        if (response.success) {
                            progressBar.style.width = '100%';
                            loadingStatusText.textContent = 'PDF generated successfully!';
                            
                            setTimeout(() => {
                                // Transition to success state
                                loadingState.classList.add('hidden');
                                successState.classList.remove('hidden');
                                
                                // Render download state elements
                                pdfName.textContent = response.pdf_name;
                                pdfSize.textContent = response.pdf_size;
                                downloadBtn.href = response.download_url;
                                downloadBtn.setAttribute('download', response.pdf_name);
                                downloadBtn.setAttribute('data-url', response.download_url);
                                downloadBtn.setAttribute('data-filename', response.pdf_name);
                            }, 500);
                        } else {
                            handleConversionError(response.message || 'An error occurred during compilation.');
                        }
                    } catch (e) {
                        handleConversionError('Failed to parse conversion response.');
                    }
                } else {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        handleConversionError(response.message || `Server responded with status code: ${xhr.status}`);
                    } catch (e) {
                        handleConversionError(`Server error during conversion (Status: ${xhr.status})`);
                    }
                }
            }
        };

        xhr.send(formData);
    });

    // Handle Conversion Error
    function handleConversionError(message) {
        loadingState.classList.add('hidden');
        previewState.classList.remove('hidden');
        showError(message);
    }

    // Reliable Blob-based download handler to bypass webview / anchor interception
    downloadBtn.addEventListener('click', async (e) => {
        const url = downloadBtn.getAttribute('data-url') || downloadBtn.getAttribute('href');
        const filename = downloadBtn.getAttribute('data-filename') || 'document.pdf';
        
        if (!url || url === '#') {
            e.preventDefault();
            return;
        }

        e.preventDefault();
        
        try {
            const originalText = downloadBtn.innerHTML;
            downloadBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin btn-icon-left"></i> Downloading...';
            downloadBtn.style.pointerEvents = 'none';

            const response = await fetch(url);
            if (!response.ok) throw new Error('Network response was not ok');
            
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            
            const tempLink = document.createElement('a');
            tempLink.style.display = 'none';
            tempLink.href = blobUrl;
            tempLink.setAttribute('download', filename);
            document.body.appendChild(tempLink);
            tempLink.click();
            
            setTimeout(() => {
                document.body.removeChild(tempLink);
                window.URL.revokeObjectURL(blobUrl);
                downloadBtn.innerHTML = originalText;
                downloadBtn.style.pointerEvents = 'auto';
            }, 500);
        } catch (err) {
            console.error('Blob download failed, falling back to direct navigation:', err);
            window.location.href = url;
            downloadBtn.style.pointerEvents = 'auto';
        }
    });

    // Reset whole workflow
    resetBtn.addEventListener('click', () => {
        resetToUploadState();
    });

    // Close error alert
    closeErrorBtn.addEventListener('click', () => {
        hideError();
    });

    // Helper functions
    function resetToUploadState() {
        clearPreviewListDOM();
        selectedFiles = [];
        fileInput.value = '';
        
        previewState.classList.add('hidden');
        successState.classList.add('hidden');
        loadingState.classList.add('hidden');
        uploadState.classList.remove('hidden');
        hideError();
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorAlert.classList.remove('hidden');
    }

    function hideError() {
        errorAlert.classList.add('hidden');
    }

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    function escapeHtml(string) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return string.replace(/[&<>"']/g, function(m) { return map[m]; });
    }
});
