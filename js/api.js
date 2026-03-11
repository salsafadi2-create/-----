// ========== API CONFIGURATION ==========
const API_CONFIG = {
    BASE_URL: '',
    
    // ✅ ENDPOINTS بناءً على الهيكل الكامل
    ENDPOINTS: {
        // 🔐 AUTHENTICATION
        SIGNUP: '/auth/signUp',
        LOGIN: '/auth/login',
        GET_CURRENT_USER: '/auth/me',
        LOGOUT: '/auth/logout',
        
        // 📦 PUBLIC ITEMS
        GET_ALL_ITEMS: '/items',
        GET_ITEM_BY_ID: (id) => `/items/${id}`,
        CREATE_ITEM: '/items',
        UPDATE_ITEM: (id) => `/items/${id}`,
        DELETE_ITEM: (id) => `/items/${id}`,
        
        // 📂 MY ITEMS (خاصة بالمستخدم)
        GET_MY_ITEMS: '/my_items',
        GET_MY_ITEM_BY_ID: (id) => `/my_items/${id}`,
        
        // 🗂️ CATEGORIES
        GET_ALL_CATEGORIES: '/categories',
        
        // 🔄 SWAPS
        GET_ALL_SWAPS: '/swaps',
        GET_SWAP_BY_ID: (id) => `/swaps/${id}`,
        CREATE_SWAP: '/swaps',
        UPDATE_SWAP: (id) => `/swaps/${id}`,
        DELETE_SWAP: (id) => `/swaps/${id}`,
        ACCEPT_SWAP: (id) => `/swaps/${id}/accept`,
        REJECT_SWAP: (id) => `/swaps/${id}/reject`,
        
        // 👤 PROFILE
        CREATE_PROFILE: '/profile',
        GET_MY_PROFILE: '/profile',
        GET_USER_PROFILE: (userId) => `/profile/${userId}`,
        UPDATE_PROFILE: '/profile'
    },
    
    HEADERS: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
};

// ========== TOKEN MANAGER ==========
class TokenManager {
    static getToken() {
        return localStorage.getItem('swaply_token');
    }
    
    static setToken(token) {
        localStorage.setItem('swaply_token', token);
    }
    
    static removeToken() {
        localStorage.removeItem('swaply_token');
        localStorage.removeItem('swaply_user');
        localStorage.removeItem('swaply_user_id');
    }
    
    static isAuthenticated() {
        return !!this.getToken();
    }
    
    static getAuthHeader() {
        const token = this.getToken();
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }
    
    static getUser() {
        const userStr = localStorage.getItem('swaply_user');
        return userStr ? JSON.parse(userStr) : null;
    }
    
    static setUser(user) {
        localStorage.setItem('swaply_user', JSON.stringify(user));
        if (user && user.id) {
            localStorage.setItem('swaply_user_id', user.id);
        }
    }
    
    static getUserId() {
        return localStorage.getItem('swaply_user_id');
    }
}

// ========== API SERVICE ==========
class ApiService {
    // 🔐 AUTHENTICATION METHODS
    static async signUp(userData) {
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SIGNUP}`, {
            method: 'POST',
            headers: API_CONFIG.HEADERS,
            body: JSON.stringify({
                user: {
                    email_address: userData.email, 
                    username: userData.username,
                    password: userData.password,
                    password_confirmation: userData.passwordConfirm, 
                    location: userData.city 
                }
            })
        });

        

        
            
            const data = await response.json();
            
            if (response.ok && data.access_token) {
                TokenManager.setToken(data.access_token);
                TokenManager.setUser(data.user);
                this.showNotification('تم التسجيل بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في التسجيل', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('SignUp Error:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
            return { success: false, error: 'حدث خطأ في الاتصال' };
        }
    }
    
    static async login(username, password) {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGIN}`, {
                method: 'POST',
                headers: API_CONFIG.HEADERS,
                body: JSON.stringify({ 
                    user: {
                    username: username, 
                    password: password ,
                    }
                })
            });
            
            const data = await response.json();
            
            if (response.ok && data.access_token) {
                TokenManager.setToken(data.access_token);
                TokenManager.setUser(data.user);
                // نستخدم التنبيه المدمج في الملف
                this.showNotification('تم تسجيل الدخول بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'خطأ في البريد أو كلمة المرور', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Login Error:', error);
            this.showNotification('حدث خطأ في الاتصال بالسيرفر', 'error');
            return { success: false, error: 'حدث خطأ في الاتصال' };
        }
    }
    
    static async logout() {
        try {
            const token = TokenManager.getToken();
            if (token) {
                await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGOUT}`, {
                    method: 'DELETE',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        'Authorization': `Bearer ${token}`
                    }
                });
            }
        } catch (error) {
            console.error('Logout Error:', error);
        } finally {
            TokenManager.removeToken();
            this.showNotification('تم تسجيل الخروج', 'success');
            window.location.href = 'index.html';
        }
    }
    
    static async getCurrentUser() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_CURRENT_USER}`, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                TokenManager.setUser(data.user);
                return { success: true, data };
            } else if (response.status === 401) {
                TokenManager.removeToken();
                return { success: false, error: 'غير مصرح' };
            }
            
            return { success: false, error: 'فشل في جلب البيانات' };
        } catch (error) {
            console.error('Get Current User Error:', error);
            return { success: false, error: 'حدث خطأ' };
        }
    }
    
    // 📦 ITEMS METHODS
    static async getAllItems(filters = {}) {
        try {
            let url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_ALL_ITEMS}`;
            
            // إضافة الفلاتر إذا وجدت
            if (Object.keys(filters).length > 0) {
                const params = new URLSearchParams(filters);
                url += `?${params.toString()}`;
            }
            
            const response = await fetch(url, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
            
            return { items: [] };
        } catch (error) {
            console.error('Get All Items Error:', error);
            return { items: [] };
        }
    }
    
    static async getItemById(itemId) {
        try {
            const response = await fetch(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_ITEM_BY_ID(itemId)}`,
                {
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    }
                }
            );
            
            if (response.ok) {
                return await response.json();
            }
            
            return null;
        } catch (error) {
            console.error('Get Item By ID Error:', error);
            return null;
        }
    }
    
    static async createItem(itemData) {
        try {
            // إذا كان هناك صورة، نستخدم FormData
            if (itemData.image instanceof File) {
                const formData = new FormData();
                formData.append('item[name]', itemData.name);
                formData.append('item[description]', itemData.description);
                formData.append('item[category_id]', itemData.category_id);
                formData.append('item[image]', itemData.image);
                
                const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CREATE_ITEM}`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${TokenManager.getToken()}`
                    },
                    body: formData
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    this.showNotification('تم إضافة العنصر بنجاح!', 'success');
                    return { success: true, data };
                } else {
                    this.showNotification(data.error || 'فشل في الإضافة', 'error');
                    return { success: false, error: data.error };
                }
            } else {
                // بدون صورة - إرسال JSON
                const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CREATE_ITEM}`, {
                    method: 'POST',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    },
                    body: JSON.stringify({ item: itemData })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    this.showNotification('تم إضافة العنصر بنجاح!', 'success');
                    return { success: true, data };
                } else {
                    this.showNotification(data.error || 'فشل في الإضافة', 'error');
                    return { success: false, error: data.error };
                }
            }
        } catch (error) {
            console.error('Create Item Error:', error);
            this.showNotification('حدث خطأ في الإضافة', 'error');
            return { success: false, error: 'حدث خطأ في الإضافة' };
        }
    }
    
    static async updateItem(itemId, itemData) {
        try {
            const response = await fetch(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.UPDATE_ITEM(itemId)}`,
                {
                    method: 'PUT',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    },
                    body: JSON.stringify({ item: itemData })
                }
            );
            
            const data = await response.json();
            
            if (response.ok) {
                this.showNotification('تم تحديث العنصر بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في التحديث', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Update Item Error:', error);
            this.showNotification('حدث خطأ في التحديث', 'error');
            return { success: false, error: 'حدث خطأ في التحديث' };
        }
    }
    
    static async deleteItem(itemId) {
        try {
            const response = await fetch(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DELETE_ITEM(itemId)}`,
                {
                    method: 'DELETE',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    }
                }
            );
            
            if (response.ok) {
                this.showNotification('تم حذف العنصر بنجاح!', 'success');
                return { success: true };
            } else {
                const data = await response.json();
                this.showNotification(data.error || 'فشل في الحذف', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Delete Item Error:', error);
            this.showNotification('حدث خطأ في الحذف', 'error');
            return { success: false, error: 'حدث خطأ في الحذف' };
        }
    }
    
    // 📂 MY ITEMS
    static async getMyItems() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_MY_ITEMS}`, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
            
            return { items: [] };
        } catch (error) {
            console.error('Get My Items Error:', error);
            return { items: [] };
        }
    }
    
    // 🗂️ CATEGORIES
    static async getAllCategories() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_ALL_CATEGORIES}`, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
            
            return { categories: [] };
        } catch (error) {
            console.error('Get All Categories Error:', error);
            return { categories: [] };
        }
    }
    
    // 🔄 SWAPS
    static async getAllSwaps() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_ALL_SWAPS}`, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
            
            return { swaps: [] };
        } catch (error) {
            console.error('Get All Swaps Error:', error);
            return { swaps: [] };
        }
    }
    
    static async createSwap(swapData) {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.CREATE_SWAP}`, {
                method: 'POST',
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                },
                body: JSON.stringify({ swap: swapData })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.showNotification('تم إنشاء طلب التبادل بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في إنشاء التبادل', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Create Swap Error:', error);
            this.showNotification('حدث خطأ في إنشاء التبادل', 'error');
            return { success: false, error: 'حدث خطأ في إنشاء التبادل' };
        }
    }
    
    static async acceptSwap(swapId) {
        try {
            const response = await fetch(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCEPT_SWAP(swapId)}`,
                {
                    method: 'POST',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    }
                }
            );
            
            const data = await response.json();
            
            if (response.ok) {
                this.showNotification('تم قبول التبادل بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في قبول التبادل', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Accept Swap Error:', error);
            this.showNotification('حدث خطأ في قبول التبادل', 'error');
            return { success: false, error: 'حدث خطأ في قبول التبادل' };
        }
    }
    
    static async rejectSwap(swapId) {
        try {
            const response = await fetch(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REJECT_SWAP(swapId)}`,
                {
                    method: 'POST',
                    headers: {
                        ...API_CONFIG.HEADERS,
                        ...TokenManager.getAuthHeader()
                    }
                }
            );
            
            const data = await response.json();
            
            if (response.ok) {
                this.showNotification('تم رفض التبادل بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في رفض التبادل', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Reject Swap Error:', error);
            this.showNotification('حدث خطأ في رفض التبادل', 'error');
            return { success: false, error: 'حدث خطأ في رفض التبادل' };
        }
    }
    
    // 👤 PROFILE
    static async getMyProfile() {

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_MY_PROFILE}`, {
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                return { success: true, data };
            }
            
            return { success: false, error: 'فشل في جلب الملف الشخصي' };
        } catch (error) {
            console.error('Get My Profile Error:', error);
            return { success: false, error: 'حدث خطأ في جلب الملف الشخصي' };
        }
    }
    
    static async updateProfile(profileData) {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.UPDATE_PROFILE}`, {
                method: 'PUT',
                headers: {
                    ...API_CONFIG.HEADERS,
                    ...TokenManager.getAuthHeader()
                },
                body: JSON.stringify({ profile: profileData })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.showNotification('تم تحديث الملف الشخصي بنجاح!', 'success');
                return { success: true, data };
            } else {
                this.showNotification(data.error || 'فشل في التحديث', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('Update Profile Error:', error);
            this.showNotification('حدث خطأ في تحديث الملف الشخصي', 'error');
            return { success: false, error: 'حدث خطأ في التحديث' };
        }
    }
    
    // 🛠️ HELPER METHODS
    static showNotification(message, type = 'info') {
        // إنشاء عنصر الإشعار
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span>${type === 'success' ? '✅' : '❌'} ${message}</span>
            <button class="close-btn">&times;</button>
        `;
        
        // إضافة الأنماط
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            background: ${type === 'success' ? '#4CAF50' : '#f44336'};
            color: white;
            display: flex;
            align-items: center;
            justify-content: space-between;
            min-width: 300px;
            max-width: 400px;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease;
        `;
        
        // إضافة زر الإغلاق
        const closeBtn = notification.querySelector('.close-btn');
        closeBtn.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 20px;
            cursor: pointer;
            padding: 0;
            margin-left: 15px;
        `;
        
        closeBtn.addEventListener('click', () => {
            notification.remove();
        });
        
        // إضافة إلى الصفحة
        document.body.appendChild(notification);
        
        // إزالة تلقائية بعد 5 ثواني
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
        
        // إضافة الأنيميشن إذا لم تكن موجودة
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideIn {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOut {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }
                .notification {
                    animation: slideIn 0.3s ease;
                }
                .notification.hiding {
                    animation: slideOut 0.3s ease;
                }
            `;
            document.head.appendChild(style);
        }
    }
    
    static async validateToken() {
        try {
            const user = await this.getCurrentUser();
            return user.success;
        } catch (error) {
            return false;
        }
    }
}

// ========== INITIALIZATION ==========
async function initializeApp() {
    console.log('🚀 تطبيق Swaply يعمل...');
    
    const currentPage = window.location.pathname.split('/').pop();
    const token = TokenManager.getToken();
    
    // الصفحات المحمية
    const protectedPages = [
        'app.html', 'profile.html', 'add-item.html', 
        'my-items.html', 'swap.html', 'edit-profile.html'
    ];
    
    // التحقق من التوكن للصفحات المحمية
    if (protectedPages.includes(currentPage)) {
        if (!token) {
            ApiService.showNotification('يجب تسجيل الدخول أولاً', 'error');
            setTimeout(() => window.location.href = 'login.html', 1500);
            return false;
        }
        
        // التحقق من صحة التوكن
        const isValid = await ApiService.validateToken();
        if (!isValid) {
            TokenManager.removeToken();
            ApiService.showNotification('انتهت جلستك، يرجى تسجيل الدخول مرة أخرى', 'error');
            setTimeout(() => window.location.href = 'login.html', 1500);
            return false;
        }
    }
    
    // تحديث واجهة المستخدم
    updateAuthUI();
    
    return true;
}

function updateAuthUI() {
    const user = TokenManager.getUser();
    const isLoggedIn = TokenManager.isAuthenticated();
    
    // تحديث عناصر الصفحة
    document.querySelectorAll('.auth-only').forEach(el => {
        el.style.display = isLoggedIn ? 'block' : 'none';
    });
    
    document.querySelectorAll('.guest-only').forEach(el => {
        el.style.display = isLoggedIn ? 'none' : 'block';
    });
    
    // عرض اسم المستخدم
    if (user && user.name) {
        document.querySelectorAll('.username').forEach(el => {
            el.textContent = user.name;
        });
    }
}



// ========== GLOBAL EXPORTS ==========
window.ApiService = ApiService;
window.TokenManager = TokenManager;
window.initializeApp = initializeApp;
window.updateAuthUI = updateAuthUI;

// ========== AUTO INITIALIZE ==========
document.addEventListener('DOMContentLoaded', initializeApp);

console.log('✅ API Service جاهز للعمل مع جميع الـ Endpoints');


async function postData(endpoint, data) {
    const token = localStorage.getItem('token'); // إذا كان السيرفر يطلب توثيق
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // أضفه إذا كنت مسجل دخول
            },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        console.error('حدث خطأ أثناء الاتصال بالخادم:', error);
    }
}