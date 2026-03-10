/* ========================================
   Advanced Image Gallery - JavaScript
   ======================================== */

// DOM Elements
const gallery = document.getElementById('gallery');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const imageCounter = document.getElementById('image-counter');
const closeBtn = document.getElementById('close-lightbox');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const filterBtns = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const imageCount = document.getElementById('image-count');
const emptyState = document.getElementById('empty-state');

// Lightbox controls
const downloadBtn = document.getElementById('download-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const favoriteBtn = document.getElementById('favorite-btn');
const lightboxContent = document.getElementById('lightbox-content');
const lightboxImageContainer = document.getElementById('lightbox-image-container');

// Zoom controls
const zoomInBtn = document.getElementById('zoom-in');
const zoomOutBtn = document.getElementById('zoom-out');
const zoomResetBtn = document.getElementById('zoom-reset');
const zoomLevel = document.getElementById('zoom-level');
const zoomControls = document.getElementById('zoom-controls');

// Slideshow controls
const slideshowBtn = document.getElementById('slideshow-btn');
const slideshowControls = document.getElementById('slideshow-controls');
const playPauseBtn = document.getElementById('play-pause-btn');
const slideshowStatus = document.getElementById('slideshow-status');
const slideshowSpeed = document.getElementById('slideshow-speed');

// View controls
const gridBtn = document.getElementById('grid-btn');
const masonryBtn = document.getElementById('masonry-btn');

// Toast
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// State
let currentIndex = 0;
let visibleImages = [];
let allImages = [];
let favorites = JSON.parse(localStorage.getItem('galleryFavorites')) || [];
let currentZoom = 1;
let isSlideshowPlaying = false;
let slideshowInterval = null;
let currentFilter = 'all';
let touchStartX = 0;
let touchEndX = 0;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeGallery();
    setupEventListeners();
    updateFavoriteButtons();
});

// Initialize gallery
function initializeGallery() {
    const items = gallery.querySelectorAll('.gallery-item');
    allImages = Array.from(items).map((item, index) => ({
        element: item,
        img: item.querySelector('img'),
        category: item.dataset.category,
        caption: item.dataset.caption,
        src: item.querySelector('img').src
    }));
    
    visibleImages = [...allImages];
    updateImageCount();
}

// Setup all event listeners
function setupEventListeners() {
    // Filter buttons
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => handleFilter(btn));
    });

    // Search
    searchInput.addEventListener('input', handleSearch);
    searchClear.addEventListener('click', clearSearch);

    // View toggle
    gridBtn.addEventListener('click', () => setView('grid'));
    masonryBtn.addEventListener('click', () => setView('masonry'));

    // Slideshow
    slideshowBtn.addEventListener('click', toggleSlideshowControls);
    playPauseBtn.addEventListener('click', toggleSlideshow);
    slideshowSpeed.addEventListener('change', updateSlideshowSpeed);

    // Lightbox navigation
    prevBtn.addEventListener('click', () => navigate(-1));
    nextBtn.addEventListener('click', () => navigate(1));

    // Close lightbox
    closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });

    // Lightbox actions
    downloadBtn.addEventListener('click', downloadImage);
    fullscreenBtn.addEventListener('click', toggleFullscreen);
    favoriteBtn.addEventListener('click', toggleFavoriteFromLightbox);

    // Zoom controls
    zoomInBtn.addEventListener('click', () => handleZoom(0.25));
    zoomOutBtn.addEventListener('click', () => handleZoom(-0.25));
    zoomResetBtn.addEventListener('click', resetZoom);

    // Click on image to view in lightbox
    gallery.addEventListener('click', handleGalleryClick);

    // Keyboard navigation
    document.addEventListener('keydown', handleKeyboard);

    // Touch/swipe support
    lightboxContent.addEventListener('touchstart', handleTouchStart, { passive: true });
    lightboxContent.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Escape to close
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox.classList.contains('show')) {
            closeLightbox();
        }
    });
}

// Handle filter
function handleFilter(btn) {
    const filter = btn.dataset.filter;
    currentFilter = filter;
    
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    visibleImages = [];
    
    allImages.forEach(image => {
        let shouldShow = false;
        
        if (filter === 'all') {
            shouldShow = true;
        } else if (filter === 'favorites') {
            shouldShow = favorites.some(f => image.src.includes(f));
        } else {
            shouldShow = image.category === filter;
        }
        
        if (shouldShow) {
            image.element.classList.remove('hidden');
            visibleImages.push(image);
        } else {
            image.element.classList.add('hidden');
        }
    });

    // Apply search filter if active
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        filterBySearch(searchTerm);
    }

    currentIndex = 0;
    updateImageCount();
    updateEmptyState();
}

// Handle search
function handleSearch() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (searchTerm) {
        searchClear.classList.add('visible');
        filterBySearch(searchTerm);
    } else {
        searchClear.classList.remove('visible');
        // Reset to current filter
        const activeBtn = document.querySelector('.filter-btn.active');
        if (activeBtn) handleFilter(activeBtn);
    }
}

function filterBySearch(searchTerm) {
    let count = 0;
    
    allImages.forEach(image => {
        const matchesSearch = image.caption.toLowerCase().includes(searchTerm);
        const matchesFilter = currentFilter === 'all' || 
                            (currentFilter === 'favorites' ? favorites.some(f => image.src.includes(f)) : 
                            image.category === currentFilter);
        
        if (matchesSearch && matchesFilter) {
            image.element.classList.remove('hidden');
            count++;
        } else {
            image.element.classList.add('hidden');
        }
    });
    
    visibleImages = visibleImages.filter(img => 
        img.caption.toLowerCase().includes(searchTerm)
    );
    
    currentIndex = 0;
    updateImageCount();
    updateEmptyState();
}

function clearSearch() {
    searchInput.value = '';
    searchClear.classList.remove('visible');
    const activeBtn = document.querySelector('.filter-btn.active');
    if (activeBtn) handleFilter(activeBtn);
}

// Set view mode
function setView(view) {
    gallery.classList.remove('grid', 'masonry');
    gallery.classList.add(view);
    
    gridBtn.classList.toggle('active', view === 'grid');
    masonryBtn.classList.toggle('active', view === 'masonry');
}

// Update image count
function updateImageCount() {
    const count = visibleImages.length;
    imageCount.textContent = `Showing ${count} of ${allImages.length} images`;
}

// Update empty state
function updateEmptyState() {
    if (visibleImages.length === 0) {
        emptyState.style.display = 'block';
        gallery.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        gallery.style.display = 'grid';
    }
}

// Handle gallery click
function handleGalleryClick(e) {
    const viewBtn = e.target.closest('.view-btn');
    const favoriteBtn = e.target.closest('.favorite-btn');
    const imageWrapper = e.target.closest('.image-wrapper');
    
    if (favoriteBtn) {
        e.stopPropagation();
        toggleFavorite(favoriteBtn);
        return;
    }
    
    if (viewBtn || (imageWrapper && e.target.tagName === 'IMG')) {
        let src, caption;
        
        if (viewBtn) {
            src = viewBtn.dataset.src;
            caption = viewBtn.dataset.caption;
        } else {
            const item = e.target.closest('.gallery-item');
            src = item.querySelector('img').src;
            caption = item.dataset.caption;
        }
        
        const image = visibleImages.find(img => img.src === src);
        if (image) {
            currentIndex = visibleImages.indexOf(image);
            openLightbox(src, caption);
        }
    }
}

// Open lightbox
function openLightbox(src, caption) {
    lightboxImg.src = src;
    lightboxCaption.textContent = caption;
    updateImageCounter();
    updateFavoriteButtonState(src);
    lightbox.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Show zoom controls on hover
    lightboxImageContainer.addEventListener('mouseenter', () => {
        zoomControls.classList.add('visible');
    });
    
    lightboxImageContainer.addEventListener('mouseleave', () => {
        if (currentZoom === 1) {
            zoomControls.classList.remove('visible');
        }
    });
}

// Close lightbox
function closeLightbox() {
    lightbox.classList.remove('show');
    document.body.style.overflow = 'auto';
    resetZoom();
    
    if (isSlideshowPlaying) {
        stopSlideshow();
    }
}

// Navigate images
function navigate(direction) {
    if (visibleImages.length === 0) return;
    
    currentIndex = (currentIndex + direction + visibleImages.length) % visibleImages.length;
    const image = visibleImages[currentIndex];
    
    lightboxImg.style.opacity = '0';
    
    setTimeout(() => {
        lightboxImg.src = image.src;
        lightboxCaption.textContent = image.caption;
        updateImageCounter();
        updateFavoriteButtonState(image.src);
        lightboxImg.style.opacity = '1';
    }, 200);
}

// Update image counter
function updateImageCounter() {
    imageCounter.textContent = `${currentIndex + 1} / ${visibleImages.length}`;
}

// Keyboard navigation
function handleKeyboard(e) {
    if (!lightbox.classList.contains('show')) return;
    
    switch(e.key) {
        case 'ArrowLeft':
            navigate(-1);
            break;
        case 'ArrowRight':
            navigate(1);
            break;
        case 'Escape':
            closeLightbox();
            break;
        case 'f':
        case 'F':
            toggleFullscreen();
            break;
        case 'd':
        case 'D':
            downloadImage();
            break;
    }
}

// Zoom functionality
function handleZoom(delta) {
    currentZoom = Math.max(0.5, Math.min(3, currentZoom + delta));
    applyZoom();
}

function resetZoom() {
    currentZoom = 1;
    applyZoom();
}

function applyZoom() {
    lightboxImg.style.transform = `scale(${currentZoom})`;
    zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;
    
    if (currentZoom === 1) {
        lightboxImg.classList.remove('zoomed');
    } else {
        lightboxImg.classList.add('zoomed');
    }
}

// Fullscreen
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        lightbox.requestFullscreen().then(() => {
            lightbox.classList.add('fullscreen');
            fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
        });
    } else {
        document.exitFullscreen().then(() => {
            lightbox.classList.remove('fullscreen');
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
        });
    }
}

// Download image
function downloadImage() {
    const link = document.createElement('a');
    link.href = lightboxImg.src;
    link.download = lightboxImg.src.split('/').pop();
    link.click();
}

// Favorites
function toggleFavorite(btn) {
    const src = btn.dataset.src;
    const index = favorites.indexOf(src);
    
    if (index > -1) {
        favorites.splice(index, 1);
        btn.classList.remove('active');
        btn.innerHTML = '<i class="far fa-heart"></i>';
        showToast('Removed from favorites');
    } else {
        favorites.push(src);
        btn.classList.add('active');
        btn.innerHTML = '<i class="fas fa-heart"></i>';
        showToast('Added to favorites');
    }
    
    localStorage.setItem('galleryFavorites', JSON.stringify(favorites));
    
    // Update if favorites filter is active
    if (currentFilter === 'favorites') {
        const activeBtn = document.querySelector('.filter-btn.active');
        if (activeBtn) handleFilter(activeBtn);
    }
}

function toggleFavoriteFromLightbox() {
    if (visibleImages.length === 0) return;
    
    const src = visibleImages[currentIndex].src;
    const index = favorites.indexOf(src);
    
    if (index > -1) {
        favorites.splice(index, 1);
        favoriteBtn.classList.remove('active');
        favoriteBtn.innerHTML = '<i class="far fa-heart"></i>';
        showToast('Removed from favorites');
    } else {
        favorites.push(src);
        favoriteBtn.classList.add('active');
        favoriteBtn.innerHTML = '<i class="fas fa-heart"></i>';
        showToast('Added to favorites');
    }
    
    localStorage.setItem('galleryFavorites', JSON.stringify(favorites));
    updateFavoriteButtons();
    
    // Update if favorites filter is active
    if (currentFilter === 'favorites') {
        const activeBtn = document.querySelector('.filter-btn.active');
        if (activeBtn) handleFilter(activeBtn);
    }
}

function updateFavoriteButtons() {
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        const src = btn.dataset.src;
        if (favorites.includes(src)) {
            btn.classList.add('active');
            btn.innerHTML = '<i class="fas fa-heart"></i>';
        } else {
            btn.classList.remove('active');
            btn.innerHTML = '<i class="far fa-heart"></i>';
        }
    });
}

function updateFavoriteButtonState(src) {
    if (favorites.includes(src)) {
        favoriteBtn.classList.add('active');
        favoriteBtn.innerHTML = '<i class="fas fa-heart"></i>';
    } else {
        favoriteBtn.classList.remove('active');
        favoriteBtn.innerHTML = '<i class="far fa-heart"></i>';
    }
}

// Slideshow
function toggleSlideshowControls() {
    const isHidden = slideshowControls.style.display === 'none';
    slideshowControls.style.display = isHidden ? 'flex' : 'none';
    
    if (!isHidden && !isSlideshowPlaying) {
        // Show hint
        showToast('Click play to start slideshow');
    }
}

function toggleSlideshow() {
    if (isSlideshowPlaying) {
        stopSlideshow();
    } else {
        startSlideshow();
    }
}

function startSlideshow() {
    if (visibleImages.length === 0) return;
    
    isSlideshowPlaying = true;
    playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    slideshowStatus.textContent = 'Slideshow: Playing';
    
    const speed = parseInt(slideshowSpeed.value);
    slideshowInterval = setInterval(() => {
        navigate(1);
    }, speed);
    
    // Open lightbox if not already open
    if (!lightbox.classList.contains('show')) {
        const image = visibleImages[currentIndex];
        openLightbox(image.src, image.caption);
    }
}

function stopSlideshow() {
    isSlideshowPlaying = false;
    playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
    slideshowStatus.textContent = 'Slideshow: Paused';
    
    if (slideshowInterval) {
        clearInterval(slideshowInterval);
        slideshowInterval = null;
    }
}

function updateSlideshowSpeed() {
    if (isSlideshowPlaying) {
        stopSlideshow();
        startSlideshow();
    }
}

// Touch/Swipe support
function handleTouchStart(e) {
    touchStartX = e.changedTouches[0].screenX;
}

function handleTouchEnd(e) {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
}

function handleSwipe() {
    const swipeThreshold = 50;
    const diff = touchStartX - touchEndX;
    
    if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
            // Swipe left - next image
            navigate(1);
        } else {
            // Swipe right - previous image
            navigate(-1);
        }
    }
}

// Toast notification
function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Lazy loading (using Intersection Observer)
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                observer.unobserve(img);
            }
        });
    });
    
    document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
    });
}

// Add click to zoom in lightbox
lightboxImg.addEventListener('click', () => {
    if (currentZoom === 1) {
        handleZoom(0.5);
    } else {
        resetZoom();
    }
});

// Initialize view
setView('masonry');
