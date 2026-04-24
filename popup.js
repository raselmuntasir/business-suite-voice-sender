const toggle = document.getElementById('toggleService');
const statusText = document.getElementById('status');

// আগের স্টেট লোড করা
chrome.storage.local.get('hadiyaEnabled', (data) => {
    toggle.checked = data.hadiyaEnabled !== false;
    statusText.innerText = toggle.checked ? "Status: On" : "Status: Off";
});

toggle.addEventListener('change', () => {
    const isEnabled = toggle.checked;
    statusText.innerText = isEnabled ? "Status: On" : "Status: Off";
    chrome.storage.local.set({ hadiyaEnabled: isEnabled });

    // পেজ রিফ্রেশ করার জন্য সিগন্যাল পাঠানো
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.reload(tabs[0].id);
    });
});