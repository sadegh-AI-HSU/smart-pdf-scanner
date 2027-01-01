// ===== اطلاعات نسخه =====
const APP_VERSION = '2.9.2';
const APP_BUILD_DATE = '1405/09/11';

// ===== سیستم لاگ‌گیری =====
let debugLogs = [];
let originalConsoleLog = console.log;
let originalConsoleError = console.error;

function addLog(message, type = 'info') {
    const time = new Date().toLocaleTimeString();
    const prefix = type === 'error' ? '❌' : type === 'warn' ? '⚠️' : 'ℹ️';
    const logEntry = `[${time}] ${prefix} ${message}`;
    debugLogs.push(logEntry);
    
    const logContent = document.getElementById('debugLogContent');
    if (logContent) {
        logContent.textContent = debugLogs.join('\n');
        logContent.scrollTop = logContent.scrollHeight;
    }
}

console.log = function(...args) {
    originalConsoleLog.apply(console, args);
    addLog(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
};

console.error = function(...args) {
    originalConsoleError.apply(console, args);
    addLog(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '), 'error');
};

function toggleDebugLog() {
    const panel = document.getElementById('debugLogPanel');
    if (panel) panel.classList.toggle('show');
}

function clearDebugLog() {
    debugLogs = [];
    const logContent = document.getElementById('debugLogContent');
    if (logContent) logContent.textContent = '';
}

window.addEventListener('error', (event) => {
    addLog(`خطای جهانی: ${event.message} در ${event.filename}:${event.lineno}`, 'error');
});

window.addEventListener('unhandledrejection', (event) => {
    addLog(`خطای Promise: ${event.reason}`, 'error');
});

// ===== ۱. احراز هویت با Hash (لاگین یکپارچه) =====
// ===== ۱. احراز هویت با Hash (اعتبارسنجی سمت سرور) =====
async function initAuth() {
    if (window.Eitaa && window.Eitaa.WebApp) {
        const initData = window.Eitaa.WebApp.initData;
        const initDataUnsafe = window.Eitaa.WebApp.initDataUnsafe;
        
        if (initData) {
            addLog('✅ Auth: initData received', 'info');
            
            try {
                // ارسال به سرور برای اعتبارسنجی HMAC-SHA256
                const response = await fetch('https://pdf-uploader.mht575349.workers.dev/verify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ initData })
                });
                
                const result = await response.json();
                
                if (result.success && result.valid) {
                    addLog('✅ Auth: Server validated initData', 'info');
                    localStorage.setItem('auth_valid', 'true');
                    localStorage.setItem('eitaa_initData', initData);
                    
                    if (result.user) {
                        addLog(`✅ User: ${result.user.first_name}`, 'info');
                        localStorage.setItem('user_id', result.user.id);
                        localStorage.setItem('user_name', `${result.user.first_name} ${result.user.last_name || ''}`);
                    }
                } else {
                    addLog('⚠️ Auth: Server validation failed', 'warn');
                    localStorage.setItem('auth_valid', 'false');
                }
            } catch (e) {
                addLog(`⚠️ Auth: Server unreachable - ${e.message}`, 'warn');
                // fallback: اعتبارسنجی محلی
                localStorage.setItem('eitaa_initData', initData);
                if (initDataUnsafe?.user) {
                    localStorage.setItem('user_id', initDataUnsafe.user.id);
                    localStorage.setItem('user_name', `${initDataUnsafe.user.first_name} ${initDataUnsafe.user.last_name || ''}`);
                }
            }
        } else {
            addLog('⚠️ Auth: No initData', 'warn');
        }
    }
}
// ===== ۲. دکمه بازگشت (BackButton) =====
function initBackButton() {
    if (window.Eitaa?.WebApp?.BackButton) {
        const backButton = window.Eitaa.WebApp.BackButton;
        
        backButton.onClick(() => {
            addLog('🔙 BackButton clicked', 'info');
            
            const activeTab = document.querySelector('.menu-btn.active');
            if (activeTab && activeTab.dataset.tab !== 'scanner') {
                document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
                
                document.querySelector('[data-tab="scanner"]').classList.add('active');
                document.getElementById('scannerTab').classList.add('active');
                
                backButton.hide();
            } else {
                if (window.Eitaa.WebApp.close) {
                    window.Eitaa.WebApp.close();
                }
            }
        });
        
        addLog('✅ BackButton initialized', 'info');
    }
}

function updateBackButton() {
    if (window.Eitaa?.WebApp?.BackButton) {
        const activeTab = document.querySelector('.menu-btn.active');
        const backButton = window.Eitaa.WebApp.BackButton;
        
        if (activeTab && activeTab.dataset.tab !== 'scanner') {
            backButton.show();
        } else {
            backButton.hide();
        }
    }
}

// ===== بررسی SDK ایتا =====
const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
let isEitaaApp = false;

if (window.Eitaa && window.Eitaa.WebApp) {
    addLog('✅ Eitaa SDK detected', 'info');
    try {
        window.Eitaa.WebApp.ready();
        window.Eitaa.WebApp.expand();
    } catch (e) {}
    if (isMobileDevice) {
        isEitaaApp = true;
    }
}

// ===== ترجمه‌ها =====
const translations = {
    fa: {
        subtitle: 'اسکن، OCR، تبدیل به PDF',
        scanner: 'اسکنر', templates: 'قالب‌ها', ocr: 'OCR', voice: 'صدا', textToPdf: 'متن به PDF', history: 'تاریخچه',
        dragDrop: 'عکس‌ها را بکشید و رها کنید', or: 'یا',
        gallery: 'انتخاب از گالری', camera: 'دوربین', photos: 'عکس',
        clearAll: '🗑️ حذف همه', pdfSettings: '⚙️ تنظیمات PDF',
        fileName: '📝 نام فایل:', pageSize: '📐 اندازه صفحه:',
        orientation: '🔄 جهت:', portrait: 'عمودی', landscape: 'افقی', auto: 'خودکار',
        quality: '🎨 کیفیت:', high: 'بالا', medium: 'متوسط', low: 'پایین',
        convertToPdf: 'تبدیل به PDF', converting: 'در حال تبدیل...',
        pdfCreated: 'PDF ساخته شد!', download: '📥 دانلود', new: '🔄 جدید',
        readyTemplates: '🎨 قالب‌های آماده',
        resume: 'رزومه', resumeDesc: 'CV حرفه‌ای',
        invoice: 'فاکتور', invoiceDesc: 'فاکتور فروش',
        businessCard: 'کارت ویزیت', cardDesc: 'کارت معرفی',
        certificate: 'گواهی', certificateDesc: 'لوح تقدیر',
        adminForm: 'فرم اداری', formDesc: 'فرم رسمی',
        back: 'بازگشت', appearanceSettings: '🎨 تنظیمات ظاهری',
        language: '🌐 زبان:', dateType: '📅 نوع تاریخ:',
        primaryColor: '🎨 رنگ اصلی:', backgroundColor: '🎨 رنگ پس‌زمینه:',
        backgroundImage: '🖼️ تصویر پس‌زمینه (اختیاری):',
        uploadBg: 'انتخاب تصویر', clearBg: 'حذف تصویر',
        gender: '👤 جنسیت:', profilePhoto: '📷 عکس پرسنلی:',
        uploadPhoto: 'انتخاب عکس', useDefault: 'استفاده از پیش‌فرض',
        createPdf: 'ساخت PDF',
        ocrTitle: '🔍 استخراج متن از عکس',
        selectTextImage: 'عکس حاوی متن را انتخاب کنید',
        selectImage: 'انتخاب عکس', extractedText: '📝 متن استخراج شده:',
        accuracy: 'دقت:', copyText: '📋 کپی متن', shareText: '📤 ارسال متن',
        voiceTitle: '🎤 تبدیل صدا به متن',
        voiceLanguage: '🌐 زبان گفتار:',
        startRecord: 'شروع ضبط', stopRecord: 'توقف ضبط',
        readyToRecord: 'آماده ضبط صدا...',
        transcribedText: '📝 متن تبدیل شده:',
        clearText: '🗑️ پاک کردن',
        voiceInfo: '💡 نکته: برای بهترین نتیجه، در محیط ساکت صحبت کنید.',
        noSpeech: 'صدایی تشخیص داده نشد.',
        noMic: 'میکروفون پیدا نشد.',
        micDenied: 'دسترسی به میکروفون رد شد.',
        networkError: 'خطای شبکه.',
        notSupported: 'مرورگر شما پشتیبانی نمی‌کند.',
        textToPdfTitle: '📝 تبدیل متن به PDF',
        enterText: '✍️ متن خود را وارد کنید:',
        fontSize: '🔤 اندازه فونت:',
        textColor: '🎨 رنگ متن:',
        textBgColor: '🖼️ رنگ پس‌زمینه:',
        convertTextToPdf: 'تبدیل متن به PDF',
        pdfHistory: '📚 تاریخچه PDFها',
        noPdfYet: 'هنوز PDFی ساخته نشده است',
        selectAtLeastOne: 'لطفاً حداقل یک عکس انتخاب کنید!',
        error: 'خطا:', pdfSuccess: '✅ PDF با موفقیت ساخته شد!',
        pdfError: 'خطا در ساخت PDF:',
        fillRequired: 'لطفاً فیلد', fillRequiredEnd: 'را پر کنید',
        addAtLeastOneItem: 'لطفاً حداقل یک آیتم اضافه کنید',
        textCopied: '✅ متن کپی شد!', noTextFound: 'متنی یافت نشد',
        processing: 'در حال پردازش...', errorOcr: 'خطا:',
        sureDelete: 'آیا مطمئن هستید؟',
        processingImage: 'در حال پردازش تصویر...',
        shareToEitaa: '📤 ارسال به ایتا',
        uploadingFile: '⏳ در حال آپلود فایل...',
        downloadReady: '✅ فایل آماده دانلود است!',
        uploadFailed: '❌ خطا در آپلود'
    },
    en: {
        subtitle: 'Scan, OCR, Convert to PDF',
        scanner: 'Scanner', templates: 'Templates', ocr: 'OCR', voice: 'Voice', textToPdf: 'Text to PDF', history: 'History',
        dragDrop: 'Drag & drop images here', or: 'or',
        gallery: 'Select from Gallery', camera: 'Camera', photos: 'Photos',
        clearAll: '🗑️ Clear All', pdfSettings: '⚙️ PDF Settings',
        fileName: '📝 File Name:', pageSize: '📐 Page Size:',
        orientation: '🔄 Orientation:', portrait: 'Portrait', landscape: 'Landscape', auto: 'Auto',
        quality: '🎨 Quality:', high: 'High', medium: 'Medium', low: 'Low',
        convertToPdf: 'Convert to PDF', converting: 'Converting...',
        pdfCreated: 'PDF Created!', download: '📥 Download', new: '🔄 New',
        readyTemplates: '🎨 Ready Templates',
        resume: 'Resume', resumeDesc: 'Professional CV',
        invoice: 'Invoice', invoiceDesc: 'Sales Invoice',
        businessCard: 'Business Card', cardDesc: 'Contact Card',
        certificate: 'Certificate', certificateDesc: 'Award Certificate',
        adminForm: 'Admin Form', formDesc: 'Official Form',
        back: 'Back', appearanceSettings: '🎨 Appearance Settings',
        language: '🌐 Language:', dateType: '📅 Date Type:',
        primaryColor: '🎨 Primary Color:', backgroundColor: '🎨 Background Color:',
        backgroundImage: '🖼️ Background Image (optional):',
        uploadBg: 'Select Image', clearBg: 'Clear Image',
        gender: '👤 Gender:', profilePhoto: '📷 Profile Photo:',
        uploadPhoto: 'Select Photo', useDefault: 'Use Default',
        createPdf: 'Create PDF',
        ocrTitle: '🔍 Extract Text from Image',
        selectTextImage: 'Select image with text',
        selectImage: 'Select Image', extractedText: '📝 Extracted Text:',
        accuracy: 'Accuracy:', copyText: '📋 Copy Text', shareText: '📤 Share Text',
        voiceTitle: '🎤 Speech to Text',
        voiceLanguage: '🌐 Speech Language:',
        startRecord: 'Start Recording', stopRecord: 'Stop Recording',
        readyToRecord: 'Ready to record...',
        transcribedText: '📝 Transcribed Text:',
        clearText: '🗑️ Clear',
        voiceInfo: '💡 Tip: For best results, speak in a quiet environment.',
        noSpeech: 'No speech detected.',
        noMic: 'Microphone not found.',
        micDenied: 'Microphone access denied.',
        networkError: 'Network error.',
        notSupported: 'Your browser does not support this.',
        textToPdfTitle: '📝 Text to PDF Converter',
        enterText: '✍️ Enter your text:',
        fontSize: '🔤 Font Size:',
        textColor: '🎨 Text Color:',
        textBgColor: '🖼️ Background Color:',
        convertTextToPdf: 'Convert Text to PDF',
        pdfHistory: '📚 PDF History',
        noPdfYet: 'No PDF created yet',
        selectAtLeastOne: 'Please select at least one image!',
        error: 'Error:', pdfSuccess: '✅ PDF created successfully!',
        pdfError: 'Error creating PDF:',
        fillRequired: 'Please fill', fillRequiredEnd: 'field',
        addAtLeastOneItem: 'Please add at least one item',
        textCopied: '✅ Text copied!', noTextFound: 'No text found',
        processing: 'Processing...', errorOcr: 'Error:',
        sureDelete: 'Are you sure?',
        processingImage: 'Processing image...',
        shareToEitaa: '📤 Send to Eitaa',
        uploadingFile: '⏳ Uploading file...',
        downloadReady: '✅ File ready for download!',
        uploadFailed: '❌ Upload failed'
    }
};

let currentLang = 'fa';
function t(key) { return translations[currentLang][key] || key; }

function updateTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) {
            el.textContent = translations[currentLang][key];
        }
    });
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'fa' ? 'rtl' : 'ltr';
}

const versionDisplay = document.getElementById('versionDisplay');
if (versionDisplay) {
    versionDisplay.textContent = `نسخه ${APP_VERSION} | ${APP_BUILD_DATE}`;
}

function showLoading(text) {
    const div = document.createElement('div');
    div.id = 'downloadLoading';
    div.style.cssText = `
        position: fixed; top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #0088cc, #006699);
        color: white; padding: 30px 40px; border-radius: 15px;
        font-size: 18px; font-weight: bold;
        font-family: 'Vazirmatn', Tahoma;
        z-index: 999999; box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        text-align: center;
    `;
    div.innerHTML = text + '<br><small style="font-size:14px;opacity:0.8;">لطفاً صبر کنید</small>';
    document.body.appendChild(div);
    return div;
}

function hideLoading(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
}

function backToEitaa() {
    if (window.Eitaa && window.Eitaa.WebApp) {
        try {
            if (typeof window.Eitaa.WebApp.close === 'function') {
                window.Eitaa.WebApp.close();
                return;
            }
        } catch (e) {
            addLog('SDK close error: ' + e.message, 'error');
        }
    }
    alert('برای بازگشت به ایتا، دکمه Back گوشی خود را فشار دهید.');
}

if (isEitaaApp) {
    const backBar = document.getElementById('eitaaBackBar');
    const floatingBack = document.getElementById('eitaaFloatingBack');
    if (backBar) backBar.classList.add('show');
    if (floatingBack) floatingBack.classList.add('show');
    document.body.classList.add('eitaa-mode');
}

// ===== آپلود به Cloudflare Worker =====
async function uploadToFile(file, fileName) {
    if (!fileName.toLowerCase().endsWith('.pdf')) {
        fileName = fileName + '.pdf';
    }
    const WORKER_URL = 'https://pdf-uploader.mht575349.workers.dev/upload';
    addLog(`📤 Uploading to Cloudflare Worker...`, 'info');
    const formData = new FormData();
    formData.append('file', file, fileName);
    formData.append('fileName', fileName);
    const response = await fetch(WORKER_URL, { method: 'POST', body: formData });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data.success || !data.url) throw new Error(data.error || 'Upload failed');
    addLog(`✅ Upload complete: ${data.url}`, 'info');
    return { url: data.url, service: 'Cloudflare' };
}

// ===== تابع اصلی دانلود (نسخه نهایی - دانلود مستقیم) =====
// ===== تابع اصلی دانلود (بدون خروج از برنامک) =====
// ===== تابع اصلی دانلود (نسخه نهایی - ۶ روش) =====
async function downloadFile(blob, fileName) {
    if (!blob || blob.size === 0) {
        alert('❌ خطا: فایل خالی است!');
        return;
    }
    
    addLog(`📄 Download: ${fileName}, Size: ${blob.size} bytes`, 'info');
    const file = new File([blob], fileName, { type: 'application/pdf' });
    
    // ===== روش ۱: Web Share API =====
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            addLog('🔄 روش ۱: Web Share API...', 'info');
            await navigator.share({ files: [file], title: 'Smart PDF Scanner', text: '📄 PDF' });
            addLog('✅ روش ۱ موفق بود', 'info');
            return;
        } catch (err) {
            if (err.name !== 'AbortError') addLog(`⚠️ روش ۱ شکست: ${err.message}`, 'warn');
        }
    }
    
    // ===== روش ۲ تا ۶: فقط در ایتا =====
    if (isEitaaApp) {
        const loading = showLoading(t('uploadingFile'));
        
        try {
            const result = await uploadToFile(file, fileName);
            hideLoading(loading);
            
            addLog(`📦 URL: ${result.url}`, 'info');
            
            // ===== روش ۲: fetch + blob + click =====
            try {
                addLog('🔄 روش ۲: fetch + blob...', 'info');
                const response = await fetch(result.url);
                if (response.ok) {
                    const fileBlob = await response.blob();
                    const fileUrl = URL.createObjectURL(fileBlob);
                    const link = document.createElement('a');
                    link.href = fileUrl;
                    link.download = fileName;
                    link.style.display = 'none';
                    document.body.appendChild(link);
                    link.click();
                    setTimeout(() => {
                        document.body.removeChild(link);
                        URL.revokeObjectURL(fileUrl);
                    }, 2000);
                    addLog('✅ روش ۲ موفق بود', 'info');
                    alert('✅ فایل در حال دانلود است...\n\n📁 ' + fileName);
                    return;
                }
            } catch (err) {
                addLog(`⚠️ روش ۲ شکست: ${err.message}`, 'warn');
            }
            
            // ===== روش ۳: iframe مخفی =====
            try {
                addLog('🔄 روش ۳: iframe مخفی...', 'info');
                const iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                iframe.style.width = '0';
                iframe.style.height = '0';
                iframe.style.border = 'none';
                iframe.src = result.url;
                document.body.appendChild(iframe);
                setTimeout(() => {
                    if (iframe.parentNode) document.body.removeChild(iframe);
                }, 10000);
                addLog('✅ روش ۳ موفق بود', 'info');
                alert('✅ فایل در حال دانلود است...\n\n📁 ' + fileName);
                return;
            } catch (err) {
                addLog(`⚠️ روش ۳ شکست: ${err.message}`, 'warn');
            }
            
            // ===== روش ۴: sendData به ایتا =====
            try {
                if (window.Eitaa?.WebApp?.sendData) {
                    addLog('🔄 روش ۴: sendData...', 'info');
                    window.Eitaa.WebApp.sendData(JSON.stringify({
                        action: 'download',
                        url: result.url,
                        fileName: fileName
                    }));
                    addLog('✅ روش ۴ موفق بود', 'info');
                    alert('✅ لینک به چت ایتا ارسال شد!\n\nلطفاً روی لینک در چت کلیک کنید.');
                    return;
                }
            } catch (err) {
                addLog(`⚠️ روش ۴ شکست: ${err.message}`, 'warn');
            }
            
            // ===== روش ۵: downloadFile SDK =====
            try {
                if (window.Eitaa?.WebApp?.downloadFile) {
                    addLog('🔄 روش ۵: SDK downloadFile...', 'info');
                    window.Eitaa.WebApp.downloadFile({
                        url: result.url,
                        file_name: fileName
                    });
                    addLog('✅ روش ۵ موفق بود', 'info');
                    alert('✅ فایل آماده دانلود است!');
                    return;
                }
            } catch (err) {
                addLog(`⚠️ روش ۵ شکست: ${err.message}`, 'warn');
            }
            
            // ===== روش ۶: Modal با لینک قابل کپی (fallback نهایی) =====
            addLog('⚠️ همه روش‌ها شکست خورد - نمایش Modal', 'warn');
            showDownloadModal(result.url, fileName, false);
            return;
            
        } catch (e) {
            hideLoading(loading);
            addLog(`❌ Upload failed: ${e.message}`, 'error');
            alert('❌ خطا در آپلود فایل.\n\n' + e.message);
            return;
        }
    }
    
    // ===== روش ۷: دانلود مستقیم (دسکتاپ) =====
    if (!isEitaaApp) {
        try {
            addLog('💻 روش ۷: دانلود مستقیم...', 'info');
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }, 100);
            setTimeout(() => alert('✅ فایل دانلود شد!\n\n📁 ' + fileName), 300);
        } catch (e) {
            addLog(`❌ روش ۷ شکست: ${e.message}`, 'error');
            alert('❌ خطا در دانلود فایل.');
        }
        return;
    }
    
    alert('❌ دانلود ممکن نیست.');
}

function showDownloadModal(url, fileName, sdkCalled) {
    const oldModal = document.getElementById('downloadModal');
    if (oldModal) oldModal.remove();
    const modal = document.createElement('div');
    modal.id = 'downloadModal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.85); backdrop-filter: blur(10px);
        z-index: 999999; display: flex; justify-content: center;
        align-items: center; padding: 20px;
        font-family: 'Vazirmatn', Tahoma, Arial, sans-serif;
    `;
    const statusText = sdkCalled ? 'اگر دانلود شروع نشد، لینک زیر را کپی کنید' : 'لینک زیر را کپی کنید';
    modal.innerHTML = `
        <div style="background: linear-gradient(135deg, #1a2f4e, #0a1628); color: white;
            border-radius: 20px; padding: 25px; max-width: 450px; width: 100%;
            box-shadow: 0 20px 60px rgba(0,136,204,0.4); border: 1px solid rgba(255,255,255,0.1);">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-size: 50px; margin-bottom: 10px;">📥</div>
                <h3 style="font-size: 18px; margin: 0 0 8px 0; color: #4A90E2;">
                    ${sdkCalled ? 'دانلود در حال انجام...' : 'فایل PDF آماده است!'}
                </h3>
                <p style="font-size: 13px; color: #a0b8d8; margin: 0;">${statusText}</p>
            </div>
            <div style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);
                border-radius: 10px; padding: 12px; margin-bottom: 15px; word-break: break-all;
                font-size: 11px; font-family: monospace; color: #7fd1ff; max-height: 80px;
                overflow-y: auto; user-select: all; -webkit-user-select: all; cursor: text;"
                id="downloadUrlBox" onclick="selectUrlText()">${url}</div>
            <button onclick="copyDownloadUrl('${url.replace(/'/g, "\\'")}')" style="
                width: 100%; background: linear-gradient(135deg, #4A90E2, #0088cc);
                color: white; border: none; padding: 14px; border-radius: 10px;
                font-size: 15px; font-weight: bold; cursor: pointer; font-family: inherit;
                box-shadow: 0 4px 15px rgba(74,144,226,0.4); margin-bottom: 10px;">📋 کپی لینک</button>
            <button onclick="closeDownloadModal()" style="
                width: 100%; background: rgba(255,255,255,0.1); color: white;
                border: 1px solid rgba(255,255,255,0.2); padding: 12px; border-radius: 10px;
                font-size: 14px; cursor: pointer; font-family: inherit;">✕ بستن</button>
            <p style="text-align: center; margin: 15px 0 0 0; font-size: 12px; color: #8090a8;">
                📁 نام فایل: ${fileName}</p>
        </div>`;
    document.body.appendChild(modal);
}

function copyDownloadUrl(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => showCopySuccess()).catch(() => fallbackCopy(url));
    } else {
        fallbackCopy(url);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;top:-1000px;';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showCopySuccess();
    } catch (err) {
        alert('❌ کپی ناموفق بود.\n\nلطفاً لینک را دستی انتخاب کنید.');
    }
    document.body.removeChild(textarea);
}

function selectUrlText() {
    const box = document.getElementById('downloadUrlBox');
    if (box) {
        const range = document.createRange();
        range.selectNodeContents(box);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }
}

function showCopySuccess() {
    const toast = document.createElement('div');
    toast.textContent = '✅ لینک کپی شد!';
    toast.style.cssText = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        background: linear-gradient(135deg, #4caf50, #2e7d32); color: white;
        padding: 12px 24px; border-radius: 30px; font-size: 14px; font-weight: bold;
        z-index: 9999999; box-shadow: 0 4px 20px rgba(76,175,80,0.5);
        font-family: 'Vazirmatn', Tahoma;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

function closeDownloadModal() {
    const modal = document.getElementById('downloadModal');
    if (modal) {
        modal.style.opacity = '0';
        setTimeout(() => modal.remove(), 300);
    }
}

async function shareFile(blob, fileName) {
    const file = new File([blob], fileName, { type: blob.type });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: 'Smart PDF Scanner', text: '📄 PDF' });
            return;
        } catch (err) {}
    }
    await downloadFile(blob, fileName);
}

async function shareText(text) {
    if (navigator.share) {
        try { await navigator.share({ title: 'Text', text: text }); } catch (err) {}
    } else {
        navigator.clipboard.writeText(text).then(() => alert(t('textCopied')));
    }
}

const welcomeOverlay = document.getElementById('welcomeOverlay');
const welcomeStartBtn = document.getElementById('welcomeStartBtn');
const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');

if (hasSeenWelcome === 'true') {
    if (welcomeOverlay) welcomeOverlay.classList.add('hidden');
} else {
    if (welcomeOverlay) welcomeOverlay.classList.remove('hidden');
}

if (welcomeStartBtn) {
    welcomeStartBtn.addEventListener('click', () => {
        welcomeOverlay.style.animation = 'fadeOut 0.4s ease';
        welcomeOverlay.style.opacity = '0';
        localStorage.setItem('hasSeenWelcome', 'true');
        setTimeout(() => {
            welcomeOverlay.classList.add('hidden');
            setTimeout(() => showCongratulations(), 300);
        }, 400);
    });
}

function showCongratulations() {
    const isFa = currentLang === 'fa';
    const message = isFa
        ? '🎉 خوش آمدید!\n\nممنون که اسکنر هوشمند PDF را انتخاب کردید.\n\n✨ از تب‌های پایین استفاده کنید:\n📷 اسکنر | 🎨 قالب‌ها | 🔍 OCR\n🎤 صدا | 📝 متن به PDF\n\nموفق باشید! 🚀'
        : '🎉 Welcome!\n\nThank you for choosing Smart PDF Scanner.\n\n✨ Use the tabs below:\n📷 Scanner | 🎨 Templates | 🔍 OCR\n🎤 Voice | 📝 Text to PDF\n\nGood luck! 🚀';
    alert(message);
}

let images = [];
let generatedPdf = null;
let generatedPdfName = '';
let history = JSON.parse(localStorage.getItem('pdfHistory') || '[]');
let currentTemplate = null;
let invoiceItems = [{ name: '', qty: 1, price: 0 }];
let profilePhoto = null;
let backgroundImage = null;
let backgroundColor = '#e8f4f8';
let lastGeneratedBlob = null;
let textGeneratedPdf = null;
let textGeneratedPdfName = '';

const defaultPhotos = {
    male: 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#4A90E2"/><circle cx="100" cy="75" r="40" fill="#FFF"/><path d="M 40 180 Q 40 120 100 120 Q 160 120 160 180 L 160 200 L 40 200 Z" fill="#FFF"/></svg>`),
    female: 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#E91E63"/><circle cx="100" cy="75" r="40" fill="#FFF"/><path d="M 30 180 Q 30 110 100 110 Q 170 110 170 180 L 170 200 L 30 200 Z" fill="#FFF"/><path d="M 60 50 Q 100 20 140 50 Q 150 70 140 90 Q 100 70 60 90 Q 50 70 60 50 Z" fill="#FFF"/></svg>`)
};

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const cameraInput = document.getElementById('cameraInput');
const selectBtn = document.getElementById('selectBtn');
const cameraBtn = document.getElementById('cameraBtn');
const previewSection = document.getElementById('previewSection');
const settingsSection = document.getElementById('settingsSection');
const actionSection = document.getElementById('actionSection');
const imageList = document.getElementById('imageList');
const imageCount = document.getElementById('imageCount');
const clearBtn = document.getElementById('clearBtn');
const convertBtn = document.getElementById('convertBtn');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const resultSection = document.getElementById('resultSection');
const resultInfo = document.getElementById('resultInfo');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const themeToggle = document.getElementById('themeToggle');
const langSelect = document.getElementById('langSelect');

langSelect.addEventListener('change', (e) => {
    currentLang = e.target.value;
    updateTranslations();
    localStorage.setItem('lang', currentLang);
});
const savedLang = localStorage.getItem('lang');
if (savedLang) {
    currentLang = savedLang;
    langSelect.value = currentLang;
    updateTranslations();
}

document.querySelectorAll('.menu-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab + 'Tab').classList.add('active');
        setTimeout(updateBackButton, 100);
    });
});

themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('theme', newTheme);
});
const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
    themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
}

selectBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
cameraBtn.addEventListener('click', (e) => { e.stopPropagation(); cameraInput.click(); });
uploadArea.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('dragover'); });
uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
});
fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
cameraInput.addEventListener('change', (e) => handleFiles(e.target.files));

async function processImageWithOrientation(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                let orientation = 1;
                try {
                    const exifData = await exifr.parse(file);
                    if (exifData && exifData.Orientation) orientation = exifData.Orientation;
                } catch (err) {}
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    let width = img.width;
                    let height = img.height;
                    if ([5,6,7,8].includes(orientation)) {
                        canvas.width = height;
                        canvas.height = width;
                    } else {
                        canvas.width = width;
                        canvas.height = height;
                    }
                    switch (orientation) {
                        case 2: ctx.transform(-1, 0, 0, 1, width, 0); break;
                        case 3: ctx.transform(-1, 0, 0, -1, width, height); break;
                        case 4: ctx.transform(1, 0, 0, -1, 0, height); break;
                        case 5: ctx.transform(0, 1, 1, 0, 0, 0); break;
                        case 6: ctx.transform(0, 1, -1, 0, height, 0); break;
                        case 7: ctx.transform(0, -1, -1, 0, height, width); break;
                        case 8: ctx.transform(0, -1, 1, 0, 0, width); break;
                        default: ctx.transform(1, 0, 0, 1, 0, 0);
                    }
                    ctx.drawImage(img, 0, 0);
                    const MAX_DIMENSION = 1600;
                    if (canvas.width > MAX_DIMENSION || canvas.height > MAX_DIMENSION) {
                        const scale = Math.min(MAX_DIMENSION / canvas.width, MAX_DIMENSION / canvas.height);
                        const newWidth = Math.floor(canvas.width * scale);
                        const newHeight = Math.floor(canvas.height * scale);
                        const tempCanvas = document.createElement('canvas');
                        tempCanvas.width = newWidth;
                        tempCanvas.height = newHeight;
                        const tempCtx = tempCanvas.getContext('2d');
                        tempCtx.drawImage(canvas, 0, 0, newWidth, newHeight);
                        resolve(tempCanvas.toDataURL('image/jpeg', 0.7));
                    } else {
                        resolve(canvas.toDataURL('image/jpeg', 0.7));
                    }
                };
                img.onerror = reject;
                img.src = e.target.result;
            } catch (error) { resolve(e.target.result); }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function handleFiles(files) {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    if (imageFiles.length === 0) { alert(t('selectAtLeastOne')); return; }
    progressText.textContent = t('processingImage');
    progressContainer.style.display = 'block';
    for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        try {
            const processedData = await processImageWithOrientation(file);
            images.push({ name: file.name, data: processedData, size: file.size });
        } catch (error) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                images.push({ name: file.name, data: ev.target.result, size: file.size });
                updateUI();
            };
            reader.readAsDataURL(file);
        }
    }
    progressContainer.style.display = 'none';
    updateUI();
}

function updateUI() {
    imageCount.textContent = images.length;
    if (images.length > 0) {
        previewSection.style.display = 'block';
        settingsSection.style.display = 'block';
        actionSection.style.display = 'block';
        renderImageList();
    } else {
        previewSection.style.display = 'none';
        settingsSection.style.display = 'none';
        actionSection.style.display = 'none';
    }
    resultSection.style.display = 'none';
    progressContainer.style.display = 'none';
}

function renderImageList() {
    imageList.innerHTML = '';
    images.forEach((img, index) => {
        const item = document.createElement('div');
        item.className = 'image-item';
        item.innerHTML = `
            <img src="${img.data}" alt="${img.name}">
            <button class="remove-btn" onclick="removeImage(${index})">✕</button>
            <div class="order-badge">${index + 1}</div>
        `;
        imageList.appendChild(item);
    });
}

function removeImage(index) { images.splice(index, 1); updateUI(); }

clearBtn.addEventListener('click', () => {
    if (confirm(t('sureDelete'))) { images = []; updateUI(); }
});

convertBtn.addEventListener('click', async () => {
    if (images.length === 0) { alert(t('selectAtLeastOne')); return; }
    const fileName = document.getElementById('fileName').value.trim() || 'document';
    const pageSize = document.getElementById('pageSize').value;
    const orientation = document.getElementById('orientation').value;
    progressContainer.style.display = 'block';
    actionSection.style.display = 'none';
    resultSection.style.display = 'none';
    try {
        const { jsPDF } = window.jspdf;
        let pdf = null;
        for (let i = 0; i < images.length; i++) {
            const img = images[i];
            const imgElement = await loadImage(img.data);
            const imgWidth = imgElement.width;
            const imgHeight = imgElement.height;
            let currentOrientation = orientation;
            if (orientation === 'auto') currentOrientation = imgWidth > imgHeight ? 'landscape' : 'portrait';
            if (i === 0) {
                pdf = new jsPDF({ orientation: currentOrientation, unit: 'mm', format: pageSize, compress: true });
            } else {
                pdf.addPage(pageSize, currentOrientation);
            }
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 10;
            const availableWidth = pageWidth - (margin * 2);
            const availableHeight = pageHeight - (margin * 2);
            const imgRatio = imgWidth / imgHeight;
            const pageRatio = availableWidth / availableHeight;
            let finalWidth, finalHeight;
            if (imgRatio > pageRatio) {
                finalWidth = availableWidth;
                finalHeight = availableWidth / imgRatio;
            } else {
                finalHeight = availableHeight;
                finalWidth = availableHeight * imgRatio;
            }
            const x = margin + (availableWidth - finalWidth) / 2;
            const y = margin + (availableHeight - finalHeight) / 2;
            pdf.addImage(img.data, 'JPEG', x, y, finalWidth, finalHeight, undefined, 'FAST');
            const progress = ((i + 1) / images.length) * 100;
            progressFill.style.width = progress + '%';
            progressText.textContent = `${t('converting')} ${i + 1} / ${images.length}`;
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        generatedPdfName = `${fileName}.pdf`;
        generatedPdf = pdf.output('blob');
        lastGeneratedBlob = generatedPdf;
        const sizeMB = (generatedPdf.size / (1024 * 1024)).toFixed(2);
        resultInfo.textContent = `${t('pdfCreated')} - ${sizeMB} MB`;
        progressContainer.style.display = 'none';
        resultSection.style.display = 'block';
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        addToHistory(fileName, sizeMB, images.length);
    } catch (error) {
        console.error('Error:', error);
        alert(t('error') + ' ' + error.message);
        progressContainer.style.display = 'none';
        actionSection.style.display = 'block';
    }
});

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

downloadBtn.addEventListener('click', () => {
    if (generatedPdf) downloadFile(generatedPdf, generatedPdfName);
    else alert('❌ فایلی برای دانلود وجود ندارد!');
});

document.getElementById('shareBtnScanner').addEventListener('click', () => {
    if (lastGeneratedBlob) shareFile(lastGeneratedBlob, generatedPdfName);
});

resetBtn.addEventListener('click', () => {
    images = [];
    generatedPdf = null;
    generatedPdfName = '';
    lastGeneratedBlob = null;
    document.getElementById('fileName').value = 'document';
    updateUI();
});

const ocrSelectBtn = document.getElementById('ocrSelectBtn');
const ocrFileInput = document.getElementById('ocrFileInput');
const ocrResult = document.getElementById('ocrResult');
const ocrText = document.getElementById('ocrText');
const ocrConfidence = document.getElementById('ocrConfidence');
const copyTextBtn = document.getElementById('copyTextBtn');
const shareTextBtn = document.getElementById('shareTextBtn');

ocrSelectBtn.addEventListener('click', (e) => { e.stopPropagation(); ocrFileInput.click(); });
ocrFileInput.addEventListener('click', (e) => e.stopPropagation());

ocrFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    ocrText.textContent = t('processing');
    ocrResult.style.display = 'block';
    ocrConfidence.textContent = '0%';
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const lang = currentLang === 'fa' ? 'fas+ara+eng' : 'eng';
            const worker = await Tesseract.createWorker(lang);
            const { data: { text, confidence } } = await worker.recognize(event.target.result);
            await worker.terminate();
            ocrText.textContent = text || t('noTextFound');
            ocrConfidence.textContent = confidence.toFixed(1) + '%';
        } catch (error) {
            ocrText.textContent = t('errorOcr') + ' ' + error.message;
        }
    };
    reader.readAsDataURL(file);
});

copyTextBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(ocrText.textContent).then(() => alert(t('textCopied')));
});

shareTextBtn.addEventListener('click', () => {
    const text = ocrText.textContent;
    if (text && text !== t('processing') && text !== t('noTextFound')) shareText(text);
});

function addToHistory(name, size, pages) {
    const item = { name, size, pages, date: new Date().toLocaleString(currentLang === 'fa' ? 'fa-IR' : 'en-US') };
    history.unshift(item);
    if (history.length > 20) history.pop();
    localStorage.setItem('pdfHistory', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const historyList = document.getElementById('historyList');
    if (history.length === 0) {
        historyList.innerHTML = `<p class="empty-history">${t('noPdfYet')}</p>`;
        return;
    }
    historyList.innerHTML = history.map(item => `
        <div class="history-item">
            <div class="history-info">
                <h4>📄 ${item.name}.pdf</h4>
                <p>${item.pages} ${t('photos')} | ${item.size} MB | ${item.date}</p>
            </div>
        </div>
    `).join('');
}
renderHistory();

const templates = {
    resume: {
        title: '💼 رزومه حرفه‌ای', titleEn: '💼 Professional Resume',
        fields: [
            { name: 'fullName', label: 'نام و نام خانوادگی', labelEn: 'Full Name', type: 'text', required: true },
            { name: 'jobTitle', label: 'عنوان شغلی', labelEn: 'Job Title', type: 'text', required: true },
            { name: 'email', label: 'ایمیل', labelEn: 'Email', type: 'email', required: true },
            { name: 'phone', label: 'تلفن', labelEn: 'Phone', type: 'tel', required: true },
            { name: 'address', label: 'آدرس', labelEn: 'Address', type: 'text', required: false },
            { name: 'summary', label: 'درباره من', labelEn: 'About Me', type: 'textarea', required: false },
            { name: 'experience', label: 'سوابق شغلی', labelEn: 'Experience', type: 'textarea', required: false },
            { name: 'education', label: 'تحصیلات', labelEn: 'Education', type: 'textarea', required: false },
            { name: 'skills', label: 'مهارت‌ها', labelEn: 'Skills', type: 'textarea', required: false }
        ],
        hasPhoto: true
    },
    invoice: {
        title: '🧾 فاکتور فروش', titleEn: '🧾 Sales Invoice',
        fields: [
            { name: 'invoiceNumber', label: 'شماره فاکتور', labelEn: 'Invoice Number', type: 'text', required: true },
            { name: 'date', label: 'تاریخ', labelEn: 'Date', type: 'date', required: true },
            { name: 'sellerName', label: 'نام فروشنده', labelEn: 'Seller Name', type: 'text', required: true },
            { name: 'sellerPhone', label: 'تلفن فروشنده', labelEn: 'Seller Phone', type: 'tel', required: false },
            { name: 'buyerName', label: 'نام خریدار', labelEn: 'Buyer Name', type: 'text', required: true },
            { name: 'buyerPhone', label: 'تلفن خریدار', labelEn: 'Buyer Phone', type: 'tel', required: false }
        ],
        hasItems: true
    },
    card: {
        title: '💳 کارت ویزیت', titleEn: '💳 Business Card',
        fields: [
            { name: 'name', label: 'نام', labelEn: 'Name', type: 'text', required: true },
            { name: 'title', label: 'سمت', labelEn: 'Title', type: 'text', required: true },
            { name: 'company', label: 'نام شرکت', labelEn: 'Company', type: 'text', required: false },
            { name: 'phone', label: 'تلفن', labelEn: 'Phone', type: 'tel', required: true },
            { name: 'email', label: 'ایمیل', labelEn: 'Email', type: 'email', required: false },
            { name: 'website', label: 'وب‌سایت', labelEn: 'Website', type: 'url', required: false },
            { name: 'address', label: 'آدرس', labelEn: 'Address', type: 'text', required: false }
        ],
        hasPhoto: true
    },
    certificate: {
        title: '🎓 گواهی / لوح تقدیر', titleEn: '🎓 Certificate',
        fields: [
            { name: 'recipientName', label: 'نام دریافت‌کننده', labelEn: 'Recipient Name', type: 'text', required: true },
            { name: 'title', label: 'عنوان گواهی', labelEn: 'Certificate Title', type: 'text', required: true },
            { name: 'description', label: 'متن گواهی', labelEn: 'Description', type: 'textarea', required: true },
            { name: 'issuerName', label: 'نام صادرکننده', labelEn: 'Issuer Name', type: 'text', required: true },
            { name: 'issuerTitle', label: 'سمت صادرکننده', labelEn: 'Issuer Title', type: 'text', required: false },
            { name: 'date', label: 'تاریخ', labelEn: 'Date', type: 'date', required: true },
            { name: 'certificateNumber', label: 'شماره گواهی', labelEn: 'Certificate Number', type: 'text', required: false }
        ]
    },
    form: {
        title: '📋 فرم اداری', titleEn: '📋 Admin Form',
        fields: [
            { name: 'formTitle', label: 'عنوان فرم', labelEn: 'Form Title', type: 'text', required: true },
            { name: 'formNumber', label: 'شماره فرم', labelEn: 'Form Number', type: 'text', required: false },
            { name: 'date', label: 'تاریخ', labelEn: 'Date', type: 'date', required: true },
            { name: 'applicantName', label: 'نام متقاضی', labelEn: 'Applicant Name', type: 'text', required: true },
            { name: 'applicantId', label: 'کد ملی', labelEn: 'National ID', type: 'text', required: false },
            { name: 'department', label: 'واحد سازمانی', labelEn: 'Department', type: 'text', required: false },
            { name: 'subject', label: 'موضوع', labelEn: 'Subject', type: 'text', required: true },
            { name: 'content', label: 'متن درخواست', labelEn: 'Content', type: 'textarea', required: true },
            { name: 'signature', label: 'نام امضاکننده', labelEn: 'Signature', type: 'text', required: false }
        ]
    }
};

function openTemplate(templateName) {
    currentTemplate = templateName;
    const template = templates[templateName];
    document.getElementById('templatesList').style.display = 'none';
    document.getElementById('templateForm').style.display = 'block';
    const templateLang = document.getElementById('templateLang').value;
    document.getElementById('formTitle').textContent = templateLang === 'fa' ? template.title : template.titleEn;
    const photoGroup = document.getElementById('photoUploadGroup');
    photoGroup.style.display = template.hasPhoto ? 'block' : 'none';
    const formFields = document.getElementById('formFields');
    formFields.innerHTML = '';
    template.fields.forEach(field => {
        const group = document.createElement('div');
        group.className = 'form-group';
        const label = document.createElement('label');
        const labelText = templateLang === 'fa' ? field.label : field.labelEn;
        label.textContent = labelText + (field.required ? ' *' : '');
        group.appendChild(label);
        let input;
        if (field.type === 'textarea') {
            input = document.createElement('textarea');
        } else {
            input = document.createElement('input');
            input.type = field.type;
        }
        input.id = `field_${field.name}`;
        if (field.required) input.required = true;
        group.appendChild(input);
        formFields.appendChild(group);
    });
    if (template.hasItems) {
        invoiceItems = [{ name: '', qty: 1, price: 0 }];
        const itemsSection = document.createElement('div');
        itemsSection.className = 'form-group';
        const isFa = templateLang === 'fa';
        itemsSection.innerHTML = `
            <label>📦 ${isFa ? 'آیتم‌های فاکتور' : 'Invoice Items'}</label>
            <table class="items-table">
                <thead><tr>
                    <th>${isFa ? 'شرح' : 'Item'}</th>
                    <th>${isFa ? 'تعداد' : 'Qty'}</th>
                    <th>${isFa ? 'قیمت' : 'Price'}</th>
                    <th>✕</th>
                </tr></thead>
                <tbody id="invoiceItemsBody"></tbody>
            </table>
            <button class="btn-add-item" onclick="addInvoiceItem()">➕ ${isFa ? 'افزودن' : 'Add'}</button>
        `;
        formFields.appendChild(itemsSection);
        renderInvoiceItems();
    }
    useDefaultPhoto();
}

function updateFormLabels() {
    if (currentTemplate) {
        const templateLang = document.getElementById('templateLang').value;
        const template = templates[currentTemplate];
        document.getElementById('formTitle').textContent = templateLang === 'fa' ? template.title : template.titleEn;
        template.fields.forEach(field => {
            const input = document.getElementById(`field_${field.name}`);
            if (input) {
                const label = input.previousElementSibling;
                if (label) {
                    const labelText = templateLang === 'fa' ? field.label : field.labelEn;
                    label.textContent = labelText + (field.required ? ' *' : '');
                }
            }
        });
        const tbody = document.getElementById('invoiceItemsBody');
        if (tbody) renderInvoiceItems();
    }
}

function backToTemplates() {
    document.getElementById('templatesList').style.display = 'block';
    document.getElementById('templateForm').style.display = 'none';
    currentTemplate = null;
    profilePhoto = null;
    backgroundImage = null;
    document.getElementById('photoPreview').style.backgroundImage = '';
    document.getElementById('bgPreview').style.backgroundImage = '';
}

document.getElementById('primaryColor').addEventListener('input', (e) => {
    document.getElementById('colorValue').textContent = e.target.value;
});

document.getElementById('bgColor').addEventListener('input', (e) => {
    backgroundColor = e.target.value;
    document.getElementById('bgColorValue').textContent = e.target.value;
});

document.getElementById('bgImageInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            backgroundImage = event.target.result;
            document.getElementById('bgPreview').style.backgroundImage = `url(${backgroundImage})`;
        };
        reader.readAsDataURL(file);
    }
});

function clearBgImage() {
    backgroundImage = null;
    document.getElementById('bgPreview').style.backgroundImage = '';
    document.getElementById('bgImageInput').value = '';
}

document.getElementById('photoInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            profilePhoto = event.target.result;
            document.getElementById('photoPreview').style.backgroundImage = `url(${profilePhoto})`;
        };
        reader.readAsDataURL(file);
    }
});

function useDefaultPhoto() {
    const gender = document.getElementById('genderSelect').value;
    profilePhoto = defaultPhotos[gender];
    document.getElementById('photoPreview').style.backgroundImage = `url(${profilePhoto})`;
}

function addInvoiceItem() {
    invoiceItems.push({ name: '', qty: 1, price: 0 });
    renderInvoiceItems();
}

function removeInvoiceItem(index) {
    invoiceItems.splice(index, 1);
    renderInvoiceItems();
}

function renderInvoiceItems() {
    const tbody = document.getElementById('invoiceItemsBody');
    if (!tbody) return;
    const templateLang = document.getElementById('templateLang').value;
    const isFa = templateLang === 'fa';
    tbody.innerHTML = invoiceItems.map((item, index) => `
        <tr>
            <td><input type="text" value="${item.name}" onchange="updateInvoiceItem(${index}, 'name', this.value)" placeholder="${isFa ? 'نام کالا' : 'Item name'}"></td>
            <td><input type="number" value="${item.qty}" min="1" onchange="updateInvoiceItem(${index}, 'qty', this.value)"></td>
            <td><input type="number" value="${item.price}" min="0" onchange="updateInvoiceItem(${index}, 'price', this.value)"></td>
            <td><button class="btn-remove-item" onclick="removeInvoiceItem(${index})">✕</button></td>
        </tr>
    `).join('');
}

function updateInvoiceItem(index, field, value) {
    invoiceItems[index][field] = field === 'name' ? value : parseFloat(value) || 0;
}

function getFormattedDate(dateStr) {
    if (!dateStr) return '';
    const dateType = document.getElementById('dateType').value;
    if (dateType === 'shamsi') {
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            const gy = d.getFullYear();
            const gm = d.getMonth() + 1;
            const gd = d.getDate();
            const j = jalaali.toJalaali(gy, gm, gd);
            const jy = j.jy;
            const jm = String(j.jm).padStart(2, '0');
            const jd = String(j.jd).padStart(2, '0');
            return `${jy}/${jm}/${jd}`;
        } catch (e) {
            return dateStr;
        }
    }
    return dateStr;
}

async function generateTemplatePDF() {
    if (!currentTemplate) return;
    const template = templates[currentTemplate];
    const data = {};
    const templateLang = document.getElementById('templateLang').value;
    const primaryColor = document.getElementById('primaryColor').value;
    for (const field of template.fields) {
        const input = document.getElementById(`field_${field.name}`);
        if (field.required && !input.value.trim()) {
            alert(`${t('fillRequired')} "${field.label}" ${t('fillRequiredEnd')}`);
            input.focus();
            return;
        }
        data[field.name] = input.value.trim();
    }
    if (template.hasItems) {
        data.items = invoiceItems.filter(item => item.name.trim() !== '');
        if (data.items.length === 0) {
            alert(t('addAtLeastOneItem'));
            return;
        }
    }
    if (template.fields.find(f => f.name === 'date')) data.date = getFormattedDate(data.date);
    try {
        const htmlContent = getTemplateHTML(currentTemplate, data, templateLang, primaryColor);
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.top = '0';
        container.style.zIndex = '-1';
        container.innerHTML = htmlContent;
        document.body.appendChild(container);
        await document.fonts.ready;
        await new Promise(resolve => setTimeout(resolve, 500));
        const canvas = await html2canvas(container, {
            scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#ffffff', logging: false
        });
        document.body.removeChild(container);
        const { jsPDF } = window.jspdf;
        const imgData = canvas.toDataURL('image/png');
        let pdf;
        if (currentTemplate === 'card') {
            pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [90, 50], compress: true });
            pdf.addImage(imgData, 'PNG', 0, 0, 90, 50);
        } else if (currentTemplate === 'certificate') {
            pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
            pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);
        } else {
            pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
            const imgWidth = 210;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        }
        const blob = pdf.output('blob');
        const fileName = `${currentTemplate}_${Date.now()}.pdf`;
        lastGeneratedBlob = blob;
        generatedPdfName = fileName;
        await downloadFile(blob, fileName);
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        addToHistory(currentTemplate, (blob.size / (1024 * 1024)).toFixed(2), 1);
    } catch (error) {
        console.error('Error:', error);
        alert(t('pdfError') + ' ' + error.message);
    }
}

function getTemplateHTML(templateName, data, lang, primaryColor) {
    const isFa = lang === 'fa';
    const dir = isFa ? 'rtl' : 'ltr';
    const fontFamily = "'Vazirmatn', Tahoma, Arial, sans-serif";
    const defaultBg = `background: linear-gradient(135deg, ${backgroundColor} 0%, #ffffff 100%);`;
    const bgStyle = backgroundImage ?
        `background-image: url('${backgroundImage}'); background-size: cover; background-position: center;` :
        defaultBg;
    let photoHTML = '';
    if (profilePhoto && (templateName === 'resume' || templateName === 'card')) {
        photoHTML = `<img src="${profilePhoto}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">`;
    }
    const cardStyle = 'background: rgba(255,255,255,0.95); padding: 20px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);';
    const textDark = 'color: #2c3e50;';
    switch (templateName) {
        case 'resume':
            return `<div style="direction: ${dir}; font-family: ${fontFamily}; padding: 40px; ${bgStyle} min-height: 1100px; box-sizing: border-box;">
                <div style="background-color: ${primaryColor}; color: white; padding: 30px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                    <div style="flex: 1;"><h1 style="font-size: 32px; margin: 0 0 10px 0;">${data.fullName}</h1>
                    <h2 style="font-size: 20px; margin: 0; opacity: 0.95;">${data.jobTitle}</h2></div>${photoHTML}
                </div>
                <div style="margin-bottom: 25px; ${cardStyle}"><h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'اطلاعات تماس' : 'Contact Info'}</h3>
                <p style="margin: 8px 0; ${textDark}">📧 ${data.email}</p><p style="margin: 8px 0; ${textDark}">📱 ${data.phone}</p>
                ${data.address ? `<p style="margin: 8px 0; ${textDark}">📍 ${data.address}</p>` : ''}</div>
                ${data.summary ? `<div style="margin-bottom: 25px; ${cardStyle}"><h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'درباره من' : 'About Me'}</h3><p style="line-height: 1.8; ${textDark}">${data.summary.replace(/\n/g, '<br>')}</p></div>` : ''}
                ${data.experience ? `<div style="margin-bottom: 25px; ${cardStyle}"><h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'سوابق شغلی' : 'Experience'}</h3><p style="line-height: 1.8; ${textDark}">${data.experience.replace(/\n/g, '<br>')}</p></div>` : ''}
                ${data.education ? `<div style="margin-bottom: 25px; ${cardStyle}"><h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'تحصیلات' : 'Education'}</h3><p style="line-height: 1.8; ${textDark}">${data.education.replace(/\n/g, '<br>')}</p></div>` : ''}
                ${data.skills ? `<div style="margin-bottom: 25px; ${cardStyle}"><h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'مهارت‌ها' : 'Skills'}</h3><p style="line-height: 1.8; ${textDark}">${data.skills.replace(/\n/g, '<br>')}</p></div>` : ''}
            </div>`;
        case 'invoice':
            const total = data.items.reduce((sum, item) => sum + (item.qty * item.price), 0);
            return `<div style="direction: ${dir}; font-family: ${fontFamily}; padding: 40px; ${bgStyle} min-height: 1100px; box-sizing: border-box;">
                <div style="background-color: ${primaryColor}; color: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                    <h1 style="font-size: 36px; margin: 0;">${isFa ? 'فاکتور فروش' : 'INVOICE'}</h1>
                    <p style="font-size: 18px; margin: 10px 0 0 0;">${isFa ? 'شماره' : 'No'}: ${data.invoiceNumber}</p>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 30px; gap: 20px;">
                    <div style="flex: 1; ${cardStyle}"><h3 style="color: ${primaryColor}; margin-top: 0;">${isFa ? 'فروشنده' : 'Seller'}</h3>
                    <p style="margin: 5px 0; ${textDark}"><strong>${data.sellerName}</strong></p>
                    ${data.sellerPhone ? `<p style="margin: 5px 0; ${textDark}">📱 ${data.sellerPhone}</p>` : ''}</div>
                    <div style="flex: 1; ${cardStyle}"><h3 style="color: ${primaryColor}; margin-top: 0;">${isFa ? 'خریدار' : 'Buyer'}</h3>
                    <p style="margin: 5px 0; ${textDark}"><strong>${data.buyerName}</strong></p>
                    ${data.buyerPhone ? `<p style="margin: 5px 0; ${textDark}">📱 ${data.buyerPhone}</p>` : ''}</div>
                </div>
                <p style="font-size: 16px; margin-bottom: 20px; ${textDark}"><strong>${isFa ? 'تاریخ' : 'Date'}:</strong> ${data.date}</p>
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; background: rgba(255,255,255,0.95); border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <thead><tr style="background-color: ${primaryColor}; color: white;">
                        <th style="padding: 15px; text-align: ${isFa ? 'right' : 'left'};">${isFa ? 'شرح' : 'Item'}</th>
                        <th style="padding: 15px; text-align: center;">${isFa ? 'تعداد' : 'Qty'}</th>
                        <th style="padding: 15px; text-align: ${isFa ? 'left' : 'right'};">${isFa ? 'قیمت' : 'Price'}</th>
                        <th style="padding: 15px; text-align: ${isFa ? 'left' : 'right'};">${isFa ? 'جمع' : 'Total'}</th>
                    </tr></thead><tbody>
                    ${data.items.map((item, i) => {
                        const itemTotal = item.qty * item.price;
                        const bg = i % 2 === 0 ? '#f9f9f9' : '#ffffff';
                        return `<tr style="background-color: ${bg};">
                            <td style="padding: 12px; border-bottom: 1px solid #ddd; ${textDark}">${item.name}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center; ${textDark}">${item.qty}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: ${isFa ? 'left' : 'right'}; ${textDark}">${item.price.toLocaleString()}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: ${isFa ? 'left' : 'right'}; ${textDark}">${itemTotal.toLocaleString()}</td>
                        </tr>`;
                    }).join('')}
                    </tbody></table>
                <div style="background-color: ${primaryColor}; color: white; padding: 20px; border-radius: 10px; text-align: ${isFa ? 'left' : 'right'}; font-size: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                    <strong>${isFa ? 'جمع کل:' : 'Total:'} ${total.toLocaleString()} ${isFa ? 'تومان' : 'Toman'}</strong>
                </div></div>`;
        case 'card':
            return `<div style="direction: ${dir}; font-family: ${fontFamily}; width: 340px; height: 190px; ${bgStyle} border-radius: 15px; padding: 20px; display: flex; flex-direction: column; justify-content: space-between; color: white; box-shadow: 0 4px 15px rgba(0,0,0,0.2); box-sizing: border-box;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div><h2 style="font-size: 24px; margin: 0 0 5px 0; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">${data.name}</h2>
                    <p style="font-size: 14px; margin: 0; opacity: 0.95;">${data.title}</p>
                    ${data.company ? `<p style="font-size: 12px; margin: 5px 0 0 0; opacity: 0.85;">${data.company}</p>` : ''}</div>${photoHTML}
                </div>
                <div style="font-size: 11px; line-height: 1.6;">
                    <p style="margin: 3px 0;">📱 ${data.phone}</p>
                    ${data.email ? `<p style="margin: 3px 0;">📧 ${data.email}</p>` : ''}
                    ${data.website ? `<p style="margin: 3px 0;">🌐 ${data.website}</p>` : ''}
                    ${data.address ? `<p style="margin: 3px 0;">📍 ${data.address}</p>` : ''}
                </div></div>`;
        case 'certificate':
            return `<div style="direction: ${dir}; font-family: ${fontFamily}; padding: 60px; ${bgStyle} min-height: 800px; border: 8px double ${primaryColor}; position: relative; box-sizing: border-box;">
                <div style="border: 2px solid ${primaryColor}; padding: 40px; min-height: 700px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; background: rgba(255,255,255,0.9);">
                    <h1 style="color: ${primaryColor}; font-size: 48px; margin-bottom: 30px;">${data.title}</h1>
                    <p style="font-size: 20px; margin-bottom: 20px; ${textDark}">${isFa ? 'بدینوسیله گواهی می‌شود' : 'This is to certify that'}</p>
                    <h2 style="color: ${primaryColor}; font-size: 36px; margin: 20px 0; border-bottom: 2px solid ${primaryColor}; padding-bottom: 10px; display: inline-block;">${data.recipientName}</h2>
                    <p style="font-size: 18px; line-height: 1.8; max-width: 600px; margin: 30px auto; ${textDark}">${data.description.replace(/\n/g, '<br>')}</p>
                    <div style="margin-top: 50px; width: 100%; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div style="text-align: ${isFa ? 'right' : 'left'};">
                            <p style="font-size: 16px; margin: 5px 0; ${textDark}"><strong>${isFa ? 'تاریخ' : 'Date'}:</strong> ${data.date}</p>
                            ${data.certificateNumber ? `<p style="font-size: 14px; margin: 5px 0; ${textDark}">${isFa ? 'شماره' : 'No'}: ${data.certificateNumber}</p>` : ''}
                        </div>
                        <div style="text-align: center;">
                            <div style="border-top: 2px solid #333; padding-top: 10px; min-width: 150px;">
                                <p style="font-size: 16px; margin: 0; ${textDark}"><strong>${data.issuerName}</strong></p>
                                ${data.issuerTitle ? `<p style="font-size: 14px; margin: 5px 0 0 0; color: #666;">${data.issuerTitle}</p>` : ''}
                            </div>
                        </div>
                    </div>
                </div></div>`;
        case 'form':
            return `<div style="direction: ${dir}; font-family: ${fontFamily}; padding: 40px; ${bgStyle} min-height: 1100px; box-sizing: border-box;">
                <div style="background-color: ${primaryColor}; color: white; padding: 25px; border-radius: 10px; text-align: center; margin-bottom: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                    <h1 style="font-size: 28px; margin: 0;">${data.formTitle}</h1>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
                    ${data.formNumber ? `<p style="font-size: 16px; ${textDark}"><strong>${isFa ? 'شماره فرم' : 'Form No'}:</strong> ${data.formNumber}</p>` : '<div></div>'}
                    <p style="font-size: 16px; ${textDark}"><strong>${isFa ? 'تاریخ' : 'Date'}:</strong> ${data.date}</p>
                </div>
                <div style="${cardStyle} margin-bottom: 25px;">
                    <h3 style="color: ${primaryColor}; margin-top: 0; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px;">${isFa ? 'اطلاعات متقاضی' : 'Applicant Info'}</h3>
                    <p style="margin: 8px 0; ${textDark}"><strong>${isFa ? 'نام' : 'Name'}:</strong> ${data.applicantName}</p>
                    ${data.applicantId ? `<p style="margin: 8px 0; ${textDark}"><strong>${isFa ? 'کد ملی' : 'National ID'}:</strong> ${data.applicantId}</p>` : ''}
                    ${data.department ? `<p style="margin: 8px 0; ${textDark}"><strong>${isFa ? 'واحد سازمانی' : 'Department'}:</strong> ${data.department}</p>` : ''}
                </div>
                <div style="margin-bottom: 25px; ${cardStyle}">
                    <h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'موضوع' : 'Subject'}</h3>
                    <p style="font-size: 16px; margin-top: 10px; ${textDark}">${data.subject}</p>
                </div>
                <div style="margin-bottom: 25px; ${cardStyle}">
                    <h3 style="color: ${primaryColor}; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; margin-top: 0;">${isFa ? 'متن درخواست' : 'Content'}</h3>
                    <p style="line-height: 2; margin-top: 10px; font-size: 15px; ${textDark}">${data.content.replace(/\n/g, '<br>')}</p>
                </div>
                ${data.signature ? `<div style="margin-top: 50px; text-align: ${isFa ? 'left' : 'right'};">
                    <p style="font-size: 16px; ${textDark}"><strong>${isFa ? 'امضا' : 'Signature'}:</strong> ${data.signature}</p>
                    <div style="margin-top: 40px; border-top: 1px solid #333; display: inline-block; padding-top: 5px; min-width: 150px;">
                        <p style="margin: 0; font-size: 14px; color: #666;">${isFa ? 'مهر و امضا' : 'Stamp & Signature'}</p>
                    </div></div>` : ''}
            </div>`;
    }
}

const recordBtn = document.getElementById('recordBtn');
const voiceStatus = document.getElementById('voiceStatus');
const voiceText = document.getElementById('voiceText');
const voiceInterim = document.getElementById('voiceInterim');
const voiceResult = document.getElementById('voiceResult');
const voiceLang = document.getElementById('voiceLang');
const copyVoiceBtn = document.getElementById('copyVoiceBtn');
const shareVoiceBtn = document.getElementById('shareVoiceBtn');
const clearVoiceBtn = document.getElementById('clearVoiceBtn');

let recognition = null;
let isRecording = false;
let finalTranscript = '';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    if (recordBtn) {
        recordBtn.disabled = true;
        recordBtn.style.opacity = '0.5';
        voiceStatus.innerHTML = '<span style="color: var(--danger);">⚠️ مرورگر شما از تبدیل صدا پشتیبانی نمی‌کند.</span>';
    }
} else {
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
        isRecording = true;
        recordBtn.classList.add('recording');
        recordBtn.querySelector('.record-text').textContent = t('stopRecord');
        recordBtn.querySelector('.record-icon').textContent = '⏹️';
        voiceStatus.classList.add('active');
        voiceStatus.innerHTML = '<span>🔴 در حال ضبط... صحبت کنید</span>';
        voiceResult.style.display = 'block';
    };
    recognition.onend = () => {
        isRecording = false;
        recordBtn.classList.remove('recording');
        recordBtn.querySelector('.record-text').textContent = t('startRecord');
        recordBtn.querySelector('.record-icon').textContent = '🎤';
        voiceStatus.classList.remove('active');
        voiceStatus.innerHTML = '<span>' + t('readyToRecord') + '</span>';
        voiceInterim.textContent = '';
    };
    recognition.onerror = (event) => {
        let errorMsg = '';
        switch (event.error) {
            case 'no-speech': errorMsg = t('noSpeech'); break;
            case 'audio-capture': errorMsg = t('noMic'); break;
            case 'not-allowed': errorMsg = t('micDenied'); break;
            case 'network': errorMsg = t('networkError'); break;
            default: errorMsg = t('error') + ' ' + event.error;
        }
        voiceStatus.innerHTML = '<span style="color: var(--danger);">⚠️ ' + errorMsg + '</span>';
        if (isRecording) recognition.stop();
    };
    recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript + ' ';
            } else {
                interimTranscript += transcript;
            }
        }
        voiceText.textContent = finalTranscript.trim();
        voiceInterim.textContent = interimTranscript;
        voiceText.scrollTop = voiceText.scrollHeight;
    };
}

if (recordBtn) {
    recordBtn.addEventListener('click', () => {
        if (!recognition) { alert(t('notSupported')); return; }
        if (isRecording) {
            recognition.stop();
        } else {
            finalTranscript = voiceText.textContent.trim();
            recognition.lang = voiceLang.value;
            try { recognition.start(); } catch (e) {}
        }
    });
}

if (voiceLang) {
    voiceLang.addEventListener('change', () => {
        if (isRecording) {
            recognition.stop();
            setTimeout(() => {
                recognition.lang = voiceLang.value;
                recognition.start();
            }, 300);
        }
    });
}

if (copyVoiceBtn) {
    copyVoiceBtn.addEventListener('click', () => {
        const text = voiceText.textContent.trim();
        if (text) navigator.clipboard.writeText(text).then(() => alert(t('textCopied')));
    });
}

if (shareVoiceBtn) {
    shareVoiceBtn.addEventListener('click', () => {
        const text = voiceText.textContent.trim();
        if (text) shareText(text);
    });
}

if (clearVoiceBtn) {
    clearVoiceBtn.addEventListener('click', () => {
        if (confirm(t('sureDelete'))) {
            finalTranscript = '';
            voiceText.textContent = '';
            voiceInterim.textContent = '';
        }
    });
}

const textInput = document.getElementById('textInput');
const textFileName = document.getElementById('textFileName');
const textFontSize = document.getElementById('textFontSize');
const textColor = document.getElementById('textColor');
const textBgColor = document.getElementById('textBgColor');
const convertTextBtn = document.getElementById('convertTextBtn');
const textProgressContainer = document.getElementById('textProgressContainer');
const textProgressFill = document.getElementById('textProgressFill');
const textProgressText = document.getElementById('textProgressText');
const textResultSection = document.getElementById('textResultSection');
const textResultInfo = document.getElementById('textResultInfo');
const textDownloadBtn = document.getElementById('textDownloadBtn');
const textShareBtn = document.getElementById('textShareBtn');
const textResetBtn = document.getElementById('textResetBtn');

if (textColor) {
    textColor.addEventListener('input', (e) => {
        document.getElementById('textColorValue').textContent = e.target.value;
    });
}

if (textBgColor) {
    textBgColor.addEventListener('input', (e) => {
        document.getElementById('textBgColorValue').textContent = e.target.value;
    });
}

if (convertTextBtn) {
    convertTextBtn.addEventListener('click', async () => {
        const text = textInput.value.trim();
        if (!text) {
            alert(t('fillRequired') + ' "' + (t('enterText') || 'متن') + '" ' + t('fillRequiredEnd'));
            textInput.focus();
            return;
        }
        const fileName = textFileName.value.trim() || 'text-document';
        const fontSize = parseInt(textFontSize.value);
        const color = textColor.value;
        const bgColor = textBgColor.value;
        textProgressContainer.style.display = 'block';
        convertTextBtn.style.display = 'none';
        textResultSection.style.display = 'none';
        textProgressText.textContent = t('converting');
        textProgressFill.style.width = '50%';
        try {
            const isFa = currentLang === 'fa';
            const dir = isFa ? 'rtl' : 'ltr';
            const fontFamily = "'Vazirmatn', Tahoma, Arial, sans-serif";
            const htmlContent = `<div style="direction: ${dir}; font-family: ${fontFamily}; padding: 40px; background: ${bgColor}; min-height: 1100px; box-sizing: border-box;">
                <div style="background: rgba(255,255,255,0.5); padding: 30px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <div style="color: ${color}; font-size: ${fontSize}px; line-height: 2; white-space: pre-wrap; word-wrap: break-word;">${text.replace(/\n/g, '<br>')}</div>
                </div></div>`;
            const container = document.createElement('div');
            container.style.position = 'absolute';
            container.style.left = '-9999px';
            container.style.top = '0';
            container.style.zIndex = '-1';
            container.innerHTML = htmlContent;
            document.body.appendChild(container);
            await document.fonts.ready;
            await new Promise(resolve => setTimeout(resolve, 500));
            const canvas = await html2canvas(container, {
                scale: 2, useCORS: true, allowTaint: true, backgroundColor: bgColor, logging: false
            });
            document.body.removeChild(container);
            const { jsPDF } = window.jspdf;
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
            const imgWidth = 210;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            const pageHeight = 297;
            let heightLeft = imgHeight;
            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }
            textGeneratedPdfName = `${fileName}.pdf`;
            textGeneratedPdf = pdf.output('blob');
            const sizeMB = (textGeneratedPdf.size / (1024 * 1024)).toFixed(2);
            textResultInfo.textContent = `${t('pdfCreated')} - ${sizeMB} MB`;
            textProgressContainer.style.display = 'none';
            textResultSection.style.display = 'block';
            convertTextBtn.style.display = 'flex';
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            addToHistory(fileName, sizeMB, 1);
        } catch (error) {
            console.error('Error:', error);
            alert(t('pdfError') + ' ' + error.message);
            textProgressContainer.style.display = 'none';
            convertTextBtn.style.display = 'flex';
        }
    });
}

if (textDownloadBtn) {
    textDownloadBtn.addEventListener('click', () => {
        if (textGeneratedPdf) downloadFile(textGeneratedPdf, textGeneratedPdfName);
    });
}

if (textShareBtn) {
    textShareBtn.addEventListener('click', () => {
        if (textGeneratedPdf) shareFile(textGeneratedPdf, textGeneratedPdfName);
    });
}

if (textResetBtn) {
    textResetBtn.addEventListener('click', () => {
        textInput.value = '';
        textGeneratedPdf = null;
        textGeneratedPdfName = '';
        textFileName.value = 'text-document';
        textResultSection.style.display = 'none';
    });
}

// ===== راه‌اندازی اولیه =====
updateUI();
updateTranslations();
initAuth();
initBackButton();
updateBackButton();