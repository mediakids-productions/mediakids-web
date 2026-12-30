/**
 * MediaKids Academy - Auto Cache Busting System
 * 
 * This system automatically adds timestamps to CSS/JS files to prevent caching issues.
 * 
 * HOW IT WORKS:
 * 1. Each HTML page loads version.js with a dynamic timestamp (Date.now())
 *    Example: <script>document.write('<script src="js/version.js?v=' + Date.now() + '"><\/script>');</script>
 * 2. This ensures version.js is never cached and always loads fresh
 * 3. version.js then updates all other CSS/JS files with BUILD_VERSION
 * 
 * BEFORE PUBLISHING CSS/JS CHANGES:
 * Update BUILD_VERSION inside the task branch/PR.
 * Main Mac helper: .agent/scripts/bump_version.py
 * Windows helper: .\update-version.ps1
 * 
 * ADDING NEW PAGES:
 * Use the dynamic loader pattern in new HTML pages:
 * <script>document.write('<script src="[path]/js/version.js?v=' + Date.now() + '"><\/script>');</script>
 */

(function () {
    'use strict';

    // Build timestamp - update this when deploying new versions
    // Format: YYYYMMDDHHMM (Year-Month-Day-Hour-Minute)
    // Use .agent/scripts/bump_version.py or update-version.ps1 to update automatically
    const BUILD_VERSION = '202612310535';

    // Export for reference
    window.SITE_VERSION = BUILD_VERSION;

    // Set to false and bump BUILD_VERSION to return every page to classic mode.
    const WINTER_2027 = true;
    if (WINTER_2027 && !document.querySelector('script[src^="/__winter/"]')) {
        const loadWinter = () => {
            const style = document.createElement('link');
            style.rel = 'stylesheet';
            style.href = '/assets/winter-2027/winter.css?v=' + BUILD_VERSION;
            style.onload = () => {
                import('/assets/winter-2027/winter.js?v=' + BUILD_VERSION)
                    .catch(() => console.warn('Winter decorations unavailable.'));
            };
            document.head.append(style);
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', loadWinter, { once: true });
        } else {
            loadWinter();
        }
    }

    // Standalone pages do not use the shared stylesheet or script versioning.
    if (document.currentScript?.hasAttribute('data-seasonal-only')) return;

    // Function to update all stylesheet and script links with cache-busting parameter
    function applyCacheBusting() {
        // Update stylesheets
        document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
            const href = link.getAttribute('href');
            if (href && (href.includes('style.css') || href.includes('.css')) && !href.includes('cdn') && !href.includes('unpkg') && !href.includes('googleapis') && !href.includes('cdnjs')) {
                const newHref = updateVersionParam(href, BUILD_VERSION);
                if (newHref !== href) {
                    link.setAttribute('href', newHref);
                }
            }
        });

        // Update scripts
        document.querySelectorAll('script[src]').forEach(script => {
            const src = script.getAttribute('src');
            if (src && (src.includes('script.js') || src.includes('components.js') || src.includes('version.js')) && !src.includes('cdn') && !src.includes('unpkg')) {
                const newSrc = updateVersionParam(src, BUILD_VERSION);
                if (newSrc !== src) {
                    script.setAttribute('src', newSrc);
                }
            }
        });
    }

    // Helper function to update or add version parameter
    function updateVersionParam(url, version) {
        const urlObj = new URL(url, window.location.href);
        urlObj.searchParams.set('v', version);

        // Return relative path if original was relative
        if (!url.startsWith('http') && !url.startsWith('//')) {
            return url.split('?')[0] + '?' + urlObj.searchParams.toString();
        }
        return urlObj.href;
    }

    // Run on DOM ready (for dynamically loaded content)
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyCacheBusting);
    } else {
        applyCacheBusting();
    }
})();
