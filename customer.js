// customer.js - صفحة المتجر (محسنة بالكامل)

// ==================== المفاتيح والإعدادات الأساسية ====================
const productsKey = 'store_products';
const storeSettingsKey = 'store_settings';
const contactSettingsKey = 'store_contact_settings';
const ratingsKey = 'product_ratings';
const salesKey = 'product_sales';

// ==================== دوال مساعدة عامة ====================
function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const icon = icons[type] || '✅';
    toast.innerHTML = `<i>${icon}</i><span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getStoreSettings() {
    const settings = localStorage.getItem(storeSettingsKey);
    return settings ? JSON.parse(settings) : { name: 'بوتيك الأناقة', subtitle: 'أحدث صيحات الموضة بين يديك', bg: null };
}

function saveStoreSettings(settings) {
    localStorage.setItem(storeSettingsKey, JSON.stringify(settings));
}

function applyStoreSettings() {
    const settings = getStoreSettings();
    const titleDisplay = document.getElementById('store-title-display');
    const subtitleDisplay = document.getElementById('store-subtitle-display');
    const pageTitle = document.getElementById('page-title');
    const bgLayer = document.getElementById('bg-image-layer');
    
    if(titleDisplay) titleDisplay.innerText = settings.name || '';
    if(subtitleDisplay) subtitleDisplay.innerText = settings.subtitle || '';
    if(pageTitle) pageTitle.innerText = settings.name || 'المتجر';

    if(settings.bg && bgLayer) {
        if (settings.bg.startsWith('linear-gradient') || settings.bg.startsWith('url(')) {
            bgLayer.style.backgroundImage = settings.bg;
        } else {
            bgLayer.style.backgroundImage = `url('${settings.bg}')`;
        }
        document.querySelectorAll('.blob').forEach(b => b.style.display = 'none');
    } else if(bgLayer) {
        bgLayer.style.backgroundImage = 'none';
        document.querySelectorAll('.blob').forEach(b => b.style.display = 'block');
    }
}

function getContactSettings() {
    const settings = localStorage.getItem(contactSettingsKey);
    return settings ? JSON.parse(settings) : {
        method: 'whatsapp',
        value: '+216',
        message: 'مرحباً، أود طلب:\nالمنتج: {اسم_المنتج}\nالسعر: {السعر} دولار\nالمقاس: {المقاس}'
    };
}

// ==================== دوال المنتجات ====================
function getProducts() {
    const products = localStorage.getItem(productsKey);
    return products ? JSON.parse(products) : [];
}

function saveProducts(products) {
    localStorage.setItem(productsKey, JSON.stringify(products));
}

// ==================== دوال التقييمات ====================
function getProductRatings(productId) {
    const ratings = localStorage.getItem(ratingsKey);
    const allRatings = ratings ? JSON.parse(ratings) : {};
    return allRatings[productId] || { average: 0, count: 0 };
}

function saveProductRating(productId, rating) {
    const ratings = localStorage.getItem(ratingsKey);
    const allRatings = ratings ? JSON.parse(ratings) : {};
    
    if (!allRatings[productId]) {
        allRatings[productId] = { total: 0, count: 0, userRatings: {} };
    }
    
    const userId = 'user_' + (localStorage.getItem('user_id') || (() => {
        const id = Date.now().toString();
        localStorage.setItem('user_id', id);
        return id;
    })());
    
    const oldRating = allRatings[productId].userRatings[userId] || 0;
    if (oldRating > 0) {
        allRatings[productId].total -= oldRating;
        allRatings[productId].count--;
    }
    
    allRatings[productId].total += rating;
    allRatings[productId].count++;
    allRatings[productId].userRatings[userId] = rating;
    allRatings[productId].average = allRatings[productId].total / allRatings[productId].count;
    
    localStorage.setItem(ratingsKey, JSON.stringify(allRatings));
    return { average: allRatings[productId].average, count: allRatings[productId].count };
}

function getUserRating(productId) {
    const ratings = localStorage.getItem(ratingsKey);
    const allRatings = ratings ? JSON.parse(ratings) : {};
    const userId = 'user_' + (localStorage.getItem('user_id') || '');
    return allRatings[productId]?.userRatings[userId] || 0;
}

// ==================== دوال المبيعات ====================
function recordSale(productId, quantity = 1) {
    const sales = localStorage.getItem(salesKey);
    const allSales = sales ? JSON.parse(sales) : {};
    
    if (!allSales[productId]) {
        allSales[productId] = { count: 0, lastSold: null };
    }
    
    allSales[productId].count += quantity;
    allSales[productId].lastSold = new Date().toISOString();
    
    localStorage.setItem(salesKey, JSON.stringify(allSales));
}

function getProductSales(productId) {
    const sales = localStorage.getItem(salesKey);
    const allSales = sales ? JSON.parse(sales) : {};
    return allSales[productId]?.count || 0;
}

function getTopSellingProduct() {
    const sales = localStorage.getItem(salesKey);
    const allSales = sales ? JSON.parse(sales) : {};
    const products = getProducts();
    
    let topProduct = null;
    let maxSales = 0;
    
    products.forEach(product => {
        const salesCount = allSales[product.id]?.count || 0;
        if (salesCount > maxSales) {
            maxSales = salesCount;
            topProduct = product;
        }
    });
    
    return topProduct;
}

// ==================== عرض المنتجات مع Pagination والفلترة ====================
let currentPage = 1;
const productsPerPage = 6;
let filteredProducts = [];

function applyFilters() {
    let products = getProducts();
    
    const searchTerm = document.getElementById('search-input')?.value.toLowerCase().trim() || '';
    if (searchTerm) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm)
        );
    }
    
    const minPrice = parseFloat(document.getElementById('filter-min-price')?.value);
    const maxPrice = parseFloat(document.getElementById('filter-max-price')?.value);
    
    if (!isNaN(minPrice)) products = products.filter(p => p.price >= minPrice);
    if (!isNaN(maxPrice)) products = products.filter(p => p.price <= maxPrice);
    
    const sizeFilter = document.getElementById('filter-size')?.value;
    if (sizeFilter && sizeFilter !== 'all') {
        products = products.filter(p => p.sizes && p.sizes.includes(sizeFilter));
    }
    
    const ratingFilter = document.getElementById('filter-rating')?.value;
    if (ratingFilter && ratingFilter !== 'all') {
        const minRating = parseFloat(ratingFilter);
        products = products.filter(p => {
            const rating = getProductRatings(p.id);
            return rating.average >= minRating;
        });
    }
    
    products = products.filter(p => (p.stock || 0) > 0);
    
    filteredProducts = products;
    currentPage = 1;
    renderCustomerProducts();
    renderSearchDropdown(searchTerm);
}

function renderCustomerProducts() {
    const container = document.getElementById('customer-products');
    const emptyState = document.getElementById('empty-state');
    const paginationContainer = document.getElementById('pagination-container');
    
    if (!container) return;
    
    if (filteredProducts.length === 0) {
        container.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        if (paginationContainer) paginationContainer.style.display = 'none';
        return;
    }
    
    container.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';
    if (paginationContainer) paginationContainer.style.display = 'flex';
    
    const startIndex = (currentPage - 1) * productsPerPage;
    const endIndex = startIndex + productsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);
    
    container.innerHTML = '';
    
    pageProducts.forEach(p => {
        const rating = getProductRatings(p.id);
        const salesCount = getProductSales(p.id);
        const images = p.images || (p.image ? [p.image] : []);
        const mainImg = images[0] || 'https://via.placeholder.com/300x200?text=بدون+صورة';
        
        const stock = p.stock || 0;
        let stockClass = 'stock-high';
        let stockText = `📦 ${stock} متبقي`;
        if (stock <= 0) { stockClass = 'stock-out'; stockText = '❌ غير متوفر'; }
        else if (stock <= 5) { stockClass = 'stock-low'; stockText = `⚠️ ${stock} فقط!`; }
        
        const card = document.createElement('div');
        card.className = 'product-card glass-panel';
        card.style.cursor = 'pointer';
        card.onclick = (e) => {
            if (!e.target.closest('.btn')) openModal(p.id);
        };
        card.innerHTML = `
            <div style="position: relative; overflow: hidden; border-radius: 16px;">
                <img src="${mainImg}" alt="${p.name}" class="product-img" style="border-radius: 16px; width: 100%; height: 260px; object-fit: cover;" onerror="this.src='https://via.placeholder.com/300x260?text=بدون+صورة'">
                <span class="stock-badge ${stockClass}" style="position: absolute; top: 12px; right: 12px;">${stockText}</span>
            </div>
            <h3 class="product-title">${p.name}</h3>
            <div class="rating-display">
                <span>⭐ ${rating.average.toFixed(1)}</span>
                <span>(${rating.count})</span>
            </div>
            <p class="product-desc">${p.description.substring(0, 80)}${p.description.length > 80 ? '...' : ''}</p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.1);">
                <span class="product-price">$${p.price}</span>
                <button class="btn btn-primary" style="padding: 8px 20px;" ${stock <= 0 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="event.stopPropagation(); checkout('${p.id}')">🛒 شراء</button>
            </div>
        `;
        container.appendChild(card);
    });
    
    renderPagination();
    applyTiltEffect();
}

function renderPagination() {
    const container = document.getElementById('pagination-container');
    if (!container) return;
    
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
    if (totalPages <= 1) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'flex';
    container.innerHTML = '';
    
    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        btn.innerText = i;
        btn.onclick = () => {
            currentPage = i;
            renderCustomerProducts();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        container.appendChild(btn);
    }
}

function renderSearchDropdown(query) {
    const dropdown = document.getElementById('search-dropdown');
    if (!dropdown) return;
    
    if (query.length === 0) {
        dropdown.style.display = 'none';
        return;
    }
    
    const products = getProducts();
    const results = products.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.description.toLowerCase().includes(query)
    );
    
    dropdown.innerHTML = '';
    
    if (results.length > 0) {
        results.forEach(p => {
            const images = p.images || (p.image ? [p.image] : []);
            const mainImg = images[0] || 'https://via.placeholder.com/50';
            
            const item = document.createElement('div');
            item.className = 'search-item-hover';
            item.innerHTML = `
                <img src="${mainImg}" alt="${p.name}">
                <div style="flex: 1;">
                    <h4 style="margin: 0; font-size: 0.95rem;">${p.name}</h4>
                    <span style="font-size: 0.85rem; opacity: 0.8;">$${p.price}</span>
                </div>
            `;
            item.addEventListener('click', () => {
                openModal(p.id);
                dropdown.style.display = 'none';
                document.getElementById('search-input').value = '';
            });
            dropdown.appendChild(item);
        });
    } else {
        dropdown.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">🔍 لا توجد نتائج مطابقة</div>';
    }
    dropdown.style.display = 'block';
}

function applyTiltEffect() {
    const cards = document.querySelectorAll('#customer-products .product-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -10;
            const rotateY = ((x - centerX) / centerX) * 10;
            card.style.transform = `perspective(1000px) scale(1.02) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) scale(1) rotateX(0) rotateY(0)';
        });
    });
}

// ==================== نافذة تفاصيل المنتج ====================
async function openModal(id) {
    const products = getProducts();
    const p = products.find(prod => prod.id === id);
    if (!p) return;
    
    const rating = getProductRatings(p.id);
    const userRating = getUserRating(p.id);
    const salesCount = getProductSales(p.id);
    const images = p.images || (p.image ? [p.image] : []);
    const mainImg = images[0] || 'https://via.placeholder.com/400x400?text=بدون+صورة';
    
    let thumbnailsHtml = '';
    if (images.length > 1) {
        thumbnailsHtml = `
            <div class="thumbnails">
                ${images.map((img, i) => `
                    <img src="${img}" class="thumbnail-img ${i === 0 ? 'active' : ''}" onclick="changeMainImage(this, '${img}')">
                `).join('')}
            </div>
        `;
    }
    
    const sizesHtml = (p.sizes && p.sizes.length > 0) 
        ? `<div style="margin-top: 15px;">
             <h4 style="margin-bottom: 10px;">📏 المقاسات المتوفرة:</h4>
             <div class="size-badges" id="modal-size-selector">
                 ${p.sizes.map((s, idx) => `
                    <label style="cursor: pointer;" onclick="updateSelectedSize(this)">
                        <input type="radio" name="selected_size" value="${s}" style="display:none;" ${idx === 0 ? 'checked' : ''}>
                        <span class="size-badge ${idx === 0 ? 'active-size' : ''}">${s}</span>
                    </label>
                 `).join('')}
             </div>
           </div>` 
        : '';
    
    const stock = p.stock || 0;
    const stockHtml = `<div class="stock-badge ${stock <= 0 ? 'stock-out' : (stock <= 5 ? 'stock-low' : 'stock-high')}" style="display: inline-block; margin-bottom: 10px;">${stock <= 0 ? '❌ غير متوفر' : (stock <= 5 ? `⚠️ ${stock} قطع متبقية فقط!` : `📦 المتبقي: ${stock}`)}</div>`;
    
    const modal = document.getElementById('product-modal');
    const detailsContainer = document.getElementById('modal-details');
    if (!modal || !detailsContainer) return;
    
    detailsContainer.innerHTML = `
        <div class="modal-grid">
            <div>
                <img src="${mainImg}" id="modal-main-img" class="modal-main-img" onerror="this.src='https://via.placeholder.com/400x400?text=بدون+صورة'">
                ${thumbnailsHtml}
            </div>
            <div class="modal-info">
                <h2 style="font-size: 1.8rem;">${p.name}</h2>
                <div class="modal-price">$${p.price}</div>
                ${stockHtml}
                <div class="rating-stars" id="modal-rating-stars" style="justify-content: flex-start;">
                    ${renderInteractiveStars(userRating)}
                </div>
                <p style="opacity: 0.8;">⭐ ${rating.average.toFixed(1)} (${rating.count} تقييم) | 📦 ${salesCount} مبيعات</p>
                <p style="margin-top: 10px; line-height: 1.6;">${p.description}</p>
                ${sizesHtml}
                <button class="btn btn-primary" style="font-size: 1.2rem; padding: 14px; margin-top: 15px;" onclick="checkout('${p.id}')" ${stock <= 0 ? 'disabled style="opacity:0.5;"' : ''}>🛒 شراء الآن</button>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
    attachRatingEvents(p.id);
}

function renderInteractiveStars(currentRating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += `<span class="star ${i <= currentRating ? 'active' : ''}" data-value="${i}">★</span>`;
    }
    return stars;
}

function attachRatingEvents(productId) {
    const stars = document.querySelectorAll('#modal-rating-stars .star');
    stars.forEach(star => {
        star.addEventListener('click', (e) => {
            e.stopPropagation();
            const rating = parseInt(star.dataset.value);
            saveProductRating(productId, rating);
            showToast(`⭐ شكراً لتقييمك ${rating}/5 نجوم!`, 'success');
            renderCustomerProducts();
            openModal(productId);
        });
        
        star.addEventListener('mouseenter', function() {
            const value = parseInt(this.dataset.value);
            document.querySelectorAll('#modal-rating-stars .star').forEach((s, idx) => {
                s.style.color = idx < value ? '#fbbf24' : '#cbd5e1';
            });
        });
        
        star.addEventListener('mouseleave', function() {
            const currentRating = getUserRating(productId);
            document.querySelectorAll('#modal-rating-stars .star').forEach((s, idx) => {
                s.style.color = idx < currentRating ? '#fbbf24' : '#cbd5e1';
            });
        });
    });
}

// ==================== عملية الشراء ====================
window.checkout = function(id) {
    const products = getProducts();
    const p = products.find(prod => prod.id === id);
    if (!p) return;
    
    if (!p.stock || p.stock <= 0) {
        showToast('❌ عذراً، هذا المنتج غير متوفر حالياً', 'error');
        return;
    }
    
    let selectedSize = 'غير محدد';
    const sizeInput = document.querySelector('input[name="selected_size"]:checked');
    if (sizeInput) selectedSize = sizeInput.value;
    else if (p.sizes && p.sizes.length > 0) selectedSize = p.sizes[0];
    
    const settings = getContactSettings();
    if (!settings.value) {
        showToast('⚠️ المتجر لم يقم بإعداد طرق التواصل بعد', 'error');
        return;
    }
    
    recordSale(p.id, 1);
    
    const updatedProducts = products.map(prod => {
        if (prod.id === id) {
            return { ...prod, stock: (prod.stock || 0) - 1 };
        }
        return prod;
    });
    saveProducts(updatedProducts);
    
    let text = settings.message
        .replace(/{اسم_المنتج}/g, p.name)
        .replace(/{السعر}/g, p.price)
        .replace(/{المقاس}/g, selectedSize);
    
    let url = '';
    const encodedText = encodeURIComponent(text);
    
    if (settings.method === 'whatsapp') {
        let number = settings.value.replace(/\D/g, '');
        if (!number.startsWith('216')) number = '216' + number;
        url = `https://wa.me/${number}?text=${encodedText}`;
    } else if (settings.method === 'email') {
        url = `mailto:${settings.value}?subject=${encodeURIComponent('طلب جديد: ' + p.name)}&body=${encodedText}`;
    } else if (settings.method === 'messenger') {
        let m = settings.value;
        if (!m.includes('m.me/')) m = `m.me/${m}`;
        if (!m.startsWith('http')) m = `https://${m}`;
        url = m;
    }
    
    window.open(url, '_blank');
    showToast(`✅ تم طلب ${p.name} بنجاح!`, 'success');
    applyFilters();
    const modal = document.getElementById('product-modal');
    if (modal) modal.style.display = 'none';
};

// ==================== الإحصائيات ====================
function updateStatisticsDashboard() {
    const products = getProducts();
    const totalProducts = products.length;
    
    let totalRatings = 0;
    let totalRatingSum = 0;
    
    products.forEach(p => {
        const rating = getProductRatings(p.id);
        totalRatings += rating.count;
        totalRatingSum += rating.average * rating.count;
    });
    
    const avgRatingOverall = totalRatings > 0 ? (totalRatingSum / totalRatings).toFixed(1) : 0;
    const topSelling = getTopSellingProduct();
    const lowStockProducts = products.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= 5);
    
    const elements = {
        'stat-total-products': totalProducts,
        'stat-avg-rating': avgRatingOverall,
        'stat-top-selling': topSelling ? topSelling.name : 'لا يوجد',
        'stat-low-stock': lowStockProducts.length
    };
    
    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
    }
}

// ==================== تبديل الوضع ====================
function initThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        const currentTheme = localStorage.getItem('store_theme') || 'dark';
        if (currentTheme === 'light') document.body.classList.add('light-mode');
        
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light-mode');
            const newTheme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
            localStorage.setItem('store_theme', newTheme);
            showToast(newTheme === 'light' ? '☀️ تم التبديل إلى الوضع النهاري' : '🌙 تم التبديل إلى الوضع الليلي', 'info');
        });
    }
}

// ==================== التهيئة الرئيسية ====================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 customer.js تم التحميل بنجاح');
    applyStoreSettings();
    applyFilters();
    updateStatisticsDashboard();
    initThemeToggle();
    
    // البحث الحي
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            applyFilters();
            renderSearchDropdown(e.target.value.toLowerCase().trim());
        });
    }
    
    // إغلاق القائمة المنسدلة عند النقر خارجها
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('search-dropdown');
        const searchContainer = document.querySelector('.search-container-3d');
        if (dropdown && searchContainer && !searchContainer.contains(e.target)) {
            dropdown.style.display = 'none';
        }
    });
    
    // فلاتر
    const filterMinPrice = document.getElementById('filter-min-price');
    const filterMaxPrice = document.getElementById('filter-max-price');
    const filterSize = document.getElementById('filter-size');
    const filterRating = document.getElementById('filter-rating');
    const resetFiltersBtn = document.getElementById('reset-filters');
    
    if (filterMinPrice) filterMinPrice.addEventListener('input', () => applyFilters());
    if (filterMaxPrice) filterMaxPrice.addEventListener('input', () => applyFilters());
    if (filterSize) filterSize.addEventListener('change', () => applyFilters());
    if (filterRating) filterRating.addEventListener('change', () => applyFilters());
    
    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener('click', () => {
            if (filterMinPrice) filterMinPrice.value = '';
            if (filterMaxPrice) filterMaxPrice.value = '';
            if (filterSize) filterSize.value = 'all';
            if (filterRating) filterRating.value = 'all';
            if (searchInput) searchInput.value = '';
            applyFilters();
            showToast('🔄 تم إعادة ضبط جميع الفلاتر', 'success');
        });
    }
    
    // إغلاق نافذة المنتج
    const productModal = document.getElementById('product-modal');
    const closeProductModal = document.getElementById('close-modal');
    if (closeProductModal && productModal) {
        closeProductModal.addEventListener('click', () => productModal.style.display = 'none');
        productModal.addEventListener('click', (e) => {
            if (e.target === productModal) productModal.style.display = 'none';
        });
    }
});

// تصدير الدوال للنطاق العام
window.changeMainImage = function(element, src) {
    const mainImg = document.getElementById('modal-main-img');
    if (mainImg) mainImg.src = src;
    document.querySelectorAll('.thumbnail-img').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
};

window.updateSelectedSize = function(label) {
    document.querySelectorAll('#modal-size-selector .size-badge').forEach(b => {
        b.classList.remove('active-size');
    });
    const span = label.querySelector('.size-badge');
    if (span) span.classList.add('active-size');
};