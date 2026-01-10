# Deployment Guide for Constelli Signals

This guide will help you deploy the Constelli Signals application to various hosting platforms.

## Important: SPA Routing Configuration

This application uses React Router for client-side routing. To ensure all routes work properly after deployment, your web server must be configured to serve `index.html` for all routes (except for static files).

## Deployment Instructions by Platform

### 1. Apache Server (.htaccess)

The `.htaccess` file is already included in the build. Simply:
1. Upload the contents of the `dist` folder to your web server
2. Ensure `mod_rewrite` is enabled on your Apache server
3. The `.htaccess` file will automatically handle routing

### 2. IIS Server (web.config)

The `web.config` file is already included in the build. Simply:
1. Upload the contents of the `dist` folder to your IIS server
2. Ensure URL Rewrite module is installed on IIS
3. The `web.config` file will automatically handle routing

### 3. NGINX Server

1. Upload the contents of the `dist` folder to your server
2. Update your NGINX configuration file with the settings from `nginx.conf.example`
3. Reload NGINX: `sudo nginx -s reload`

### 4. Netlify / Cloudflare Pages

The `_redirects` file is already included in the build. Simply:
1. Upload the `dist` folder or connect your Git repository
2. The `_redirects` file will automatically handle routing

### 5. Vercel

The `vercel.json` file is already included in the build. Simply:
1. Upload the `dist` folder or connect your Git repository
2. The `vercel.json` file will automatically handle routing

## Troubleshooting

### Getting 404 errors on page refresh?

This means your server is not properly configured to handle SPA routing. Make sure:
1. The appropriate configuration file (`.htaccess`, `web.config`, etc.) is present in your deployment
2. Your server has the necessary modules enabled (mod_rewrite for Apache, URL Rewrite for IIS)
3. Your NGINX configuration includes the `try_files` directive

### API calls not working?

Check that:
1. CORS is properly configured on your API server
2. The API base URL in `src/config/api.ts` is correct
3. Your server allows the necessary HTTP methods (GET, POST, PUT, DELETE)

## Build Commands

- **Production Build**: `npm run build`
- **Development Build**: `npm run build:dev`
- **Preview**: `npm run preview`

## Post-Deployment Checklist

- [ ] All pages load correctly
- [ ] Page refresh works on all routes
- [ ] API calls work properly
- [ ] HTTPS is enabled (recommended)
- [ ] CORS headers are set correctly
- [ ] Static assets are cached properly
- [ ] Application loads on mobile devices

## Support

For issues related to deployment, please check:
1. Browser console for errors
2. Network tab for failed requests
3. Server logs for configuration issues

