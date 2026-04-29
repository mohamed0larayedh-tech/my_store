// admin.js - لوحة تحكم المدير (مع ضغط الصور لحل مشكلة QuotaExceededError)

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
    const pageTitle = document.getElementById('page-title');
    const bgLayer = document.getElementById('bg-image-layer');
    
    if(pageTitle) pageTitle.innerText = settings.name || 'لوحة التحكم';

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

function saveContactSettings(settings) {
    localStorage.setItem(contactSettingsKey, JSON.stringify(settings));
}

// ==================== دوال المنتجات ====================
function getProducts() {
    const products = localStorage.getItem(productsKey);
    console.log('📖 قراءة المنتجات من localStorage:', products ? `${products.length} حرف` : 'فارغ');
    if (!products) {
        console.log('لا توجد منتجات، إرجاع مصفوفة فارغة');
        return [];
    }
    try {
        const parsed = JSON.parse(products);
        console.log('✅ تم قراءة', parsed.length, 'منتج بنجاح');
        return parsed;
    } catch(e) {
        console.error('خطأ في قراءة المنتجات:', e);
        return [];
    }
}

function saveProducts(products) {
    console.log('💾 حفظ المنتجات:', products.length, 'منتج');
    const jsonString = JSON.stringify(products);
    
    // التحقق من الحجم قبل الحفظ
    const sizeInMB = new Blob([jsonString]).size / (1024 * 1024);
    console.log(`📦 حجم البيانات: ${sizeInMB.toFixed(2)} MB`);
    
    if (sizeInMB > 4.5) {
        showToast('⚠️ حجم البيانات كبير جداً! حاول استخدام صور أصغر.', 'error');
        return false;
    }
    
    localStorage.setItem(productsKey, jsonString);
    console.log('✅ تم حفظ', products.length, 'منتج في localStorage');
    return true;
}

// ==================== دالة ضغط الصورة (الحل الجذري) ====================
function compressImage(file, maxWidth = 300, maxHeight = 300, quality = 0.6) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                
                // حساب الأبعاد الجديدة مع الحفاظ على النسبة
                if (width > height) {
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height;
                        height = maxHeight;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                // تحويل إلى JPEG بجودة مخفضة
                const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
                console.log(`🖼️ تم ضغط الصورة: ${(file.size / 1024).toFixed(1)}KB -> ${(compressedDataUrl.length / 1024).toFixed(1)}KB`);
                resolve(compressedDataUrl);
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
    });
}

// ==================== دوال التقييمات والمبيعات ====================
function getProductRatings(productId) {
    const ratings = localStorage.getItem(ratingsKey);
    const allRatings = ratings ? JSON.parse(ratings) : {};
    return allRatings[productId] || { average: 0, count: 0 };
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

// ==================== عرض المنتجات في لوحة المدير ====================
function renderAdminProducts() {
    const container = document.getElementById('admin-products');
    if (!container) {
        console.error('❌ عنصر admin-products غير موجود');
        return;
    }
    
    const products = getProducts();
    console.log('📊 عرض المنتجات:', products.length);
    
    container.innerHTML = '';
    
    if (!products || products.length === 0) {
        container.innerHTML = '<div style="text-align:center; opacity:0.8; padding: 40px;"><p>🚀 لا توجد منتجات حالياً</p><p style="margin-top:10px;">أضف منتجك الأول من زر "إضافة منتج"</p></div>';
        return;
    }

    products.forEach(p => {
        const sizesText = (p.sizes && p.sizes.length > 0) ? `<span style="font-size:0.8rem; opacity:0.7;"> | ${p.sizes.join(', ')}</span>` : '';
        const images = p.images || (p.image ? [p.image] : []);
        const mainImg = images[0] || 'https://via.placeholder.com/85x85?text=صورة';
        const stock = p.stock || 0;
        let stockClass = 'stock-high';
        let stockText = `📦 المخزون: ${stock}`;
        if (stock <= 0) { stockClass = 'stock-out'; stockText = '❌ غير متوفر'; }
        else if (stock <= 5) { stockClass = 'stock-low'; stockText = `⚠️ المخزون: ${stock} (منخفض)`; }
        
        const rating = getProductRatings(p.id);
        const salesCount = getProductSales(p.id);

        const card = document.createElement('div');
        card.className = 'product-card glass-panel';
        card.style.cssText = 'display: flex; gap: 20px; align-items: center; padding: 18px; transition: all 0.3s; margin-bottom: 15px;';
        card.innerHTML = `
            <img src="${mainImg}" alt="${p.name}" style="width: 85px; height: 85px; object-fit: cover; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.2);" onerror="this.src='https://via.placeholder.com/85x85?text=صورة'">
            <div style="flex: 1;">
                <h3 class="product-title" style="font-size: 1.1rem; margin-bottom: 5px;">${escapeHtml(p.name)} ${sizesText}</h3>
                <span class="product-price" style="font-size: 1.2rem;">$${p.price}</span>
                <div style="margin-top: 5px;"><span class="stock-badge ${stockClass}" style="font-size: 0.7rem; padding: 3px 10px;">${stockText}</span></div>
                <div style="font-size: 0.75rem; opacity: 0.7; margin-top: 5px;">⭐ ${rating.average.toFixed(1)} (${rating.count}) | 📦 ${salesCount} مبيعات</div>
            </div>
            <div class="product-actions" style="display: flex; gap: 10px;">
                <button class="btn btn-primary" style="padding: 8px 16px; font-size: 0.85rem;" onclick="editProduct('${p.id}')">✏️ تعديل</button>
                <button class="btn btn-danger" style="padding: 8px 16px; font-size: 0.85rem;" onclick="deleteProduct('${p.id}')">🗑️ حذف</button>
            </div>
        `;
        container.appendChild(card);
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== إحصائيات المدير ====================
function updateAdminStatistics() {
    const products = getProducts();
    const totalProducts = products.length;
    
    let totalStock = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    
    products.forEach(p => {
        const stock = p.stock || 0;
        totalStock += stock;
        if (stock <= 0) outOfStockCount++;
        else if (stock <= 5) lowStockCount++;
    });
    
    let totalRatings = 0;
    let totalRatingSum = 0;
    let bestRatedProduct = null;
    let bestRating = 0;
    
    products.forEach(p => {
        const rating = getProductRatings(p.id);
        totalRatings += rating.count;
        totalRatingSum += rating.average * rating.count;
        if (rating.average > bestRating && rating.count > 0) {
            bestRating = rating.average;
            bestRatedProduct = p;
        }
    });
    
    const avgRatingOverall = totalRatings > 0 ? (totalRatingSum / totalRatings).toFixed(1) : 0;
    const topSelling = getTopSellingProduct();
    
    const elements = {
        'stat-total-products': totalProducts,
        'stat-total-stock': totalStock,
        'stat-low-stock': lowStockCount,
        'stat-out-stock': outOfStockCount,
        'stat-avg-rating': avgRatingOverall,
        'stat-top-selling': topSelling ? topSelling.name : 'لا يوجد',
        'stat-best-rated': bestRatedProduct ? bestRatedProduct.name : 'لا يوجد'
    };
    
    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
    }
}

// ==================== إضافة/تعديل/حذف المنتجات ====================
window.deleteProduct = function(id) {
    if (confirm('⚠️ هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع.')) {
        let products = getProducts();
        products = products.filter(p => p.id !== id);
        saveProducts(products);
        renderAdminProducts();
        updateAdminStatistics();
        showToast('🗑️ تم حذف المنتج بنجاح', 'warning');
    }
};

window.editProduct = function(id) {
    const product = getProducts().find(p => p.id === id);
    if (!product) return;

    document.getElementById('edit-id').value = product.id;
    document.getElementById('p-name').value = product.name;
    document.getElementById('p-price').value = product.price;
    document.getElementById('p-desc').value = product.description;
    const stockInput = document.getElementById('p-stock');
    if (stockInput) stockInput.value = product.stock || 0;

    document.querySelectorAll('input[name="sizes"]').forEach(cb => {
        cb.checked = (product.sizes && product.sizes.includes(cb.value));
    });

    document.getElementById('form-title').innerHTML = '✏️ تعديل المنتج';
    document.getElementById('submit-btn').innerHTML = '💾 حفظ التعديلات';
    const fileInput = document.getElementById('p-image-file');
    if (fileInput) fileInput.removeAttribute('required');
    const hint = document.getElementById('image-hint');
    if (hint) hint.style.display = 'block';
    
    const adminModal = document.getElementById('admin-modal');
    if (adminModal) adminModal.style.display = 'flex';
};

// ==================== معالجة نموذج المنتج (مع ضغط الصور) ====================
async function handleProductSubmit(e) {
    e.preventDefault();
    
    console.log('🔄 بدء معالجة نموذج المنتج');
    
    const name = document.getElementById('p-name').value.trim();
    const price = parseFloat(document.getElementById('p-price').value);
    const description = document.getElementById('p-desc').value.trim();
    const stock = parseInt(document.getElementById('p-stock')?.value) || 0;
    
    console.log('📝 بيانات المنتج:', { name, price, description, stock });
    
    if (!name) { showToast('⚠️ الرجاء إدخال اسم المنتج', 'error'); return; }
    if (isNaN(price) || price <= 0) { showToast('⚠️ الرجاء إدخال سعر صحيح (أكبر من 0)', 'error'); return; }
    if (!description) { showToast('⚠️ الرجاء إدخال وصف للمنتج', 'error'); return; }
    
    const editId = document.getElementById('edit-id').value;
    const fileInput = document.getElementById('p-image-file');
    const file = fileInput.files[0];
    const checkedSizes = Array.from(document.querySelectorAll('input[name="sizes"]:checked')).map(cb => cb.value);
    
    console.log('📏 المقاسات:', checkedSizes);
    console.log('🖼️ الصورة:', file ? file.name : 'لا توجد صورة');
    
    let products = getProducts();
    console.log('📦 المنتجات الحالية:', products.length);
    
    let imageData = null;
    
    // ضغط الصورة إذا وجدت
    if (file) {
        try {
            showToast('⏳ جاري ضغط الصورة...', 'info');
            imageData = await compressImage(file);
            console.log('✅ تم ضغط الصورة بنجاح');
        } catch (error) {
            console.error('❌ فشل ضغط الصورة:', error);
            showToast('❌ فشل في معالجة الصورة', 'error');
            return;
        }
    }
    
    if (editId) {
        // تعديل منتج موجود
        const index = products.findIndex(p => p.id === editId);
        if (index !== -1) {
            products[index] = {
                ...products[index],
                id: editId,
                name: name,
                price: price,
                description: description,
                sizes: checkedSizes,
                stock: stock,
                images: imageData ? [imageData] : products[index].images,
                image: imageData || products[index].image
            };
            showToast(`✏️ تم تعديل المنتج "${name}" بنجاح`, 'success');
        }
    } else {
        // إضافة منتج جديد
        const newProduct = {
            id: Date.now().toString(),
            name: name,
            price: price,
            description: description,
            sizes: checkedSizes,
            stock: stock,
            images: imageData ? [imageData] : [],
            image: imageData || null
        };
        products.push(newProduct);
        console.log('✅ تم إضافة المنتج:', newProduct);
        showToast(`✅ تم إضافة المنتج "${name}" بنجاح`, 'success');
    }
    
    const saved = saveProducts(products);
    if (!saved) return;
    
    // إغلاق النافذة
    const adminModal = document.getElementById('admin-modal');
    if (adminModal) adminModal.style.display = 'none';
    
    // تحديث العرض والإحصائيات
    renderAdminProducts();
    updateAdminStatistics();
    
    // تصفير الفورم
    document.getElementById('add-product-form').reset();
    document.getElementById('edit-id').value = '';
    document.getElementById('form-title').innerHTML = '➕ إضافة منتج جديد';
    document.getElementById('submit-btn').innerHTML = '➕ إضافة المنتج';
    const fileInputReset = document.getElementById('p-image-file');
    if (fileInputReset) {
        fileInputReset.setAttribute('required', 'required');
    }
    const hint = document.getElementById('image-hint');
    if (hint) hint.style.display = 'none';
    
    console.log('✅ انتهت العملية بنجاح');
}

// ==================== تخصيص المتجر ====================
let selectedPresetBg = null;

function initCustomizeModal() {
    const cStoreName = document.getElementById('c-store-name');
    const cStoreSubtitle = document.getElementById('c-store-subtitle');
    const cStoreBg = document.getElementById('c-store-bg');
    const previewTitle = document.getElementById('preview-title');
    const previewSubtitle = document.getElementById('preview-subtitle');
    const previewBg = document.getElementById('preview-bg');
    const previewBlobs = document.getElementById('preview-blobs');
    
    function updatePreview() {
        if (previewTitle && cStoreName) previewTitle.innerText = cStoreName.value || 'اسم المتجر';
        if (previewSubtitle && cStoreSubtitle) previewSubtitle.innerText = cStoreSubtitle.value || 'وصف المتجر';
    }
    
    if (cStoreName) cStoreName.addEventListener('input', updatePreview);
    if (cStoreSubtitle) cStoreSubtitle.addEventListener('input', updatePreview);
    
    const presetBtns = document.querySelectorAll('.preset-bg-btn');
    if (presetBtns.length > 0) {
        presetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                presetBtns.forEach(b => b.style.borderColor = 'rgba(255,255,255,0.2)');
                btn.style.borderColor = '#fbbf24';
                selectedPresetBg = btn.dataset.bg;
                if (cStoreBg) cStoreBg.value = '';
                
                if (selectedPresetBg === 'none') {
                    if (previewBg) previewBg.style.backgroundImage = 'none';
                    if (previewBlobs) previewBlobs.style.display = 'block';
                } else {
                    if (previewBg) previewBg.style.backgroundImage = selectedPresetBg;
                    if (previewBlobs) previewBlobs.style.display = 'none';
                }
            });
        });
    }
    
    if (cStoreBg) {
        cStoreBg.addEventListener('change', function(e) {
            presetBtns.forEach(b => b.style.borderColor = 'rgba(255,255,255,0.2)');
            selectedPresetBg = null;
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    if (previewBg) previewBg.style.backgroundImage = `url('${evt.target.result}')`;
                    if (previewBlobs) previewBlobs.style.display = 'none';
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    const customizeForm = document.getElementById('customize-form');
    if (customizeForm) {
        customizeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const newSettings = { ...getStoreSettings() };
            newSettings.name = document.getElementById('c-store-name').value;
            newSettings.subtitle = document.getElementById('c-store-subtitle').value;
            
            const fileInput = document.getElementById('c-store-bg');
            const saveSettings = (bg) => {
                if (bg !== undefined) newSettings.bg = bg;
                saveStoreSettings(newSettings);
                applyStoreSettings();
                document.getElementById('customize-modal').style.display = 'none';
                showToast('🎨 تم حفظ إعدادات الواجهة بنجاح', 'success');
            };
            
            if (fileInput && fileInput.files && fileInput.files[0]) {
                const reader = new FileReader();
                reader.onload = function(evt) { saveSettings(evt.target.result); };
                reader.readAsDataURL(fileInput.files[0]);
            } else if (selectedPresetBg !== null) {
                saveSettings(selectedPresetBg === 'none' ? null : selectedPresetBg);
            } else {
                saveSettings();
            }
        });
    }
}

// ==================== معاينة الهاتف/الحاسوب ====================
function initPreviewButtons() {
    const previewDesktopBtn = document.getElementById('preview-desktop-btn');
    const previewMobileBtn = document.getElementById('preview-mobile-btn');
    const previewContainer = document.getElementById('preview-container');
    
    if (previewDesktopBtn && previewMobileBtn && previewContainer) {
        previewDesktopBtn.addEventListener('click', () => {
            previewContainer.style.width = '100%';
            previewContainer.style.borderRadius = '20px';
            previewContainer.style.border = '1px solid rgba(255,255,255,0.2)';
            previewDesktopBtn.classList.add('active');
            previewMobileBtn.classList.remove('active');
        });
        
        previewMobileBtn.addEventListener('click', () => {
            previewContainer.style.width = '320px';
            previewContainer.style.borderRadius = '40px';
            previewContainer.style.border = '8px solid #1e293b';
            previewMobileBtn.classList.add('active');
            previewDesktopBtn.classList.remove('active');
        });
    }
}

// ==================== إعدادات التواصل ====================
function initContactSettings() {
    const contactMethodBtns = document.querySelectorAll('.contact-method-btn');
    const contactMethodInput = document.getElementById('contact-method');
    
    function updateContactMethodSelection(methodValue) {
        if (!contactMethodInput) return;
        contactMethodInput.value = methodValue;
        contactMethodBtns.forEach(btn => {
            if (btn.dataset.value === methodValue) {
                btn.style.borderColor = '#22c55e';
                btn.style.background = 'rgba(34, 197, 94, 0.15)';
            } else {
                btn.style.borderColor = '';
                btn.style.background = '';
            }
        });
    }
    
    if (contactMethodBtns.length > 0) {
        contactMethodBtns.forEach(btn => {
            btn.addEventListener('click', () => updateContactMethodSelection(btn.dataset.value));
        });
    }
    
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const value = document.getElementById('contact-value').value.trim();
            if (!value) {
                showToast('⚠️ الرجاء إدخال رقم واتساب أو بريد إلكتروني', 'error');
                return;
            }
            saveContactSettings({
                method: document.getElementById('contact-method').value,
                value: value,
                message: document.getElementById('contact-message').value
            });
            document.getElementById('contact-modal').style.display = 'none';
            showToast('💾 تم حفظ إعدادات التواصل بنجاح', 'success');
        });
    }
}

// ==================== إعداد النوافذ المنبثقة ====================
function setupModals() {
    const gearIcon = document.getElementById('gear-icon');
    const settingsMenuModal = document.getElementById('settings-menu-modal');
    const closeSettingsMenu = document.getElementById('close-settings-menu');
    const customizeModal = document.getElementById('customize-modal');
    const closeCustomizeModal = document.getElementById('close-customize-modal');
    const adminModal = document.getElementById('admin-modal');
    const closeAdminModal = document.getElementById('close-admin-modal');
    const contactModal = document.getElementById('contact-modal');
    const closeContactModal = document.getElementById('close-contact-modal');
    
    const setupClose = (btn, modal) => {
        if (btn && modal) {
            btn.addEventListener('click', () => modal.style.display = 'none');
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.style.display = 'none';
            });
        }
    };
    
    if (gearIcon && settingsMenuModal) {
        gearIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            settingsMenuModal.style.display = 'flex';
            gearIcon.style.transform = 'rotate(90deg)';
            setTimeout(() => { if (gearIcon) gearIcon.style.transform = 'rotate(0deg)'; }, 300);
        });
    }
    
    const btnAddProduct = document.getElementById('btn-add-product');
    if (btnAddProduct && adminModal && settingsMenuModal) {
        btnAddProduct.addEventListener('click', () => {
            settingsMenuModal.style.display = 'none';
            document.getElementById('add-product-form').reset();
            document.getElementById('edit-id').value = '';
            document.getElementById('form-title').innerHTML = '➕ إضافة منتج جديد';
            document.getElementById('submit-btn').innerHTML = '➕ إضافة المنتج';
            const fileInput = document.getElementById('p-image-file');
            if (fileInput) fileInput.setAttribute('required', 'required');
            const hint = document.getElementById('image-hint');
            if (hint) hint.style.display = 'none';
            adminModal.style.display = 'flex';
        });
    }
    
    const quickAddBtn = document.getElementById('quick-add-product');
    if (quickAddBtn && adminModal) {
        quickAddBtn.addEventListener('click', () => {
            document.getElementById('add-product-form').reset();
            document.getElementById('edit-id').value = '';
            document.getElementById('form-title').innerHTML = '➕ إضافة منتج جديد';
            document.getElementById('submit-btn').innerHTML = '➕ إضافة المنتج';
            const fileInput = document.getElementById('p-image-file');
            if (fileInput) fileInput.setAttribute('required', 'required');
            const hint = document.getElementById('image-hint');
            if (hint) hint.style.display = 'none';
            adminModal.style.display = 'flex';
        });
    }
    
    const btnCustomizeStore = document.getElementById('btn-customize-store');
    if (btnCustomizeStore && customizeModal && settingsMenuModal) {
        btnCustomizeStore.addEventListener('click', () => {
            settingsMenuModal.style.display = 'none';
            const settings = getStoreSettings();
            const cStoreName = document.getElementById('c-store-name');
            const cStoreSubtitle = document.getElementById('c-store-subtitle');
            if (cStoreName) cStoreName.value = settings.name || '';
            if (cStoreSubtitle) cStoreSubtitle.value = settings.subtitle || '';
            
            const previewBg = document.getElementById('preview-bg');
            const previewBlobs = document.getElementById('preview-blobs');
            if (settings.bg) {
                if (previewBg) previewBg.style.backgroundImage = settings.bg;
                if (previewBlobs) previewBlobs.style.display = 'none';
            } else {
                if (previewBg) previewBg.style.backgroundImage = 'none';
                if (previewBlobs) previewBlobs.style.display = 'block';
            }
            customizeModal.style.display = 'flex';
        });
    }
    
    const btnContactSettings = document.getElementById('btn-contact-settings');
    if (btnContactSettings && contactModal && settingsMenuModal) {
        btnContactSettings.addEventListener('click', () => {
            settingsMenuModal.style.display = 'none';
            const s = getContactSettings();
            const contactMethodInput = document.getElementById('contact-method');
            const contactMethodBtns = document.querySelectorAll('.contact-method-btn');
            if (contactMethodInput) contactMethodInput.value = s.method;
            contactMethodBtns.forEach(btn => {
                if (btn.dataset.value === s.method) {
                    btn.style.borderColor = '#22c55e';
                    btn.style.background = 'rgba(34, 197, 94, 0.15)';
                } else {
                    btn.style.borderColor = '';
                    btn.style.background = '';
                }
            });
            const contactValue = document.getElementById('contact-value');
            const contactMessage = document.getElementById('contact-message');
            if (contactValue) contactValue.value = s.value;
            if (contactMessage) contactMessage.value = s.message;
            contactModal.style.display = 'flex';
        });
    }
    
    setupClose(closeSettingsMenu, settingsMenuModal);
    setupClose(closeCustomizeModal, customizeModal);
    setupClose(closeAdminModal, adminModal);
    setupClose(closeContactModal, contactModal);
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
    console.log('🚀 admin.js تم التحميل بنجاح (نسخة ضغط الصور)');
    applyStoreSettings();
    renderAdminProducts();
    updateAdminStatistics();
    initCustomizeModal();
    initPreviewButtons();
    initContactSettings();
    setupModals();
    initThemeToggle();
    
    const addForm = document.getElementById('add-product-form');
    if (addForm) addForm.addEventListener('submit', handleProductSubmit);
    
    console.log('📦 المنتجات الموجودة حالياً:', getProducts().length);
});