// db.js - نظام إدارة قواعد البيانات IndexedDB للصور

const DB_NAME = 'StoreDB';
const DB_VERSION = 1;
const STORE_NAME = 'product_images';

let db = null;

// فتح قاعدة البيانات
function openDatabase() {
    return new Promise((resolve, reject) => {
        if (db && db.name === DB_NAME) {
            resolve(db);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('خطأ في فتح قاعدة البيانات:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
                store.createIndex('productId', 'productId', { unique: false });
            }
        };
    });
}

// حفظ صورة للمنتج
async function saveImage(productId, imageData, index) {
    try {
        const database = await openDatabase();
        const transaction = database.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        const id = `${productId}_${index}_${Date.now()}`;
        const record = {
            id: id,
            productId: productId,
            imageData: imageData,
            index: index,
            timestamp: Date.now()
        };
        
        return new Promise((resolve, reject) => {
            const request = store.put(record);
            request.onsuccess = () => resolve(id);
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error('خطأ في حفظ الصورة:', error);
        return null;
    }
}

// حفظ صور متعددة
async function saveMultipleImages(productId, imagesArray) {
    const savedIds = [];
    for (let i = 0; i < imagesArray.length; i++) {
        const imageId = await saveImage(productId, imagesArray[i], i);
        if (imageId) savedIds.push(imageId);
    }
    return savedIds;
}

// جلب كل صور منتج معين
async function getImagesByProductId(productId) {
    try {
        const database = await openDatabase();
        const transaction = database.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('productId');
        
        return new Promise((resolve, reject) => {
            const request = index.getAll(productId);
            request.onsuccess = () => {
                const images = request.result;
                images.sort((a, b) => a.index - b.index);
                resolve(images.map(img => img.imageData));
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error('خطأ في جلب الصور:', error);
        return [];
    }
}

// جلب أول صورة لمنتج
async function getFirstImage(productId) {
    const images = await getImagesByProductId(productId);
    return images.length > 0 ? images[0] : null;
}

// حذف كل صور منتج
async function deleteImagesByProductId(productId) {
    try {
        const database = await openDatabase();
        const transaction = database.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('productId');
        
        return new Promise((resolve, reject) => {
            const request = index.openCursor(productId);
            let deletedCount = 0;
            
            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    store.delete(cursor.primaryKey);
                    deletedCount++;
                    cursor.continue();
                } else {
                    resolve(deletedCount);
                }
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error('خطأ في حذف الصور:', error);
        return 0;
    }
}

// حذف قاعدة البيانات بالكامل (لإعادة التعيين)
async function deleteDatabase() {
    return new Promise((resolve, reject) => {
        if (db) {
            db.close();
            db = null;
        }
        const request = indexedDB.deleteDatabase(DB_NAME);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// تحويل ملف إلى Base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

// تحويل قائمة ملفات إلى Base64
async function filesToBase64(files) {
    const results = [];
    for (const file of files) {
        if (file && file.type.startsWith('image/')) {
            const base64 = await fileToBase64(file);
            results.push(base64);
        }
    }
    return results;
}