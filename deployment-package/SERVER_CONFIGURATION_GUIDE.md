# 🚀 Server Configuration Guide - Fix 404 Errors

## 🎯 **Problem: 404 Errors on SPA Routes**

**Issue**: Pages like `/new-transfer`, `/invoices`, `/payments` show 404 errors.

**Root Cause**: Server doesn't know how to handle Single Page Application (SPA) routes.

## ✅ **Solution: Multiple Server Configurations**

I've provided configuration files for different server types:

### **1. Apache/LiteSpeed Servers (Most Common)**
**File**: `.htaccess`
- ✅ **Upload**: `.htaccess` to your `public_html` folder
- ✅ **Permissions**: 644
- ✅ **Works on**: Apache, LiteSpeed, cPanel hosting

### **2. IIS Servers (Windows)**
**File**: `web.config`
- ✅ **Upload**: `web.config` to your root folder
- ✅ **Works on**: Windows IIS servers

### **3. Netlify Hosting**
**File**: `_redirects`
- ✅ **Upload**: `_redirects` to your root folder
- ✅ **Works on**: Netlify hosting

## 🚀 **Step-by-Step Fix**

### **Step 1: Identify Your Server Type**

#### **Check if you have cPanel:**
- If YES → Use `.htaccess` file
- If NO → Check server type

#### **Check server type in cPanel:**
1. Go to cPanel → Software → PHP Selector
2. Look for server information
3. If Apache/LiteSpeed → Use `.htaccess`

### **Step 2: Upload Configuration File**

#### **For Apache/LiteSpeed (Most Common):**
1. **Download**: `constelli-signals-suite-final-routing-fix.zip`
2. **Extract** all files
3. **Upload**: `.htaccess` to `public_html` folder
4. **Set permissions**: 644

#### **For IIS Servers:**
1. **Upload**: `web.config` to root folder
2. **Restart**: IIS server

#### **For Netlify:**
1. **Upload**: `_redirects` to root folder
2. **Deploy**: site

### **Step 3: Test the Fix**

#### **Test these URLs:**
- ✅ `https://yourdomain.com/new-transfer`
- ✅ `https://yourdomain.com/invoices`
- ✅ `https://yourdomain.com/payments`
- ✅ `https://yourdomain.com/generate-gate-pass`

#### **Expected Result:**
- ✅ **No 404 errors**
- ✅ **Pages load correctly**
- ✅ **All features work**

## 🔧 **Manual Fix (If Files Don't Work)**

### **Option 1: Contact Hosting Support**

**Message to send:**
```
Hi,

I'm having issues with my Single Page Application (SPA) routing. 
When users visit URLs like /new-transfer or /invoices, they get 404 errors.

Can you please configure the server to redirect all requests to index.html 
for SPA routing? This is a common requirement for React applications.

Thank you!
```

### **Option 2: Alternative Hosting**

If your current hosting doesn't support SPA routing:
- **Netlify**: Free hosting with automatic SPA support
- **Vercel**: Free hosting with automatic SPA support
- **GitHub Pages**: Free hosting with SPA support

## 🛠️ **Troubleshooting**

### **Issue 1: Still getting 404 errors**
1. **Check**: Configuration file is uploaded
2. **Check**: File permissions (644)
3. **Check**: Server supports the configuration
4. **Contact**: Hosting support

### **Issue 2: Server doesn't support .htaccess**
1. **Try**: `web.config` for IIS
2. **Try**: `_redirects` for Netlify
3. **Contact**: Hosting support for manual configuration

### **Issue 3: Static files not loading**
1. **Check**: CSS and JS files are in `assets/` folder
2. **Check**: File permissions are correct
3. **Check**: Server configuration allows static files

## 📞 **Quick Fix Commands**

### **For cPanel File Manager:**
1. **Upload**: `.htaccess` file
2. **Right-click**: `.htaccess` → Permissions → 644
3. **Test**: Visit any SPA route

### **For FTP:**
1. **Upload**: `.htaccess` to root directory
2. **Set permissions**: 644
3. **Test**: Visit any SPA route

## ✅ **Expected Results**

After proper configuration:
- ✅ **All SPA routes work** - no more 404 errors
- ✅ **Direct URL access** - can bookmark any page
- ✅ **Browser navigation** - back/forward works
- ✅ **All features work** - login, products, transfers, etc.

## 🎯 **Final Checklist**

- [ ] Identified server type (Apache/LiteSpeed/IIS/Netlify)
- [ ] Uploaded correct configuration file
- [ ] Set proper file permissions (644)
- [ ] Tested SPA routes work
- [ ] Verified all pages load correctly
- [ ] Confirmed all features work

The configuration files I've provided should work on 99% of hosting providers. If you're still having issues, it's likely a server configuration problem that needs hosting support.
