// ==UserScript==
// @name         IQ🟣Tweaks
// @version      0.27.4
// @author       mini
// @homepage     https://github.com/miniGiovanni/IQ--Tweaks
// @supportURL   https://github.com/miniGiovanni/IQ--Tweaks
// @downloadURL  https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/IQ%F0%9F%9F%A3Tweaks.user.js
// @updateURL    https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/IQ%F0%9F%9F%A3Tweaks.user.js
// @copyright    WTFPL license, 2026.
// @namespace    http://tampermonkey.net/
// @description  Minor tweaks to informatique.nl, such as adding a manual apply filters button, making stock status icons consistent and more.
// @match        https://*.informatique.nl/*
// @match        http://*.informatique.nl/*
// @match        https://informatique.nl/*
// @match        http://informatique.nl/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @icon         https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/favicon.ico
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    // --- Configuration and Global State ---
    const SCRIPT_PREFIX = 'IQTweak_';
    const SETTINGS_KEY = SCRIPT_PREFIX + 'settings';
    const VERSION_NUMBER = "0.27.4"; // Keep in sync with @version above

    // --- Early logo swap (runs at document-start to prevent flicker) ---
    // Read the saved setting directly from storage before the DOM exists, then watch
    // for the logo element to appear and swap its src immediately — before first paint.
    (function earlyLogoSwap() {
        const SETTINGS_KEY = 'IQTweak_settings';
        const SPECIAL_LOGO_URL = 'https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/informatique-logo-pride.svg';

        let enabled = false;
        try {
            // GM_getValue returns a plain object (Tampermonkey stores/restores it directly).
            // Do NOT JSON.parse — the value is already an object, not a JSON string.
            // saveSettings() stores bare booleans, so the shape is { enableSpecialLogo: true/false, ... }.
            const saved = GM_getValue(SETTINGS_KEY);
            if (saved && typeof saved === 'object') {
                enabled = !!saved.enableSpecialLogo;
            }
        } catch (e) { /* no saved setting yet — leave disabled */ }

        if (!enabled) return;

        // Watch for the logo element and swap it the moment it's inserted into the DOM
        const observer = new MutationObserver(() => {
            const logo = document.querySelector('.informatique-logo');
            if (logo) {
                logo.src = SPECIAL_LOGO_URL;
                observer.disconnect();
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    })();

    (function earlyDarkMode() {

        const SETTINGS_KEY = 'IQTweak_settings';

        try {

            const settings = GM_getValue(SETTINGS_KEY, {});

            if (!settings.enableDarkMode) {
                return;
            }

            document.documentElement.style.backgroundColor =
            '#05070a';

            const style = document.createElement('style');

            style.textContent = `
            html,
            body,
            .bg-white,
            .container,
            .container-fluid {

                background: #05070a !important;
                color: #e5e7eb !important;
            }
            `;

            document.documentElement.appendChild(style);

        } catch (e) {
            console.error('earlyDarkMode failed', e);
        }

    })();

    // These features can be turned on/off by the user in the control panel, and the settings will be saved locally.
    // Most features are true (turned on) by default, but some features are optional and thus false (turned off) by default.
    const defaultSettings = {
        enableSpecialLogo: { value: false, title: "Speciaal logo", description: "Geeft het Informatique logo een speciale look!" },
        enableFilterApplyButton: { value: true, title: "Filter toepassen knop", description: "Voorkomt automatisch verversen van de pagina en voegt een handmatige 'Filters toepassen' knop toe." },
        enableFilterApplyButtonAnimation: { value: true, title: "Animatie voor filterknop", description: "De 'Filters toepassen' knop krijgt een animatie als er een filter is gewijzigd." },
        enableArticleNumberToMorePlaces: { value: true, title: "Artikelnr. op hoofdpagina", description: "Voegt het artikelnummer toe naast de prijs op de hoofdpagina." },
        enableStockInformationIconFix: { value: true, title: "Voorraadstatus icoon fix", description: "Maakt de iconen voor voorraadstatus (leverancier/onbekend) overal op de site consistent." },
        enableContentFeatures: { value: false, title: "Extra content functies", description: "Voegt aantal content functies toe; content groep bij elke categorie, filter ID bij elke filter, en snelle kopieer functie." },
        enableEanTweakersSearch: { value: false, title: "EAN Tweakers zoeken", description: "Voegt een klikbaar Tweakers-icoontje toe naast de EAN-code op een productpagina, waarmee je direct kunt zoeken op Tweakers." },
        enableFunFeatures: { value: true, title: "Grappige functies", description: "Gewoon wat leuke easter eggs." },
        enableSpecsConfetti: { value: false, title: "🤓 Confetti bij Specificaties", description: "Laat een paar 🤓 emojis exploderen als je op het Specificaties tabblad klikt." },
        enableKeyboardShortcuts: { value: true, title: "Sneltoetsen", description: "Sneltoetsen op productpagina's: S = Specificaties, A = Informatie, W = terug naar categorie, Z+klik = Selecteer alle filters eronder." },
        enableDarkMode: {
             value: false,
         title: "🌙 Dark Mode",
         description: "Donkere modus voor Informatique."
        },
        defaultSort: {
             type: 'select',
         value: 'pop',
         title: "Standaard sortering",
         description: "De standaard sorteervolgorde op categoriepagina's, als de gebruiker nog geen keuze heeft gemaakt.",
         options: [
             { label: 'Populariteit',        value: 'pop'   },
         { label: 'Prijs (oplopend)',     value: 'pasc'  },
         { label: 'Prijs (aflopend)',     value: 'pdesc' },
         { label: 'Merk (oplopend)',      value: 'vasc'  },
         { label: 'Merk (aflopend)',      value: 'vdesc' },
         ],
        },
        defaultAvailability: {
             type: 'select',
         value: 'ss2',
         title: "Standaard beschikbaarheid",
         description: "De standaard beschikbaarheidsfilter op categoriepagina's, als de gebruiker nog geen keuze heeft gemaakt.",
         options: [
             { label: 'Alles',             value: 'ss0' },
         { label: 'Snel leverbaar',    value: 'ss2' },
         { label: 'Direct leverbaar',  value: 'ss1' },
         ],
        },
        enableSliderFilters: {
             value: false,
         title: "Slider filters",
         description: "Vervangt geselecteerde numerieke filters door een min/max slider."
        },
        enablePricePerCapacity: {
            value: false,
            title: "Prijs per GB/TB",
            description: "Toont de prijs per GB of TB voor ondersteunde opslagproducten."
        },
        enableExperimentalFeatures: { value: false, title: "Experimentele functies", description: "Schakel experimentele functies in. Er zijn momenteel geen experimentele functies actief." },
    };

    // This will hold the loaded settings. It's populated by loadSettings().
    let currentSettings = {};

    // Linking a feature to a certain function, which apply (or remove) the feature.
    const featureApplicationMap = {
        enableSpecialLogo: specialLogo,
        enableFilterApplyButton: filterFix,
        enableFilterApplyButtonAnimation: applyFilterApplyButtonAnimation,
        enableArticleNumberToMorePlaces: articleNumberAddition,
        enableStockInformationIconFix: stockInformationIconFix,
        enableContentFeatures: contentFeatures,
        enableEanTweakersSearch: eanTweakersSearch,
        enableFunFeatures: funFeatures,
        enableSpecsConfetti: specsConfetti,
        enableKeyboardShortcuts: keyboardShortcuts,
        defaultSort: categoryLinkDefaults,
        defaultAvailability: categoryLinkDefaults,
        enableDarkMode: darkMode,
        enableExperimentalFeatures: experimentalFeatures,
        enableSliderFilters: sliderFilters,
        enablePricePerCapacity: pricePerCapacity,
    };

    // Map to store references to dynamically created event listeners for cleanup.
    const formInputListeners = new Map();

    // Which filters get a slider
    const SLIDER_FILTERS = [
        1118, // Refresh Rate (monitors, G082)
        57, // Formaat Scherm (max.) (monitors, G082)
        323, // Schermgrootte (laptops, G05)
        312, // Geheugen (laptops, G05)
        321, // SSD Grootte (laptops, G05)
        1437, // Maximum grafische kaart lengte (cases, G004)
        18, // Aantal 3,5" bays (HDD/intern) (G004)
        15, // Aantal 5,25" bays (G004)
        19, // Aantal 2,5" bays (G004)
        565, // Vermogen (G171)
        578, // Aantal SATA connector (G171)
        940, // M.2 Sloten (G889, G801)
        925, // Aantal SATA 3 connectors (G889, G801)
        21, // Hoogte (G014)
        820, // Geheugen Hoeveelheid (G166, G188)
        22, // Diepte (G188)
        112, // Capaciteit (G559, SSD)
        113, // Capaciteit (G028, 2.5 HDD)
        145, // Capaciteit (G026, 3.5 HDD)
        672, // Totale capciteit (G906, G725)
        605, // Kloksnelheid (G906, G725, G522)
        664, // Cas latency (G906, G725, G522)
        154, // Opslagcapaciteit (G029, G740)
        127, // Opslagcapaciteit (G022)
        113, // Capaciteit (G229, G452)
        2221, // Aantal Switching RJ45 poorten (G087)
        297, // Lengte (G092, G044, G612, G650)
        666, // Aantal processorkernen (G611, G021)
    ];

    const PRICE_PER_CAPACITY_GROUPS = [
        559,    // SSD internal
        26,     // HDD 3.5"
        28,     // HDD 2.5"
        906,    // DDR5
        725,    // DDR4
        522,    // DDR3
        229,    // SD
        452,    // MicroSD
        22,     // USB Sticks
        29,     // HDD external
        740,    // SSD external
    ];

    // --- Script Entry Point ---
    // Run the initializer function once the DOM is ready.
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    /**
     * Injects the IQ🟣Tweaks banner as comment nodes at the top of <html>,
     * visible in the Elements panel. Runs once from initialize() — never from funFeatures.
     */
    function injectElementsBanner() {
        if (document.documentElement.dataset.iqTweaksSrcEgg) return; // already injected
        document.documentElement.dataset.iqTweaksSrcEgg = '1';
        const border =
        ' ░▒▓█▓▒░░▒▓█▓▒░' +
        String.fromCodePoint(
            127987,
            65039,
            8205,
            9895,
            65039
        ) +
        '░▒▓█▓▒░░▒▓█▓▒░ ';
 const bannerLines = [
     ' ',
 border,
 ' ',
 ` █  IQ🟣Tweaks ${VERSION_NUMBER}`,
 ' █  Wat doe jij hier? 👀',
 ' █  by mini · Hop On LLC',
 ' █  WTFPL license, 2026.',
 ' █  Vind je een issue? Stuur gerust een bug report via email!',
 ' ',
 border,
 ' ',
 ];
 [...bannerLines].reverse().forEach(line => {
     const comment = document.createComment(line);
     document.documentElement.insertBefore(comment, document.documentElement.firstChild);
 });
    }

    function initialize() {
        loadSettings();
        insertCSS();
        addCredits();
        injectElementsBanner();
        createControlPanel();
        replaceFavicon();
        applyAllFeatures();

        // Add a listener, which changes from other tabs are acted upon.
        GM_addValueChangeListener(SETTINGS_KEY, (name, oldValue, newValue, remote) => {
            // Only react to changes from other tabs.
            if (remote) {
                loadSettings();
                applyAllFeatures();
                updateControlPanelState();
            }
        });
    }

    // --- Core Logic: Settings & Applying Features ---

    /**
     * Loads settings from user's local storage.
     * If no value is stored locally (i.e. for newly introduced features), the default value is used.
     */
    function loadSettings() {
        const savedSettings = GM_getValue(SETTINGS_KEY, {});

        currentSettings = Object.fromEntries(
            Object.keys(defaultSettings).map(key => {
                const entry = { ...defaultSettings[key] };
                if (Object.prototype.hasOwnProperty.call(savedSettings, key)) {
                    const saved = savedSettings[key];
                    // Saved values are stored as primitives (boolean or string).
                    // Handle legacy format too, where the value was a {value: ...} object.
                    if (typeof saved === 'boolean' || typeof saved === 'string') {
                        entry.value = saved;
                    } else if (saved && typeof saved === 'object') {
                        entry.value = saved.value;
                    }
                }
                return [key, entry];
            })
        );
    }

    /**
     * Saves the current settings to GM storage.
     * Only the 'value' (true/false) of each setting is saved to keep the storage clean.
     */
    function saveSettings() {
        const settingsToSave = Object.fromEntries(
            Object.keys(currentSettings).map(key => [key, currentSettings[key].value])
        );
        GM_setValue(SETTINGS_KEY, settingsToSave);
    }

    /**
     * Iterates through the feature map and calls the corresponding function for each feature.
     * Each feature function checks the true/false state of the feature and turns on/off based on that.
     */
    function applyAllFeatures() {
        Object.keys(featureApplicationMap)
        .filter(key => Object.prototype.hasOwnProperty.call(currentSettings, key))
        .forEach(key => featureApplicationMap[key]());
    }

    // --- Feature Implementations ---

    /**
     * Toggles the main site logo between the original and a special version.
     */
    function specialLogo() {
        // Location of the original and special logo, so it's possible to toggle between them.
        const ORIGINAL_LOGO_URL = 'https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/informatique-logo-white-less-fixed.svg';
        const LGBT_LOGO_URL = 'https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/informatique-logo-pride.svg';
        const logoElement = document.querySelector('.informatique-logo');

        if (!logoElement) return;

        logoElement.src = currentSettings.enableSpecialLogo.value ? LGBT_LOGO_URL : ORIGINAL_LOGO_URL;
    }

    function darkMode() {
        const STYLE_ID = 'iq-tweaks-dark-mode';

        document.getElementById(STYLE_ID)?.remove();

        if (!currentSettings.enableDarkMode.value) {
            return;
        }

        // =========================================================================
        // COLOR PALETTE — Update values here to re-theme dark mode
        // =========================================================================
        const palette = {

            bg: '#05070a',
            footerBg: '#05070a',

            surface: '#10151d',
            surfaceAlt: '#161d28',
            surfaceLabel: '#192231',
            surface2: '#1d2838',

            control: '#202c3b',

            hover: '#2b3c53',

            border: '#273244',
            borderStrong: '#34445b',

            text: '#e4e8ee',
            muted: '#8d99ac',
            mutedLight: '#a4aebe',

            accent: '#006bb6',
            accentHover: '#0a84db',
            badgeBg: '#374151',
            placeholder: '#cbd5e1',
            footerText: '#d1d5db',
            white: '#ffffff',
            dropdownBorder: '#334155',
            link: '#7ec3ff',
            linkHover: '#a8d8ff',
            price: '#6ee7b7',
            success: '#22c55e',
            backdrop: 'rgba(0,0,0,.7)',
        };

        const style = document.createElement('style');
        style.id = STYLE_ID;

        style.textContent = `
        :root {
            --iq-bg: ${palette.bg};
            --iq-footer-bg: ${palette.footerBg};
            --iq-surface: ${palette.surface};
            --iq-surface-alt: ${palette.surfaceAlt};
            --iq-surface-label: ${palette.surfaceLabel};
            --iq-surface2: ${palette.surface2};
            --iq-control: ${palette.control};
            --iq-hover: ${palette.hover};
            --iq-badge-bg: ${palette.badgeBg};

            --iq-text: ${palette.text};
            --iq-muted: ${palette.muted};
            --iq-muted-light: ${palette.mutedLight};
            --iq-placeholder: ${palette.placeholder};
            --iq-footer-text: ${palette.footerText};
            --iq-white: ${palette.white};

            --iq-border: ${palette.border};
            --iq-border-strong: ${palette.borderStrong};
            --iq-dropdown-border: ${palette.dropdownBorder};

            --iq-accent: ${palette.accent};
            --iq-accent-hover: ${palette.accentHover};
            --iq-link: ${palette.link};
            --iq-link-hover: ${palette.linkHover};
            --iq-price: ${palette.price};
            --iq-success: ${palette.success};
            --iq-backdrop: ${palette.backdrop};
        }

        /* =====================================================================
         * BASE & LAYOUT
         * ===================================================================== */
        html,
        body {
            background: var(--iq-bg) !important;
            color: var(--iq-text) !important;
        }

        body *,
        .card *,
        .card-product-grid *,
        .card-product-list *,
        section *,
        article * {
            color: inherit;
        }

        p,
        span,
        strong,
        small,
        li,
        dd,
        dt,
        td,
        th,
        h1, h2, h3, h4, h5, h6,
        label,
        article,
        section,
        .box,
        .itemside,
        .card-body,
        .title,
        .section-title,
        .card-title,
        .content-body,
        .text-dark,
        .color-1,
        .color-2,
        .text-secondary {
            color: var(--iq-text) !important;
        }

        .text-muted {
            color: var(--iq-muted-light) !important;
        }

        .bg-white,
        .container.bg-white,
        .card,
        .card-product-grid,
        .card-banner,
        .card-banner .title,
        [style*="background:#fff"],
        [style*="background: #fff"],
        [style*="background:white"],
        [style*="background: white"] {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
        }

        .container.bg-white.iq-min-height {
            background: var(--iq-bg) !important;
        }

        .bg-light {
            background: var(--iq-surface2) !important;
        }

        .card-header {
            border-color: var(--iq-border-strong) !important;
        }

        .img-wrap,
        .img-wrap-productcard {
            background: var(--iq-control) !important;
        }

        .header-2026-topbar {

            position: absolute !important;

            top: -9999px !important;

            left: -9999px !important;

            width: 1px !important;
            height: 1px !important;

            overflow: hidden !important;
        }

        /* =====================================================================
         * LINKS, BUTTONS, BADGES & FORMS
         * ===================================================================== */
        a {
            color: var(--iq-link) !important;
        }

        a:hover {
            color: var(--iq-link-hover) !important;
        }

        input,
        textarea,
        select,
        .form-control {
            background: var(--iq-control) !important;
            color: var(--iq-white) !important;
            border-color: var(--iq-border-strong) !important;
        }

        .dropdown-menu {
            background: var(--iq-surface) !important;
            border-color: var(--iq-dropdown-border) !important;
        }

        .dropdown-item {
            color: var(--iq-white) !important;
        }

        .dropdown-item:hover {
            background: var(--iq-dropdown-border) !important;
        }

        .nav-tabs .nav-link,
        .nav-pills .nav-link {
            color: var(--iq-text) !important;
        }

        .nav-tabs .nav-link:hover {
            background: var(--iq-surface) !important;
        }

        .nav-tabs .nav-link.active,
        .nav-pills .nav-link.active {
            background: var(--iq-surface2) !important;
            color: var(--iq-white) !important;
            border-color: var(--iq-border-strong) !important;
        }

        .btn-light {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        .btn-light:hover {
            background: var(--iq-hover) !important;
            color: var(--iq-white) !important;
        }

        .badge.bg-light,
        .badge.bg-light.text-dark {
            background: var(--iq-badge-bg) !important;
            color: var(--iq-text) !important;
        }

        .badge.text-dark {
            color: var(--iq-text) !important;
        }

        .btn-clr-basket,
        .search_btn3 {
            background: var(--iq-accent) !important;
            border-color: var(--iq-accent) !important;
            color: var(--iq-white) !important;
        }

        .btn-clr-basket:hover,
        .search_btn3:hover {
            background: var(--iq-accent-hover) !important;
            border-color: var(--iq-accent-hover) !important;
            color: var(--iq-white) !important;
        }

        .btn-clr-basket i {
            color: var(--iq-white) !important;
        }

        /* Search */
        .product_search_form,
        .search_form_btn,
        .product_search_form input,
        .product_search_form .form-control {
            background: var(--iq-surface2) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border-strong) !important;
        }

        .product_search_form input::placeholder {
            color: var(--iq-placeholder) !important;
        }

        /* Pagination */
        .pagination .page-link {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        .pagination .page-link:hover {
            background: var(--iq-hover) !important;
            color: var(--iq-white) !important;
        }

        .pagination .page-item.active .page-link {
            background: var(--iq-accent) !important;
            color: var(--iq-white) !important;
            border-color: var(--iq-accent) !important;
        }

        .pagination .page-item.disabled .page-link {
            background: var(--iq-surface) !important;
            color: var(--iq-muted) !important;
            border-color: var(--iq-border) !important;
        }

        /* =====================================================================
         * TABLES & CAROUSELS
         * ===================================================================== */
        .table {
            --bs-table-bg: var(--iq-surface);
            --bs-table-striped-bg: var(--iq-surface2);
            --bs-table-hover-bg: var(--iq-hover);
            --bs-table-color: var(--iq-text);
            --bs-table-hover-color: var(--iq-white);
            background: var(--iq-surface) !important;
        }

        .table th,
        .table td {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        .table-hover tbody tr:hover > * {
            color: var(--iq-white) !important;
            background-color: var(--iq-hover) !important;
            box-shadow: inset 0 0 0 9999px var(--iq-hover) !important;
        }

        .table-success {
            --bs-table-bg: var(--iq-surface) !important;
            --bs-table-color: var(--iq-text) !important;
        }

        #mainCarousel,
        #thumbCarousel,
        .carousel__slide {
            background: var(--iq-surface2) !important;
            border-color: var(--iq-border-strong) !important;
        }

        /* =====================================================================
         * IQ TWEAKS CONTROLS & PRODUCT BENEFITS
         * ===================================================================== */
        .iq-tweaks-credits {
            color: inherit !important;
            font-size: inherit !important;
            opacity: 0.8;
        }

        #IQTweak_control-panel {
        background: var(--iq-surface) !important;
        border-color: var(--iq-border) !important;
        color: var(--iq-text) !important;
        }

        #IQTweak_control-panel h3,
        #IQTweak_control-panel label {
        color: var(--iq-text) !important;
        }

        #IQTweak_control-panel h3 {
        border-bottom-color: var(--iq-border) !important;
        }

        #IQTweak_control-panel select {
        background: var(--iq-surface2) !important;
        color: var(--iq-text) !important;
        border-color: var(--iq-border-strong) !important;
        }

        #IQTweak_control-panel-toggle {
        background: var(--iq-accent) !important;
        }

        #iq-tweaks-apply-button {
        background: var(--iq-surface2) !important;
        color: var(--iq-text) !important;
        border: 1px solid var(--iq-border-strong) !important;
        }

        #iq-tweaks-apply-button:hover {
        background: var(--iq-hover) !important;
        color: var(--iq-white) !important;
        }

        #iq-tweaks-apply-button.needs-refresh {
        background: var(--iq-accent) !important;
        color: var(--iq-white) !important;
        border-color: var(--iq-accent) !important;
        box-shadow: 0 0 10px rgba(0, 107, 182, 0.7) !important;
        animation: pulse-animation 5s infinite;
        }

        .iq-pd-benefits {
            background: var(--iq-surface) !important;
            border-color: var(--iq-border) !important;
        }

        .iq-pd-benefit {
            background: transparent !important;
            border-color: var(--iq-border) !important;
        }

        .iq-pd-benefit-title,
        [class^="iq-pd-"] h1, [class^="iq-pd-"] h2, [class^="iq-pd-"] h3,
        [class^="iq-pd-"] h4, [class^="iq-pd-"] h5, [class^="iq-pd-"] h6,
        [class*=" iq-pd-"] h1, [class*=" iq-pd-"] h2, [class*=" iq-pd-"] h3,
        [class*=" iq-pd-"] h4, [class*=" iq-pd-"] h5, [class*=" iq-pd-"] h6 {
            color: var(--iq-text) !important;
        }

        .iq-pd-benefit-description {
            color: var(--iq-muted) !important;
        }

        .iq-pd-benefit-description a,
        [class^="iq-pd-"] a,
        [class*=" iq-pd-"] a {
            color: var(--iq-link) !important;
        }

        .iq-pd-benefit-icon {
            color: var(--iq-accent) !important;
        }

        [class^="iq-pd-"],
        [class*=" iq-pd-"] {
            color: var(--iq-text) !important;
        }

        /* =====================================================================
         * PRODUCTVERGELIJKER
         * ===================================================================== */
        #vergelijking,
        .iq-compare-page,
        .compare-table-wrap {
            background: var(--iq-bg) !important;
            color: var(--iq-text) !important;
        }

        #vergelijking > *,
        #vergelijking table,
        #vergelijking tbody,
        #vergelijking thead,
        #vergelijking tr {
        background: transparent !important;
        }

        .compare-table-wrap {
            border: 1px solid var(--iq-border) !important;
            border-radius: 8px;
        }

        .compare-table {
            color: var(--iq-text) !important;
            background: var(--iq-surface) !important;
        }

        .compare-table th,
        .compare-table td {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        .compare-head,
        .compare-card {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
        }

        .compare-name,
        .compare-name a,
        .compare-toolbar,
        .compare-toolbar .form-check-label,
        .compare-availability,
        .compare-delivery {
            color: var(--iq-text) !important;
        }

        .compare-group {
            background: var(--iq-surface2) !important;
            color: var(--iq-white) !important;
            border-color: var(--iq-border) !important;
        }

        .compare-group span {
            color: var(--iq-white) !important;
        }

        .compare-label {
            background: var(--iq-surface-label) !important;
            color: var(--iq-text) !important;
        }

        [data-compare-missing],
        .compare-table .text-muted {
            color: var(--iq-muted) !important;
        }

        .compare-outline,
        .compare-icon {
            background: var(--iq-surface2) !important;
            color: var(--iq-text) !important;
            border: 1px solid var(--iq-border) !important;
        }

        .compare-outline:hover {
            background: var(--iq-hover) !important;
            color: var(--iq-white) !important;
        }

        .compare-icon:hover {
            background: var(--iq-hover) !important;
        }

        .compare-table tr:nth-child(even) td {
            background: var(--iq-surface-alt) !important;
        }

        .compare-table tr:hover td,
        .compare-table tr:hover th.compare-label {
            background: var(--iq-hover) !important;
            color: var(--iq-white) !important;
        }

        .compare-price {
            color: var(--iq-price) !important;
            font-weight: 600;
        }

        .compare-table .text-success {
            color: var(--iq-success) !important;
        }

        .compare-dialog {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border: 1px solid var(--iq-border) !important;
        }

        .compare-dialog::backdrop {
            background: var(--iq-backdrop);
        }

        .compare-dialog input,
        .compare-dialog select {
            background: var(--iq-surface2) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        /* =====================================================================
         * ACCORDIONS, FOOTER & WIN WIDGETS
         * ===================================================================== */
        .accordion {
            --bs-accordion-bg: var(--iq-surface);
            --bs-accordion-color: var(--iq-text);
            --bs-accordion-border-color: var(--iq-border);
            --bs-accordion-btn-bg: var(--iq-surface);
            --bs-accordion-btn-color: var(--iq-text);
            --bs-accordion-active-bg: var(--iq-surface2);
            --bs-accordion-active-color: var(--iq-white);
        }

        .accordion-item,
        .accordion-header,
        .accordion-button,
        .accordion-body {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
            border-color: var(--iq-border) !important;
        }

        .accordion-button:not(.collapsed) {
            background: var(--iq-surface2) !important;
            color: var(--iq-white) !important;
            box-shadow: none !important;
        }

        .accordion-button:hover {
            background: var(--iq-hover) !important;
        }

        .accordion-button::after {
            filter: invert(1) brightness(2);
        }

        .accordion-body a {
            color: var(--iq-link) !important;
        }

        [id^="win-"] .btn-light,
        [id^="win-"] .card,
        [id^="win-"] .content-body {
            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;
        }

        #win-ps5 .ps5-panel * {
        color: inherit !important;
        }

        .footer-2026-main,
        .footer-2026-bottom {
            background: var(--iq-footer-bg) !important;
        }

        .footer-2026 *,
        .footer-2026 a {
            color: var(--iq-footer-text) !important;
        }

        /* =====================================================================
         * PS5 ACTIEPAGINA
         * ===================================================================== */

        #win-ps5 .ps5-panel {

        background: var(--iq-surface) !important;

        color: var(--iq-text) !important;

        border-color: var(--iq-border) !important;
        }

        #win-ps5 .ps5-panel * {

        color: inherit !important;
        }

        #win-ps5 .ps5-prize {

        background: var(--iq-surface2) !important;

        border: 1px solid var(--iq-border) !important;
        }

        #win-ps5 .ps5-credit {

        background: rgba(255,255,255,.08) !important;

        color: var(--iq-white) !important;
        }

        #win-ps5 .ps5-rates li {

        background: var(--iq-surface2) !important;

        color: var(--iq-text) !important;

        border: 1px solid var(--iq-border) !important;
        }

        #win-ps5 .ps5-rates strong {

        color: var(--iq-white) !important;
        }

        #win-ps5 .ps5-terms li {

        color: var(--iq-text) !important;
        }

        /* =====================================================================
         * RELATED PRODUCTS (iqrp)
         * ===================================================================== */

        .iqrp {

            background: var(--iq-bg) !important;
            color: var(--iq-text) !important;
        }

        .iqrp-heading,
        .iqrp-toolbar,
        .iqrp-summary {

            background: transparent !important;
            color: var(--iq-text) !important;
        }

        .iqrp-heading h2 {

            color: var(--iq-text) !important;
        }

        .iqrp-tab {

            background: var(--iq-surface) !important;
            color: var(--iq-text) !important;

            border: 1px solid var(--iq-border) !important;
        }

        .iqrp-tab:hover {

            background: var(--iq-hover) !important;
        }

        .iqrp-tab.is-active {

            background: var(--iq-accent) !important;
            color: var(--iq-white) !important;

            border-color: var(--iq-accent) !important;
        }

        /* --------------------------------------------------
         *         P roduct cards   *
         *         -------------------------------------------------- */

        .iqrp .product-card {

            background: var(--iq-surface) !important;

            border: 1px solid var(--iq-border) !important;

            color: var(--iq-text) !important;
        }

        .iqrp .product-card-body,
        .iqrp .product-card-footer {

            background: var(--iq-surface) !important;
        }

        .iqrp .product-card-title {

            color: var(--iq-text) !important;

            background: transparent !important;
        }

        .iqrp .product-card-description {

            color: var(--iq-muted) !important;
        }

        .iqrp .product-card-price {

            color: var(--iq-price) !important;
        }

        .iqrp .product-card-stock {

            color: var(--iq-text) !important;
        }

        /* --------------------------------------------------
         *         B uttons         *
         *         -------------------------------------------------- */

        .iqrp .product-card-choose,
        .iqrp .iqrp-choose {

            background: var(--iq-accent) !important;
            color: var(--iq-white) !important;

            border: 1px solid var(--iq-accent) !important;
        }

        .header-2026 .container.px-1 {
            padding-left: 0 !important;
            padding-right: 0 !important;
        }

        .header-2026 .row.mx-2 {
            margin-left: 0 !important;
            margin-right: 0 !important;
        }

        .form-check-input {
            background-color: var(--iq-control) !important;
            border-color: var(--iq-border-strong) !important;
        }

        .form-check-input:checked {
            background-color: var(--iq-accent) !important;
            border-color: var(--iq-accent) !important;
        }

        .form-check-input:focus {
            box-shadow: 0 0 0 0.25rem rgba(0, 107, 182, 0.35) !important;
        }

        .card-banner .img-bg {
            mix-blend-mode: normal !important;
        }

        img.mix-blend-multiply,
        .mix-blend-multiply {
            mix-blend-mode: normal !important;
        }

        div[style*="background-color:#fff4e5"] {
            background-color: #663399 !important; /* RebeccaPurple */
            color: #ffffff !important;
        }

        div[style*="background-color:#fff4e5"] a,
        div[style*="background-color:#fff4e5"] .fw-semibold {
            color: #ffffff !important;
        }
        `;

        document.querySelectorAll('.header-2026 .container.px-1')
        .forEach(el => {
            el.classList.remove('px-1');
            el.classList.add('px-0');
        });

        document.querySelectorAll('.header-2026 .row.mx-2')
        .forEach(el => {
            el.classList.remove('mx-2');
            el.classList.add('mx-0');
        });

        document.head.appendChild(style);
    }

    // --- BEGIN filter fixes ---
    /**
     * A dispatcher for the filter-related features.
     */
    function filterFix() {
        toggleFilterAutoSubmit(!currentSettings.enableFilterApplyButton.value);
        toggleApplyFiltersButton(currentSettings.enableFilterApplyButton.value);
    }

    /**
     * Toggles the automatic form submission on filter checkboxes.
     * @param {boolean} enable - If true, adds the onclick attribute. If false, removes it.
     */
    function toggleFilterAutoSubmit(enable) {
        document.querySelectorAll('#Filter .form-check-input').forEach(checkbox => {
            if (enable) {
                checkbox.setAttribute('onclick', 'this.form.submit();');
            } else if (checkbox.getAttribute('onclick') === 'this.form.submit();') {
                checkbox.removeAttribute('onclick');
            }
        });
    }

    /**
     * Adds or removes the manual "Filters toepassen" button.
     * @param {boolean} show - If true, adds the button. If false, removes it.
     */
    function toggleApplyFiltersButton(show) {
        const BUTTON_ID = 'iq-tweaks-apply-button';
        const parentDiv = document.querySelector('#LeftFilterCollapse0001 div.card-body.pe-3');

        // Remove existing button first to handle toggling cleanly.
        const existingButtonWrapper = document.getElementById(`${BUTTON_ID}-wrapper`);
        if (existingButtonWrapper) {
            existingButtonWrapper.remove();
        }

        // If the feature is disabled or the parent container doesn't exist, stop here.
        if (!show || !parentDiv) {
            return;
        }

        // Create and append the new button and its wrapper.
        const buttonWrapper = document.createElement('div');
        buttonWrapper.className = 'form-check';
        buttonWrapper.id = `${BUTTON_ID}-wrapper`;

        const applyButton = document.createElement('button');
        applyButton.textContent = 'Filters toepassen';
        applyButton.addEventListener('click', function() { this.form.submit(); });
        applyButton.style.display = 'block';
        applyButton.style.marginTop = '10px';
        applyButton.className = 'btn btn-light';
        applyButton.id = BUTTON_ID;

        buttonWrapper.appendChild(applyButton);
        parentDiv.appendChild(buttonWrapper);
    }

    /**
     * Applies a glowing animation to the "Filters toepassen" button when a filter is changed.
     */
    function applyFilterApplyButtonAnimation() {
        const FORM_SELECTOR = '#Filter';
        const REFRESH_BUTTON_SELECTOR = '#iq-tweaks-apply-button';
        const FORM_CHANGED_BUTTON_STYLE = 'needs-refresh';

        const filterForm = document.querySelector(FORM_SELECTOR);
        // The button might not exist if the other feature is off, so we check for it.
        const refreshButton = document.querySelector(REFRESH_BUTTON_SELECTOR);

        if (!filterForm) return;

        const formKey = filterForm.id || FORM_SELECTOR;
        const isEnabled = currentSettings.enableFilterApplyButtonAnimation.value;

        // Cleanup previous listener if it exists.
        if (formInputListeners.has(formKey)) {
            filterForm.removeEventListener('input', formInputListeners.get(formKey));
            formInputListeners.delete(formKey);
        }
        if(refreshButton) {
            refreshButton.classList.remove(FORM_CHANGED_BUTTON_STYLE);
        }

        if (isEnabled && refreshButton) {
            let initialFormState = new URLSearchParams(new FormData(filterForm)).toString();

            const checkFormState = () => {
                const currentFormState = new URLSearchParams(new FormData(filterForm)).toString();
                refreshButton.classList.toggle(FORM_CHANGED_BUTTON_STYLE, currentFormState !== initialFormState);
            };

            formInputListeners.set(formKey, checkFormState);
            filterForm.addEventListener('input', checkFormState);
            checkFormState();
        }
    }

    // --- END filter fixes ---

    /**
     * Adds the product's article number next to the price on list pages.
     */
    function articleNumberAddition() {
        const isEnabled = currentSettings.enableArticleNumberToMorePlaces.value;
        const ARTICLE_NUMBER_SPAN_CLASS = 'iq-tweaks-artikelnummer';

        // First, remove any spans that were previously added by this script.
        document.querySelectorAll(`span.${ARTICLE_NUMBER_SPAN_CLASS}`).forEach(span => span.remove());

        if (!isEnabled) return; // Exit if the feature is disabled.

        // Find all product containers on the page.
        const productDivs = document.querySelectorAll('div.mt-2');
        productDivs.forEach(div => {
            const priceStrong = div.querySelector('strong.price');
            const basketLink = div.querySelector('a.float-end.btn.btn-clr-basket');

            if (priceStrong && basketLink) {
                const match = basketLink.href.match(/(\d{6})(?!.*\d)/);
                if (match && match[0]) {
                    const artikelnr = match[0];
                    const span = document.createElement('span');
                    span.className = ARTICLE_NUMBER_SPAN_CLASS;
                    span.textContent = `(${artikelnr})`;
                    priceStrong.appendChild(span);
                }
            }
        });
    }

    /**
     * Fixes stock status icons sitewide to be visually consistent:
     *   - In stock / direct leverbaar:         green check  (fa-check text-success)
     *   - Bij leverancier / werkdagen / weken:  yellow check (fa-check text-warning)
     *   - Onbekende levertijd:                  gray X       (fa-times text-secondary)
     *
     * Two-pass strategy:
     *   Pass 1 — existing icons (fa-check / fa-times / fa-calendar etc):
     *     Walk up from the icon to find the surrounding text, classify, swap icon classes.
     *   Pass 2 — known stock text containers with NO icon yet:
     *     Scan selectors like small.text-muted that appear in the winkelwagen and elsewhere.
     *     Classify from text, inject a new icon, and strip any incorrect text-colour classes
     *     from inline spans (e.g. <span class="text-success">levertijd onbekend</span>).
     */
    function stockInformationIconFix() {
        const isEnabled = currentSettings.enableStockInformationIconFix.value;
        const MODIFIED_CLASS   = 'iq-tweaks-stock-icon-modified';
        const INJECTED_CLASS   = 'iq-tweaks-stock-icon-injected';
        const TEXT_FIXED_CLASS = 'iq-tweaks-stock-text-fixed';

        // --- Revert pass 1: restore swapped icons ---
        document.querySelectorAll(`i.${MODIFIED_CLASS}`).forEach(icon => {
            icon.className = icon.dataset.iqTweaksOriginalClasses;
            delete icon.dataset.iqTweaksOriginalClasses;
        });

        // --- Revert pass 2: remove injected icons and their spacers ---
        document.querySelectorAll(`i.${INJECTED_CLASS}`).forEach(icon => icon.remove());
        document.querySelectorAll('.iq-tweaks-stock-icon-spacer').forEach(s => s.remove());

        // --- Revert pass 3: restore stripped text-colour classes ---
        document.querySelectorAll(`.${TEXT_FIXED_CLASS}`).forEach(el => {
            el.className = el.dataset.iqTweaksOriginalClasses;
            delete el.dataset.iqTweaksOriginalClasses;
            el.classList.remove(TEXT_FIXED_CLASS);
        });

        if (!isEnabled) return;

        // --- Shared constants ---
        const ICON_INSTOCK     = 'fa fa-check fa-lg ps-1 text-success';
        const ICON_LEVERANCIER = 'fa fa-check fa-lg ps-1 text-warning';
        const ICON_ONBEKEND    = 'fa fa-times fa-lg ps-1 text-secondary';

        // Maps a classification to the correct icon class string.
        const ICON_MAP = { inStock: ICON_INSTOCK, leverancier: ICON_LEVERANCIER, onbekend: ICON_ONBEKEND };

        // Colour classes that should never appear on stock text spans (we strip them).
        const WRONG_TEXT_COLORS = ['text-success', 'text-warning', 'text-danger', 'text-primary'];

        // --- Classify text into a stock state ---
        // Returns 'inStock', 'leverancier', 'onbekend', or null (unrecognised).
        const classifyText = (raw) => {
            const text = raw.toLowerCase();

            if (text.includes('onbekend') ||
                text.includes('niet')) {
                return 'onbekend';
                }

                if (
                    text.includes('werkdagen') ||
                    text.includes('weken') ||
                    text.includes('leverancier')
                ) {
                    return 'leverancier';
                }

                if (
                    text.includes('voorraad') ||
                    text.includes('leverbaar') ||
                    text.includes('magazijn')
                ) {
                    return 'inStock';
                }

                return null;
        };

        // --- Helper: swap an existing <i> icon's classes ---
        const swapIcon = (icon, newClasses) => {
            icon.dataset.iqTweaksOriginalClasses = icon.className;
            icon.className = newClasses + ' ' + MODIFIED_CLASS;
        };

        // --- Helper: inject a brand-new icon into a container ---
        // If the container's text contains a " | " separator (e.g. "211526 | Onbekende levertijd"),
        // the icon is inserted right after the pipe so it reads "211526 | X Onbekende levertijd".
        // Otherwise it is prepended to the container.
        const injectIcon = (container, newClasses) => {
            const icon = document.createElement('i');
            icon.className = newClasses + ' ' + INJECTED_CLASS;
            icon.setAttribute('aria-hidden', 'true');

            // Walk through child nodes looking for a text node that contains " | "
            let insertedAfterPipe = false;
            for (const node of container.childNodes) {
                if (node.nodeType !== Node.TEXT_NODE) continue;
                const pipeIdx = node.textContent.indexOf(' | ');
                if (pipeIdx === -1) continue;
                // Split the text node at the point just after " | "
                const after = node.splitText(pipeIdx + 3); // 3 = length of ' | '
                after.parentNode.insertBefore(icon, after);
                // Add a space between the icon and the following text, marked for revert.
                const spacer1 = document.createElement('span');
                spacer1.className = 'iq-tweaks-stock-icon-spacer';
                spacer1.textContent = ' ';
                after.parentNode.insertBefore(spacer1, after);
                insertedAfterPipe = true;
                break;
            }

            if (!insertedAfterPipe) container.prepend(icon);
        };

            // --- Helper: strip wrong text-colour classes from child spans ---
            const fixTextColors = (container) => {
                container.querySelectorAll('span').forEach(span => {
                    const wrongClass = WRONG_TEXT_COLORS.find(c => span.classList.contains(c));
                    if (!wrongClass) return;
                    span.dataset.iqTweaksOriginalClasses = span.className;
                    WRONG_TEXT_COLORS.forEach(c => span.classList.remove(c));
                    span.classList.add(TEXT_FIXED_CLASS);
                });
            };

            // === PASS 1: fix existing fa-* icons inside known stock containers ===
            // We start from known stock container selectors and only look at icons WITHIN them.
            // This prevents touching unrelated icons (hearts, baskets, trucks) that happen to
            // share an ancestor with stock text.
            const STOCK_CONTAINER_SELECTORS = [
                'div.card-product-list-stock',      // list pages
 'dt.col-lg-8.col-7.border-bottom',  // product page spec table
 'small.text-muted',                 // winkelwagen / search rows
            ];

            document.querySelectorAll(STOCK_CONTAINER_SELECTORS.join(', ')).forEach(container => {
                const text = container.textContent.toLowerCase();

                // Skip containers that don't contain stock-related text.
                if (!text.match(/voorraad|levertijd|werkdagen|weken|leverbaar|magazijn/)) return;

                const state = classifyText(text);
                if (!state) return;

                // Find the stock icon inside this container.
                // For div.card-product-list-stock the icon can be nested inside a <p><strong>,
                // so we allow one level of nesting there. For all other containers we stay
                // at direct-child scope to avoid touching unrelated icons (hearts, baskets, etc.).
                const isCardStock = container.matches('div.card-product-list-stock');
                const icon = container.querySelector('i[class*="fa-"]');
                if (!icon) return;

                const alreadyCorrect =
                (state === 'inStock'     && icon.classList.contains('fa-check') && icon.classList.contains('text-success')) ||
                (state === 'leverancier' && icon.classList.contains('fa-check') && icon.classList.contains('text-warning'));
                if (!alreadyCorrect) swapIcon(icon, ICON_MAP[state]);
            });

                // === PASS 2: inject icons into stock containers that have none yet ===
                document.querySelectorAll(STOCK_CONTAINER_SELECTORS.join(', ')).forEach(container => {
                    const text = container.textContent.toLowerCase();

                    // Only process stock-related containers.
                    if (!text.match(/voorraad|levertijd|werkdagen|weken|leverbaar|magazijn/)) return;

                    const state = classifyText(text);
                    if (!state) return;

                    // Fix any wrongly coloured text spans inside (e.g. <span class="text-success">levertijd onbekend</span>).
                    fixTextColors(container);

                    // If there's already an <i> in this container, Pass 1 handled it — don't double-inject.
                    if (container.querySelector('i[class*="fa-"]')) return;

                    injectIcon(container, ICON_MAP[state]);
                });

                // Also strip wrong text colours from bare stock spans outside of the above containers
                // (e.g. a lone <span class="text-success">levertijd onbekend</span>),
                // and inject an icon directly before each such span.
                document.querySelectorAll(WRONG_TEXT_COLORS.map(c => `span.${c}`).join(', ')).forEach(span => {
                    const text = span.textContent.toLowerCase();
                    if (!text.match(/voorraad|levertijd|werkdagen|weken|leverbaar|magazijn/)) return;
                    if (span.classList.contains(TEXT_FIXED_CLASS)) return; // already handled above

                    const state = classifyText(text);
                    if (!state) return;

                    // Strip the wrong colour class.
                    span.dataset.iqTweaksOriginalClasses = span.className;
                    WRONG_TEXT_COLORS.forEach(c => span.classList.remove(c));
                    span.classList.add(TEXT_FIXED_CLASS);

                    // Inject an icon immediately before this span (unless one was already injected).
                    const prevSibling = span.previousSibling;
                    const alreadyHasIcon = prevSibling && prevSibling.nodeType === Node.ELEMENT_NODE &&
                    prevSibling.tagName === 'I' && prevSibling.classList.contains(INJECTED_CLASS);
                    if (!alreadyHasIcon) {
                        const icon = document.createElement('i');
                        icon.className = ICON_MAP[state] + ' ' + INJECTED_CLASS;
                        icon.setAttribute('aria-hidden', 'true');
                        span.before(icon);
                        const spacer2 = document.createElement('span');
                        spacer2.className = 'iq-tweaks-stock-icon-spacer';
                        spacer2.textContent = ' ';
                        span.before(spacer2);
                    }
                });
    }

    /**
     * Dispatcher for all content-related features, toggled by the enableContentFeatures setting.
     */
    function contentFeatures() {
        const isEnabled = currentSettings.enableContentFeatures.value;
        contentGroupAddition(isEnabled);
        addAITestFeature(isEnabled);
        toggleAttributeNameDisplay(isEnabled);
    }

    /**
     * Adds the content group to the top of a product page (i.e. "Laptops" becomes "Laptops (095)").
     * @param {boolean} isEnabled
     */
    function contentGroupAddition(isEnabled) {
        const SUFFIX_SPAN_CLASS = 'iq-tweaks-article-suffix';

        // Remove any spans previously added by this function first.
        document.querySelectorAll(`span.${SUFFIX_SPAN_CLASS}`).forEach(span => span.remove());

        if (!isEnabled) return;

        document.querySelectorAll('li.breadcrumb-item.d-md-block a').forEach(link => {
            // Regex to find XXX at the end of the URL, with an optional trailing slash.
            const match = link.href.match(/(\d{3})\/?$/);
            if (match && match[1]) {
                const suffix = match[1];
                const span = document.createElement('span');
                span.className = SUFFIX_SPAN_CLASS;
                span.textContent = ` (${suffix})`;
                link.appendChild(span);
            }
        });
    }

    /**
     * Adds a clickable Tweakers favicon link next to the EAN code on a product page,
     * with a spacer <span> </span> inserted between the EAN and the icon.
     */
    function eanTweakersSearch() {
        const isEnabled = currentSettings.enableEanTweakersSearch.value;
        const LINK_CLASS = 'iq-tweaks-ean-tweakers-link';

        // Remove any previously added links first.
        document.querySelectorAll(`.${LINK_CLASS}`).forEach(el => el.remove());

        if (!isEnabled) return;

        // Find the <dd> labelled "EAN Code" and get the <dt> sibling that holds the value.
        const eanDd = Array.from(document.querySelectorAll('dd.col-lg-4.col-5.text-end.border-bottom'))
        .find(dd => dd.textContent.trim() === 'EAN Code');
        if (!eanDd) return;

        const eanDt = eanDd.nextElementSibling;
        if (!eanDt || eanDt.tagName.toLowerCase() !== 'dt') return;

        const eanSpan = eanDt.querySelector('span.no-tel');
        if (!eanSpan) return;

        const ean = eanSpan.textContent.trim();
        if (!ean) return;

        // Create spacer span with a single space
        const spacer = document.createElement('span');
        spacer.textContent = ' '; // <span> </span>
        // Optional: add a class if you want to target it with CSS later
        // spacer.className = 'iq-tweaks-ean-spacer';

        // Create the Tweakers link + icon
        const link = document.createElement('a');
        link.href = `https://tweakers.net/zoeken/?keyword=${encodeURIComponent(ean)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = `Zoek "${ean}" op Tweakers`;
        link.className = LINK_CLASS;

        const icon = document.createElement('img');
        icon.src = 'https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/tweakers_favicon.ico';
        icon.alt = 'Tweakers';

        link.appendChild(icon);

        // Insert spacer after EAN, then link after the spacer
        eanSpan.insertAdjacentElement('afterend', spacer);
        spacer.insertAdjacentElement('afterend', link);
    }

    /**
     * Injects all necessary CSS into the page using GM_addStyle.
     * This CSS is used for the Control Panel, the toggle buttons within it and the filter button's animation.
     */
    function insertCSS() {
        const sliderSize = 15;
        const panelWidth = 300;
        const panelBackgroundColor = '#f8f9fa';
        const panelBorderColor = '#dee2e6';
        const primaryColor = '#006bb6';
        const primaryColorDark = '#005691';

        GM_addStyle(`
        /* --- Control Panel Wrapper & Toggle Button --- */
        #${SCRIPT_PREFIX}panel-wrapper {
        position: relative; margin-left: auto; display: flex;
        align-items: flex-end; flex-direction: column;
        }
        #${SCRIPT_PREFIX}control-panel-toggle {
        width: 30px; height: 30px; background-color: ${primaryColor};
        color: white; border-radius: 5px; display: flex; justify-content: center;
        align-items: center; cursor: pointer; font-size: 1.2em; z-index: 10000;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3); transition: transform 0.2s ease-in-out;
        font-family: sans-serif; margin-top: 10px;
        }
        #${SCRIPT_PREFIX}control-panel-toggle.open { transform: rotate(180deg); }

        /* --- Control Panel Box --- */
        #${SCRIPT_PREFIX}control-panel {
        position: absolute; bottom: calc(100% + 10px); right: 0;
        background-color: ${panelBackgroundColor}; border: 1px solid ${panelBorderColor};
        border-radius: 8px; padding: 15px; box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 9999; max-height: 80vh; overflow-y: auto;
        width: ${panelWidth}px;
        visibility: hidden; opacity: 0; pointer-events: none;
        transform: translateY(10px);
        transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out, visibility 0s linear 0.2s;
        }
        #${SCRIPT_PREFIX}control-panel.show {
        visibility: visible; opacity: 1; pointer-events: auto;
        transform: translateY(0);
        transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out, visibility 0s linear 0s;
        }
        #${SCRIPT_PREFIX}control-panel h3 {
        margin-top: 0; margin-bottom: 15px; color: #343a40;
        font-size: 1.2em; border-bottom: 1px solid ${panelBorderColor}; padding-bottom: 10px;
        }

        /* --- Feature Items & Toggles within Panel --- */
        .${SCRIPT_PREFIX}feature-item {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 5px; padding-bottom: 5px; border-bottom: 1px dotted #eee;
        }
        .${SCRIPT_PREFIX}feature-item:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
        .${SCRIPT_PREFIX}feature-label-and-qmark {
            display: flex; align-items: center; flex-grow: 1; margin-right: 10px;
        }
        .${SCRIPT_PREFIX}feature-label-and-qmark label {
            margin-bottom: 0; cursor: pointer; color: #495057; font-size: 0.95em;
        }
        .${SCRIPT_PREFIX}q-mark-container {
            display: inline-flex; align-items: center; justify-content: center;
            width: 1.1em; height: 1.1em; border: 1px solid ${primaryColor};
            border-radius: 50%; font-size: 0.8em; color: ${primaryColor};
            cursor: help; margin-right: 12px; flex-shrink: 0;
            transition: all 0.2s ease;
        }
        .${SCRIPT_PREFIX}q-mark-container:hover { background-color: #e0f2f7; border-color: ${primaryColorDark}; }

        /* --- Global Tooltip for Help Icons --- */
        #${SCRIPT_PREFIX}global-tooltip {
        width: 220px; background-color: rgba(0, 0, 0, 0.85); color: #fff;
        text-align: center; border-radius: 6px; padding: 8px 12px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.5); font-size: 0.8em; line-height: 1.4;
        position: fixed; z-index: 2147483647; visibility: hidden; opacity: 0;
        transition: opacity 0.2s ease-in-out; pointer-events: none;
        }
        #${SCRIPT_PREFIX}global-tooltip::after {
        content: ""; position: absolute; top: 100%; left: 50%;
        margin-left: -5px; border-width: 5px; border-style: solid;
        border-color: rgba(0, 0, 0, 0.85) transparent transparent transparent;
        }
        #${SCRIPT_PREFIX}global-tooltip.tooltip-bottom-arrow::after {
        top: -10px; border-color: transparent transparent rgba(0, 0, 0, 0.85) transparent;
        }

        /* --- Slider Switch CSS --- */
        .${SCRIPT_PREFIX}switch {
            position: relative; display: inline-block;
            width: ${sliderSize * 2}px; height: ${sliderSize}px; flex-shrink: 0;
        }
        .${SCRIPT_PREFIX}switch input { opacity: 0; width: 0; height: 0; }
        .${SCRIPT_PREFIX}slider {
            position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
            background-color: #ccc; transition: .4s; border-radius: ${sliderSize}px;
        }
        .${SCRIPT_PREFIX}slider:before {
            position: absolute; content: ""; height: ${sliderSize * 0.8}px; width: ${sliderSize * 0.8}px;
            left: ${sliderSize / 10}px; bottom: ${sliderSize * 0.1}px;
            background-color: white; transition: .4s; border-radius: 50%;
        }
        .${SCRIPT_PREFIX}switch input:checked + .${SCRIPT_PREFIX}slider { background-color: #2196F3; }
        .${SCRIPT_PREFIX}switch input:checked + .${SCRIPT_PREFIX}slider:before { transform: translateX(${sliderSize}px); }

        /* --- Filter Button Animation --- */
        .needs-refresh {
            background-color: ${primaryColor} !important; color: #ffffff !important;
            border-color: ${primaryColorDark} !important;
            box-shadow: 0 0 10px rgba(0, 107, 182, 0.7);
            animation: pulse-animation 5.0s infinite;
        }
        @keyframes pulse-animation {
            0% { box-shadow: 0 0 0 0 rgba(0, 107, 182, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(0, 107, 182, 0); }
            100% { box-shadow: 0 0 0 0 rgba(0, 107, 182, 0); }
        }
        /* --- Bug Report Section --- */
        #${SCRIPT_PREFIX}bug-report-text {
        font-size: 0.85em; margin-top: 15px; margin-bottom: 10px;
        }
        #${SCRIPT_PREFIX}copy-bug-info-button {
        display: block; width: 100%; padding: 8px 12px; margin-bottom: 10px;
        }
        /* --- Article Number Addition --- */
        .iq-tweaks-artikelnummer {
            font-size: 0.7em; margin-left: 4px;
        }
        /* --- Keyboard shortcut hints --- */
        .iq-tweaks-shortcut-hint {
            font-size: 0.75em; opacity: 0.5; margin-left: 2px;
            font-weight: normal; letter-spacing: 0;
        }
        /* --- Select dropdowns in panel --- */
        .${SCRIPT_PREFIX}feature-item-select {
            flex-wrap: wrap; gap: 4px;
        }
        .${SCRIPT_PREFIX}feature-item-select .${SCRIPT_PREFIX}feature-label-and-qmark {
            flex-grow: 1;
        }
        .${SCRIPT_PREFIX}feature-select {
            font-size: 0.85em; padding: 2px 4px; border-radius: 4px;
            border: 1px solid ${panelBorderColor}; background: #fff;
            color: #495057; cursor: pointer; max-width: 140px;
        }
        /* --- EAN Tweakers Search --- */
        .iq-tweaks-ean-tweakers-link {
            display: inline-flex; align-items: center;
            margin-left: 6px; vertical-align: middle;
            opacity: 0.8; transition: opacity 0.2s ease;
        }
        .iq-tweaks-ean-tweakers-link:hover { opacity: 1; }
        .iq-tweaks-ean-tweakers-link img {
            width: 14px; height: 14px; display: block;
        }
        /* --- Easter Eggs --- */
        .iq-tweaks-confetti-emoji {
            position: fixed; font-size: 1.6em; pointer-events: none;
            animation: iq-tweaks-confetti-fall 1.2s ease-in forwards;
            z-index: 2147483647;
        }
        @keyframes iq-tweaks-confetti-fall {
            0%   { opacity: 1; transform: translateY(0) rotate(0deg); }
            100% { opacity: 0; transform: translateY(120px) rotate(360deg); }
        }
        #iq-tweaks-konami-msg {
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        background: rgba(0,0,0,0.88); color: #fff; padding: 20px 30px;
        border-radius: 10px; font-size: 1.1em; text-align: center;
        z-index: 2147483647; pointer-events: none;
        animation: iq-tweaks-konami-pop 3s ease forwards;
        }
        @keyframes iq-tweaks-konami-pop {
            0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            12%  { opacity: 1; transform: translate(-50%, -50%) scale(1.05); }
            20%  { transform: translate(-50%, -50%) scale(1); }
            75%  { opacity: 1; }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
        }
        .iq-slider-filter {
            margin-bottom: 1rem;
        }

        .iq-slider-range {
            margin-top: .5rem;
            margin-bottom: .5rem;
        }

        .iq-slider-marks {

            display:flex;

            justify-content:space-between;

            margin-top: 4px;

            margin-bottom:12px;

            pointer-events:none;
        }

        .iq-slider-mark {

            width:2px;

            height:8px;

            border-radius:1px;

            background:#006bb6;
        }

        .iq-slider-filter {
            margin-bottom: 1rem;
        }

        .iq-slider-values {
            display:flex;
            align-items:center;
            justify-content:space-between;
            font-size:1rem;
            margin-bottom:10px;
        }

        .iq-slider-count {
            font-weight:600;
            font-size:1rem;
            color:#006bb6;
        }

        .iq-slider-range {

            margin-bottom:4px;
        }

        .iq-slider-range.noUi-target {

            height:6px;

            border:none;

            background:#dee2e6;

            box-shadow:none;
        }

        .iq-slider-range .noUi-connect {

            background:#006bb6;
        }

        .iq-slider-range .noUi-handle {

            width:16px;
            height:16px;

            top:-5px;
            right:-8px;

            border-radius:50%;

            border:2px solid #006bb6;

            background:white;

            box-shadow:none;

        }
        .noUi-tooltip {
            background: #006bb6;
            border: none;
            color: white;
            font-size: 14px;
            font-weight: 600;
            border-radius: 6px;
            padding: 4px 8px;
        }

        .iq-slider-range .noUi-handle::before,
        .iq-slider-range .noUi-handle::after {

            display:none;
        }
        .noUi-tooltip {
            display: none;
        }

        .iq-slider-dragging .noUi-tooltip {
            display: block;
        }

        .iq-slider-count-wrapper {
            display:flex;
            align-items:center;
            gap:6px;
        }

        .iq-slider-clear {
            color:#dc3545;
            cursor:pointer;
            font-weight:bold;
            font-size:0.9em;
            opacity:.75;
        }

        .iq-slider-clear:hover {
            opacity:1;
        }

        .iq-price-per-capacity {
            display: inline-block;
            font-size: 0.70rem;
            padding: 1px 4px;
            border-radius: 4px;
            background: rgba(102,51,153,.15);
            color: rebeccapurple;
            margin-right: 6px;
            font-weight: 600;
        }

        @media (min-width: 768px) {
            .card-product-list-aside {
                min-height: 0 !important;
            }
        }

        .iq-price-per-capacity-product {
            display: block;

            width: fit-content;
            margin-left: auto;

            text-align: right;

            margin-bottom: 8px;

            font-size: 1rem;
            font-weight: 700;

            padding: 4px 8px;

            border-radius: 6px;

            background: rgba(102,51,153,.15);
            color: rebeccapurple;
        }

        .iq-price-per-capacity {
            display: block;

            width: fit-content;
            margin-left: auto;
            margin-bottom: 3px;

            white-space: nowrap;

            font-size: 0.70rem;
            padding: 1px 4px;

            border-radius: 4px;

            background: rgba(102,51,153,.15);
            color: rebeccapurple;

            font-weight: 600;
            text-align: right;
        }
        `);
    }

    /**
     * Creates the control panel UI and injects it into the page footer.
     */
    function createControlPanel() {
        const targetFooterSection =
        document.querySelector('.footer-2026-bottom-inner') ||
        document.querySelector('section.footer-bottom');
        if (!targetFooterSection) {
            console.warn('IQ🟣Tweaks: Target footer section not found. Control panel will not be added.');
            return;
        }

        const panelWrapper = document.createElement('div');
        panelWrapper.id = SCRIPT_PREFIX + 'panel-wrapper';

        const toggleBtn = document.createElement('div');
        toggleBtn.id = SCRIPT_PREFIX + 'control-panel-toggle';
        toggleBtn.innerHTML = '&#9650;'; // Up arrow
        toggleBtn.title = 'IQ🟣Tweaks Instellingen';

        const panel = document.createElement('div');
        panel.id = SCRIPT_PREFIX + 'control-panel';
        panel.innerHTML = `<h3>IQ🟣Tweaks Instellingen</h3>`;

        panelWrapper.append(toggleBtn, panel);
        targetFooterSection.appendChild(panelWrapper);

        // Create a single, global tooltip element.
        const globalTooltip = document.createElement('div');
        globalTooltip.id = SCRIPT_PREFIX + 'global-tooltip';
        document.body.appendChild(globalTooltip);

        // Populate the panel with controls for each feature.
        for (const featureKey in defaultSettings) {
            const feature = currentSettings[featureKey];
            const isSelect = feature.type === 'select';

            const itemDiv = document.createElement('div');
            itemDiv.className = `${SCRIPT_PREFIX}feature-item`;
            if (isSelect) itemDiv.classList.add(`${SCRIPT_PREFIX}feature-item-select`);

            // Left side: Help icon and label
            const labelContainer = document.createElement('div');
            labelContainer.className = `${SCRIPT_PREFIX}feature-label-and-qmark`;

            const qMark = document.createElement('span');
            qMark.className = `${SCRIPT_PREFIX}q-mark-container`;
            qMark.textContent = '?';
            qMark.addEventListener('mouseover', (e) => showTooltip(e.currentTarget, feature.description));
            qMark.addEventListener('mouseout', hideTooltip);

            const featureLabel = document.createElement('label');
            featureLabel.htmlFor = SCRIPT_PREFIX + featureKey;
            featureLabel.textContent = feature.title;

            labelContainer.append(qMark, featureLabel);
            itemDiv.appendChild(labelContainer);

            if (isSelect) {
                // Right side: dropdown <select>
                const select = document.createElement('select');
                select.id = SCRIPT_PREFIX + featureKey;
                select.className = `${SCRIPT_PREFIX}feature-select`;
                feature.options.forEach(opt => {
                    const option = document.createElement('option');
                    option.value = opt.value;
                    option.textContent = opt.label;
                    if (opt.value === feature.value) option.selected = true;
                    select.appendChild(option);
                });
                select.addEventListener('change', (e) => {
                    currentSettings[featureKey].value = e.target.value;
                    saveSettings();
                    applyAllFeatures();
                });
                itemDiv.appendChild(select);
            } else {
                // Right side: toggle switch
                const switchLabel = document.createElement('label');
                switchLabel.className = `${SCRIPT_PREFIX}switch`;

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.id = SCRIPT_PREFIX + featureKey;
                checkbox.checked = feature.value;
                checkbox.addEventListener('change', (e) => {
                    currentSettings[featureKey].value = e.target.checked;
                    saveSettings();
                    applyAllFeatures();
                });

                const sliderSpan = document.createElement('span');
                sliderSpan.className = `${SCRIPT_PREFIX}slider round`;

                switchLabel.append(checkbox, sliderSpan);
                itemDiv.appendChild(switchLabel);
            }

            panel.appendChild(itemDiv);
        }

        const bugReportText = document.createElement('p');
        bugReportText.id = SCRIPT_PREFIX + 'bug-report-text';
        bugReportText.style.color = 'black';
        bugReportText.textContent = `IQ🟣Tweaks ${VERSION_NUMBER} - Heb je een bug gevonden? Druk op deze knop om belangrijke info te kopiëren en stuur een email.`;

        const copyBugInfoButton = document.createElement('button');
        copyBugInfoButton.textContent = 'Kopieer info';
        copyBugInfoButton.className = 'btn btn-primary';
        copyBugInfoButton.id = SCRIPT_PREFIX + 'copy-bug-info-button';

        panel.appendChild(document.createElement('hr')); // Optional separator for visual distinction
        panel.appendChild(bugReportText);
        panel.appendChild(copyBugInfoButton);

        // Add event listener for the bug info copy button
        copyBugInfoButton.addEventListener('click', () => {
            const websiteLink = window.location.href;
            const userAgent = navigator.userAgent;

            // Data-driven browser detection: each entry is [guard, regex, label].
            // The first matching entry wins.
            const browserRules = [
                [ua => ua.includes("Chrome") && !ua.includes("Chromium"), /(Chrome)\/([\d.]+)/,     (m) => `${m[1]} ${m[2]}`],
                                           [ua => ua.includes("Firefox"),                             /(Firefox)\/([\d.]+)/,    (m) => `${m[1]} ${m[2]}`],
                                           [ua => ua.includes("Safari") && !ua.includes("Chrome"),   /Version\/([\d.]+).*Safari/, (m) => `Safari ${m[1]}`],
                                           [ua => ua.includes("Edg"),                                 /Edg\/([\d.]+)/,           (m) => `Edge ${m[1]}`],
                                           [ua => ua.includes("Opera") || ua.includes("OPR"),        /(Opera|OPR)\/([\d.]+)/,   (m) => `Opera ${m[2]}`],
                                           [ua => ua.includes("MSIE"),                                /MSIE ([\d.]+)/,            (m) => `Internet Explorer ${m[1]}`],
                                           [ua => ua.includes("Trident"),                             /rv:([\d.]+).*Trident/,     (m) => `Internet Explorer 11 (Trident/${m[1]})`],
            ];

            let browserInfo = "Onbekende browser";
            for (const [guard, regex, format] of browserRules) {
                if (guard(userAgent)) {
                    const match = userAgent.match(regex);
                    if (match) { browserInfo = format(match); }
                    break;
                }
            }


            const bugInfoToCopy = `
            - Website link: ${websiteLink}
            - IQ🟣Tweaks versie: ${VERSION_NUMBER}
            - Gebruikte webbrowser: ${browserInfo}
            `.trim();

            // Copy to clipboard using the modern Clipboard API.
            navigator.clipboard.writeText(bugInfoToCopy).then(() => {
                showTemporaryMessage('Bug info gekopieerd!');
            }).catch(err => {
                console.error('Failed to copy bug info: ', err);
                showTemporaryMessage('Kopiëren mislukt.');
            });
        });

        toggleBtn.addEventListener('click', () => {
            panel.classList.toggle('show');
            toggleBtn.classList.toggle('open');
        });

        // Close the panel when clicking anywhere outside of it.
        document.addEventListener('click', (e) => {
            if (!panel.classList.contains('show')) return;
            const wrapper = document.getElementById(SCRIPT_PREFIX + 'panel-wrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                panel.classList.remove('show');
                toggleBtn.classList.remove('open');
            }
        });
    }

    /**
     * Updates the checkboxes in the control panel to reflect the current settings, so they are changed even when adjusted in another tab.
     */
    function updateControlPanelState() {
        const panel = document.getElementById(SCRIPT_PREFIX + 'control-panel');
        if (!panel) return;

        for (const featureKey in currentSettings) {
            const el = document.getElementById(SCRIPT_PREFIX + featureKey);
            if (!el) continue;
            if (el.tagName === 'SELECT') {
                el.value = currentSettings[featureKey].value;
            } else {
                el.checked = currentSettings[featureKey].value;
            }
        }
    }

    // --- Clipboard / Notification Helper ---

    /**
     * Briefly shows a small notification message on screen, then fades it out.
     * @param {string} message - The text to display.
     */
    function showTemporaryMessage(message) {
        const TOAST_ID = SCRIPT_PREFIX + 'toast';

        // Reuse an existing toast element if one is already in the DOM.
        let toast = document.getElementById(TOAST_ID);
        if (!toast) {
            toast = document.createElement('div');
            toast.id = TOAST_ID;
            toast.style.cssText = `
            position: fixed; bottom: 20px; right: 20px; z-index: 2147483647;
            background-color: rgba(0,0,0,0.8); color: #fff;
            padding: 10px 16px; border-radius: 6px; font-size: 0.9em;
            opacity: 0; transition: opacity 0.3s ease-in-out;
            pointer-events: none; font-family: sans-serif;
            `;
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.opacity = '1';

        clearTimeout(toast._hideTimeout);
        toast._hideTimeout = setTimeout(() => {
            toast.style.opacity = '0';
        }, 2500);
    }

    // --- Tooltip Helper Functions ---
    let tooltipTimeout;
    function showTooltip(targetElement, text) {
        const globalTooltip = document.getElementById(SCRIPT_PREFIX + 'global-tooltip');
        if (!globalTooltip) return;

        clearTimeout(tooltipTimeout);
        globalTooltip.textContent = text;
        globalTooltip.style.visibility = 'visible';
        globalTooltip.style.opacity = '1';

        const targetRect = targetElement.getBoundingClientRect();
        const tooltipRect = globalTooltip.getBoundingClientRect();
        const margin = 10;

        let top = targetRect.top - tooltipRect.height - margin;
        let left = targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2);

        // Adjust position to stay within viewport
        if (left < margin) left = margin;
        if (left + tooltipRect.width > window.innerWidth - margin) {
            left = window.innerWidth - tooltipRect.width - margin;
        }
        if (top < margin) {
            top = targetRect.bottom + margin;
            globalTooltip.classList.add('tooltip-bottom-arrow');
        } else {
            globalTooltip.classList.remove('tooltip-bottom-arrow');
        }

        globalTooltip.style.top = `${top}px`;
        globalTooltip.style.left = `${left}px`;
    }

    function hideTooltip() {
        const globalTooltip = document.getElementById(SCRIPT_PREFIX + 'global-tooltip');
        if (!globalTooltip) return;

        tooltipTimeout = setTimeout(() => {
            globalTooltip.style.opacity = '0';
            // Use transitionend to set visibility to hidden after fade out
            globalTooltip.addEventListener('transitionend', () => {
                globalTooltip.style.visibility = 'hidden';
            }, { once: true });
        }, 200);
    }

    /**
     * Adds script credits to the page footer.
     */
    function addCredits() {
        const footerDiv =
        document.querySelector('.footer-2026-bottom-inner') ||
        document.querySelector('.footer-bottom');
        if (!footerDiv) return;

        if (footerDiv.querySelector('.iq-tweaks-credits')) return; // already added

        const p = document.createElement('p');
        p.textContent = `IQ🟣Tweaks ${VERSION_NUMBER} · by mini · Hop On LLC - Original idea by 🎸 · WTFPL license, 2026.`;
        p.className = 'mb-0 iq-tweaks-credits';
        footerDiv.appendChild(p);

        let c = 0;

        p.onclick = e => {

            if (!currentSettings.enableExperimentalFeatures.value || !(e.altKey && e.ctrlKey))
                return c = 0;

            if (++c !== 5 || p.querySelector('.iq-meta'))
                return;

            p.insertAdjacentHTML(
                'beforeend',
                `<span class="iq-meta"> • ${
                    String.fromCharCode(
                        109,97,100,101,32,
                        119,105,116,104,32,
                        108,111,118,101,32,
                        98,121,32,
                        67,121,110,116,104,105,97
                    )
                } ${String.fromCodePoint(129655,32,127987,65039,8205,9895,65039)}</span>`
            );

        };
    }

    /**
     * Toggles keyboard shortcut features for product pages.
     * S → Specificaties tab, A → Informatie tab, W → parent category breadcrumb.
     * Z+click → select clicked filter and all options below it in the same group.
     * Enter → submit the filter form ("Filters toepassen").
     *
     * When enabled, injects "(S)" and "(A)" hints into the tab labels so the shortcuts
     * are discoverable. Removed again when the feature is disabled.
     */
    function keyboardShortcuts() {
        const isEnabled = currentSettings.enableKeyboardShortcuts.value;
        const ACTIVE_ATTR = 'data-iq-tweaks-keyboard-active';
        const HINT_CLASS = 'iq-tweaks-shortcut-hint';

        // Always clean up existing hints first so toggling off removes them cleanly.
        document.querySelectorAll(`.${HINT_CLASS}`).forEach(el => el.remove());

        if (!isEnabled) {
            document.body.removeAttribute(ACTIVE_ATTR);
            return;
        }

        // Inject shortcut hints into tab labels.
        const specsTab = document.querySelector('a[data-bs-target="#tab_specs"]');
        if (specsTab) {
            const hint = document.createElement('span');
            hint.className = HINT_CLASS;
            hint.textContent = ' (S)';
            const visibleSpan = specsTab.querySelector('.d-none.d-sm-block') || specsTab;
            visibleSpan.appendChild(hint);
        }

        const tabs = document.querySelectorAll('a[data-bs-toggle="tab"], a[data-bs-toggle="pill"]');
        const infoTab = [...tabs].find(t =>
        t.textContent.trim().toLowerCase().includes('informatie') &&
        !t.querySelector(`.${HINT_CLASS}`)
        );
        if (infoTab) {
            const hint = document.createElement('span');
            hint.className = HINT_CLASS;
            hint.textContent = ' (A)';
            const visibleSpan = infoTab.querySelector('.d-none.d-sm-block') || infoTab;
            visibleSpan.appendChild(hint);
        }

        if (document.body.hasAttribute(ACTIVE_ATTR)) return;
        document.body.setAttribute(ACTIVE_ATTR, '1');

        document.addEventListener('keydown', (e) => {
            if (!currentSettings.enableKeyboardShortcuts.value) return;
            if (e.target.matches('input, textarea, select, [contenteditable]')) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === 's' || e.key === 'S') {
                const tab = document.querySelector('a[data-bs-target="#tab_specs"]');
                if (!tab) return;
                e.preventDefault();
                tab.click();
                tab.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                if (currentSettings.enableSpecsConfetti?.value) spawnSpecsConfetti();
            }

            if (e.key === 'a' || e.key === 'A') {
                const tabs = document.querySelectorAll('a[data-bs-toggle="tab"], a[data-bs-toggle="pill"]');
                const infoTab = [...tabs].find(t => t.textContent.trim().toLowerCase().includes('informatie'));
                if (!infoTab) return;
                e.preventDefault();
                infoTab.click();
                infoTab.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }

            if (e.key === 'w' || e.key === 'W') {
                const crumbLinks = [...document.querySelectorAll('li.breadcrumb-item a[href]')];
                if (crumbLinks.length < 2) return;
                e.preventDefault();
                window.location.href = crumbLinks[crumbLinks.length - 2].href;
            }
        });

        // --- 3. Z+click: select clicked filter AND all below it in the same group ---
        // Finds all label.form-check siblings in the same filter group (article.filter-group),
        // in DOM order (smallest → largest). Checks every checkbox from the clicked one
        // downward, including hidden ones. Does not fire intermediate change/click events
        // so the form doesn't auto-submit on each one.
        let zHeld = false;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'z' || e.key === 'Z') zHeld = true;

            // Enter triggers "Filters toepassen" — but only when the user is NOT
            // typing in an input field, so the search bar still works normally.
            if (e.key === 'Enter' && !e.target.matches('input, textarea, select, [contenteditable]')) {
                const applyBtn = document.getElementById('iq-tweaks-apply-button');
                if (applyBtn) {
                    e.preventDefault();
                    applyBtn.click();
                }
            }
        });
        document.addEventListener('keyup', (e) => {
            if (e.key === 'z' || e.key === 'Z') zHeld = false;
        });

            document.addEventListener('click', (e) => {
                if (!zHeld) return;
                if (!currentSettings.enableKeyboardShortcuts.value) return;

                // Find the checkbox that was clicked (either directly or via its label).
                let checkbox = null;
                if (e.target.matches('input.form-check-input[type="checkbox"]')) {
                    checkbox = e.target;
                } else if (e.target.closest('label.form-check')) {
                    checkbox = e.target.closest('label.form-check')
                    .querySelector('input.form-check-input[type="checkbox"]');
                }
                if (!checkbox) return;

                // Find the enclosing filter group article.
                const article = checkbox.closest('article.filter-group');
                if (!article) return;

                // Get all filter labels in this group, in DOM order (smallest → largest).
                const allLabels = [...article.querySelectorAll('label.form-check')];
                const clickedLabel = checkbox.closest('label.form-check');
                const clickedIndex = allLabels.indexOf(clickedLabel);
                if (clickedIndex === -1) return;

                // Z+click always means "make this the lowest selected point":
                // check the clicked checkbox and everything below it, uncheck everything above.
                // preventDefault stops the browser from toggling the checkbox so we set it ourselves.
                e.preventDefault();

                allLabels.forEach((label, i) => {
                    const cb = label.querySelector('input.form-check-input[type="checkbox"]');
                    if (!cb) return;
                    cb.checked = (i >= clickedIndex);
                });

                // Notify the animation system so the apply button highlights if animation is on.
                const applyBtn = document.getElementById('iq-tweaks-apply-button');
                if (applyBtn) applyBtn.classList.add('needs-refresh');
            }, true); // useCapture so we run before the site's own onclick handler
    }

    /**
     * Staging area for features under development.
     * Toggle this on to gather user feedback before promoting a feature to a permanent setting.
     * Currently empty — no experimental features are active.
     */
    function experimentalFeatures() {
        // const isEnabled = currentSettings.enableExperimentalFeatures.value;
        // if (!isEnabled) return;
        // --- future experimental features go here ---
    }

    /**
     * Rewrites category links sitewide to the canonical URL format (?m=ART&g=N),
     * appending the user's chosen sort and availability defaults if not already present.
     *
     * Handles both link formats:
     *   - Pretty path: /laptops_en_tablets/laptops/c006-h046-g095/
     *   - Canonical:   /?m=art&g=534  (case-insensitive)
     *
     * A MutationObserver ensures dynamically added links are rewritten too.
     * Always active — controlled entirely by the defaultSort and defaultAvailability settings.
     */
    function categoryLinkDefaults() {
        const ACTIVE_ATTR = 'data-iq-tweaks-link-defaults-active';

        // Rewrite all existing category links on the page.
        rewriteCategoryLinks();

        if (document.body.hasAttribute(ACTIVE_ATTR)) return;
        document.body.setAttribute(ACTIVE_ATTR, '1');

        // Watch for new links added dynamically and rewrite those too.
        const observer = new MutationObserver(() => rewriteCategoryLinks());
        observer.observe(document.body, { childList: true, subtree: true });
        document.body._iqTweaksLinkDefaultsObserver = observer;
    }

    /**
     * Finds all <a> elements whose href matches the pretty category URL pattern
     * (e.g. /path/c001-h046-g095/) and rewrites them to the canonical form
     * (?m=ART&g=95) with experimental defaults appended.
     *
     * Already-rewritten links are skipped via a data attribute guard.
     */
    function rewriteCategoryLinks() {
        // Matches paths ending in a segment containing gNNN, e.g. /c006-h046-g095/
        const PRETTY_URL_RE = /\bg(\d+)\b[^/]*\/$/;

        // Clear previous rewrites so updated sort/availability settings are applied.
        document.querySelectorAll('a[data-iq-tweaks-rewritten]').forEach(link => {
            delete link.dataset.iqTweaksRewritten;
        });

        document.querySelectorAll('a[href]').forEach(link => {
            if (link.dataset.iqTweaksRewritten) return;

            const url = new URL(link.href, window.location.origin);
            const urlParams = new URLSearchParams(url.search);

            // Case 1: pretty URL path — e.g. /laptops/c006-h046-g095/
            const prettyMatch = url.pathname.match(PRETTY_URL_RE);
            if (prettyMatch) {
                const groupNumber = parseInt(prettyMatch[1], 10);
                const params = new URLSearchParams();
                params.set('m', 'ART');
                params.set('g', groupNumber);
                applyExperimentalParams(params);
                link.href = `${window.location.origin}/?${params.toString()}`;
                link.dataset.iqTweaksRewritten = '1';
                return;
            }

            // Case 2: canonical URL — e.g. /?m=art&g=534 (case-insensitive m check)
            const mParam = urlParams.get('m');
            const gParam = urlParams.get('g');
            if (mParam && mParam.toLowerCase() === 'art' && gParam) {
                applyExperimentalParams(urlParams);
                link.href = `${url.origin}/?${urlParams.toString()}`;
                link.dataset.iqTweaksRewritten = '1';
            }
        });
    }

    /**
     * Appends experimental default params to the given URLSearchParams if not already present.
     * Reads sort and availability values from currentSettings.
     * Mutates the params object in place.
     * @param {URLSearchParams} params
     * @returns {boolean} true if any params were added
     */
    function applyExperimentalParams(params) {
        let changed = false;

        // Default sort — value is e.g. 'pasc', 'pop', 'pdesc' etc.
        if (!params.has('sort')) {
            const sortValue = currentSettings.defaultSort?.value;
            if (sortValue) {
                params.set('sort', sortValue);
                changed = true;
            }
        }

        // Default availability — value is stored as 'ss0', 'ss1', 'ss2';
        // strip the 'ss' prefix to get the actual param value.
        if (!params.has('ss')) {
            const ssRaw = currentSettings.defaultAvailability?.value;
            if (ssRaw) {
                const ssValue = ssRaw.replace('ss', '');
                params.set('ss', ssValue);
                changed = true;
            }
        }

        return changed;
    }

    // --- Easter Egg helpers ---

    /** Spawns emoji particles bursting outward from a point on screen. */
    function spawnConfetti(x, y, emojis, count = 10) {
        for (let i = 0; i < count; i++) {
            const el = document.createElement('span');
            el.className = 'iq-tweaks-confetti-emoji';
            el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            el.style.left = `${x + (Math.random() - 0.5) * 120}px`;
            el.style.top  = `${y + (Math.random() - 0.5) * 40}px`;
            document.body.appendChild(el);
            el.addEventListener('animationend', () => el.remove());
        }
    }

    /** Spawns 🤓 confetti from the centre of the Specificaties tab button. */
    function spawnSpecsConfetti() {
        if (!currentSettings.enableSpecsConfetti.value) return;
        const tab = document.querySelector('a[data-bs-target="#tab_specs"]');
        if (!tab) return;
        const rect = tab.getBoundingClientRect();
        spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, ['🤓'], 4);
    }

    /**
     * Attaches or detaches the specs-tab confetti listener.
     */
    function specsConfetti() {
        const isEnabled = currentSettings.enableSpecsConfetti.value;
        const ATTR = 'data-iq-tweaks-specs-confetti';

        if (!isEnabled) {
            // Remove the listener flag so it re-attaches if re-enabled.
            document.querySelectorAll(`a[data-bs-target="#tab_specs"]`).forEach(tab => {
                tab.removeAttribute(ATTR);
                tab.removeEventListener('click', spawnSpecsConfetti);
            });
            return;
        }

        document.querySelectorAll(`a[data-bs-target="#tab_specs"]`).forEach(tab => {
            if (tab.hasAttribute(ATTR)) return; // already attached
            tab.setAttribute(ATTR, '1');
            tab.addEventListener('click', spawnSpecsConfetti);
        });
    }

    /**
     * Toggles all fun/easter-egg features.
     */
    function funFeatures() {
        const isEnabled = currentSettings.enableFunFeatures.value;

        // Use a single attribute on <body> to namespace all fun-feature listeners,
        // so we can cleanly remove them when the feature is toggled off.
        const ACTIVE_ATTR = 'data-iq-tweaks-fun-active';

        if (!isEnabled) {
            document.body.removeAttribute(ACTIVE_ATTR);
            // Disconnect basket observer if one was stored from a previous activation.
            document.body._iqTweaksBasketObserver?.disconnect();
            delete document.body._iqTweaksBasketObserver;
            // Remove phantom pixel if present.
            document.getElementById('iq-tweaks-phantom-pixel')?.remove();
            // Remove dev-click marker from bug report text paragraph.
            const bugText = document.getElementById(SCRIPT_PREFIX + 'bug-report-text');
            if (bugText) {
                delete bugText.dataset.iqTweaksDevListening;
                bugText.style.cursor = '';
            }
            // Remove dev-click marker and version span (restore credits to plain text).
            const creditsEl = document.querySelector('.iq-tweaks-credits');
            if (creditsEl) {
                delete creditsEl.dataset.iqTweaksDevListening;
                const badge = creditsEl.querySelector('#iq-tweaks-version-badge');
                if (badge) {
                    badge.replaceWith(document.createTextNode(badge.textContent));
                }
                creditsEl.normalize();
            }
            return;
        }

        // Guard against double-registering if applyAllFeatures is called again.
        if (document.body.hasAttribute(ACTIVE_ATTR)) return;
        document.body.setAttribute(ACTIVE_ATTR, '1');

        // --- 2. Konami code easter egg ---
        const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
        let konamiProgress = 0;
        document.addEventListener('keydown', (e) => {
            if (!currentSettings.enableFunFeatures.value) return;
            // Don't intercept keypresses while the user is typing in a field.
            if (e.target.matches('input, textarea, select, [contenteditable]')) return;
            if (e.key === KONAMI[konamiProgress]) {
                konamiProgress++;
                if (konamiProgress === KONAMI.length) {
                    konamiProgress = 0;
                    const msg = document.createElement('div');
                    msg.id = 'iq-tweaks-konami-msg';
                    msg.innerHTML = '🎮 Cheats ingeschakeld!<br><small style="opacity:0.7">...maar er zijn geen cheats.</small>';
                    document.body.appendChild(msg);
                    msg.addEventListener('animationend', () => msg.remove());
                }
            } else {
                konamiProgress = e.key === KONAMI[0] ? 1 : 0;
            }
        });

        // --- 5. Phantom pixel (when breadcrumb contains g=082) ---
        // Checks the breadcrumb links on the current page rather than the URL bar,
        // because the page URL itself won't contain the ?m=art&g=082 parameter.
        const hasG082 = !!document.querySelector('li.breadcrumb-item a[href*="g=082"]');
        if (hasG082) {
            if (!document.getElementById('iq-tweaks-phantom-pixel')) {
                const pixel = document.createElement('div');
                pixel.id = 'iq-tweaks-phantom-pixel';
                pixel.style.cssText = [
                    'width: 2px', 'height: 2px', 'background-color: #000',
                    'position: fixed', 'top: 40%', 'left: 50%',
                    'transform: translateX(-50%)', 'z-index: 999999',
 'pointer-events: none',
                ].join('; ');
                document.body.appendChild(pixel);
            }
        }

        // --- 6. Bug report text secret: click 5× quickly to flash all panel toggles ---
        // On the paragraph above the copy button, not the button itself (which has its own feedback).
        const bugText = document.getElementById(SCRIPT_PREFIX + 'bug-report-text');
        if (bugText && !bugText.dataset.iqTweaksDevListening) {
            bugText.dataset.iqTweaksDevListening = '1';
            bugText.style.cursor = 'default';
            let devClicks = 0;
            let devClickTimer = null;
            bugText.addEventListener('click', () => {
                if (!currentSettings.enableFunFeatures.value) return;
                devClicks++;
                clearTimeout(devClickTimer);
                devClickTimer = setTimeout(() => { devClicks = 0; }, 2000);
                if (devClicks >= 5) {
                    devClicks = 0;
                    clearTimeout(devClickTimer);
                    // Open the control panel if it isn't already open.
                    const panel = document.getElementById(SCRIPT_PREFIX + 'control-panel');
                    const toggleBtn = document.getElementById(SCRIPT_PREFIX + 'control-panel-toggle');
                    if (panel && !panel.classList.contains('show')) {
                        panel.classList.add('show');
                        toggleBtn?.classList.add('open');
                    }
                    // Rainbow wave: each slider gets a hue evenly spaced across the spectrum.
                    const sliders = document.querySelectorAll(`.${SCRIPT_PREFIX}slider`);
                    const total = sliders.length;
                    sliders.forEach((slider, i) => {
                        const hue = Math.round((i / total) * 360);
                        setTimeout(() => {
                            slider.style.transition = 'background-color 0.15s';
                            slider.style.backgroundColor = `hsl(${hue}, 90%, 55%)`;
                            setTimeout(() => { slider.style.backgroundColor = ''; }, 400);
                        }, i * 80);
                    });
                    const totalDelay = sliders.length * 80 + 250;
                    setTimeout(() => showTemporaryMessage('🎉 Je bent nu een developer, gefeliciteerd! Dit doet niks.'), totalDelay);
                }
            });
        }
        // Instead of a toast, replaces the basket count number with "nice" when it hits 69.
        const basketCountEl = document.querySelector('.basket_count');
        if (basketCountEl) {
            const checkBasket69 = (count) => {
                if (count === '69') {
                    basketCountEl.dataset.iqTweaksOriginal69 = count;
                    basketCountEl.textContent = 'nice';
                } else if (basketCountEl.dataset.iqTweaksOriginal69 && count !== 'nice') {
                    // Count changed away from 69, restore normal behavior
                    delete basketCountEl.dataset.iqTweaksOriginal69;
                }
            };
            checkBasket69(basketCountEl.textContent.trim());
            const basketObserver = new MutationObserver(() => {
                if (!currentSettings.enableFunFeatures.value) return;
                checkBasket69(basketCountEl.textContent.trim());
            });
            basketObserver.observe(basketCountEl, { childList: true, characterData: true, subtree: true });
            document.body._iqTweaksBasketObserver = basketObserver;
        }
    }

    /**
     * Adds or removes the product information extraction and display feature to the page.
     * This function can be called externally by other Tampermonkey scripts.
     *
     * @param {boolean} enable - If `true`, the feature will attempt to add the content.
     * If `false`, the feature will attempt to remove any existing content added by this feature.
     */
    function addAITestFeature(enable) {
        // --- Common check for existing feature elements ---
        const existingAITestDd = Array.from(document.querySelectorAll('dd.col-lg-4.col-5.text-end.border-bottom'))
        .find(dd => dd.querySelector('#iq-tweaks-ai-test-copy-button'));
        const existingAITestDt = existingAITestDd ? existingAITestDd.nextElementSibling : null;

        if (!enable) {
            if (existingAITestDd && existingAITestDt && existingAITestDt.tagName.toLowerCase() === 'dt') {
                existingAITestDd.remove();
                existingAITestDt.remove();
            }
            return;
        }

        if (existingAITestDd) return;

        let AITestInfoParts = []; // Use an array to manage parts for easier joining
        let lastDtElement = null; // To keep track of the last <dt> element found for insertion

        // --- Helper function to find and extract text ---
        // Iterates through all potential elements and extracts the text from the following <dt>.
        const extractInfo = (label) => {
            const ddElement = Array.from(document.querySelectorAll('dd.col-lg-4.col-5.text-end.border-bottom'))
            .find(dd => dd.textContent.trim() === label);

            if (ddElement) {
                const dtElement = ddElement.nextElementSibling;
                // Ensure the next sibling is indeed a <dt> tag.
                if (dtElement && dtElement.tagName.toLowerCase() === 'dt') {
                    return dtElement;
                }
            }
            return null;
        };

        // --- Extracting Artikelnummer (6 digits only, ignoring any trailing location code) ---
        const artikelnummerDT = extractInfo('Artikelnummer');
        if (artikelnummerDT) {
            const match = artikelnummerDT.textContent.match(/\d{6}/);
            if (match) AITestInfoParts.push(match[0]);
            lastDtElement = artikelnummerDT;
        }

        let vendorName = null;
        // --- Extracting Vendor Name from img alt text ---
        const vendorLogoImg = document.querySelector('img.vendor-logo.float-end');
        if (vendorLogoImg && vendorLogoImg.alt) {
            // Regex to extract text after "over " and before the final "."
            const match = vendorLogoImg.alt.match(/over\s([^.]+)\./);
            if (match && match[1]) {
                vendorName = match[1].trim();
            }
        }

        // --- Extracting Fabrikantcode ---
        const fabrikantcodeDT = extractInfo('Fabrikantcode');

        // Combine vendorName and fabrikantcode with a space, if both exist
        if (vendorName && fabrikantcodeDT) {
            AITestInfoParts.push(`${vendorName} ${fabrikantcodeDT.textContent.trim()}`);
            lastDtElement = fabrikantcodeDT; // fabrikantcodeDT is the last original element found here
        } else if (vendorName) { // Only vendor name found
            AITestInfoParts.push(vendorName);
            // No DT element associated with vendorName directly for insertion tracking,
            // so lastDtElement remains whatever it was before (e.g., artikelnummerDT)
        } else if (fabrikantcodeDT) { // Only fabrikantcode found
            AITestInfoParts.push(fabrikantcodeDT.textContent.trim());
            lastDtElement = fabrikantcodeDT;
        }


        // --- Extracting EAN Code ---
        const eanCodeDT = extractInfo('EAN Code');
        if (eanCodeDT) {
            AITestInfoParts.push(eanCodeDT.textContent.trim());
            lastDtElement = eanCodeDT; // EAN Code DT will be the definitive lastDtElement for insertion
        }

        // Join all collected parts with ", "
        const AITestInfo = AITestInfoParts.join(', ');

        // --- Insert new elements if information was found and a lastDtElement exists ---
        // Ensure AITestInfo is not empty to avoid adding an empty field.
        if (AITestInfo.trim() !== '' && lastDtElement) {
            // The <dd> becomes the copy button itself, sitting naturally in the right-aligned label column.
            const newDd = document.createElement('dd');
            newDd.className = 'col-lg-4 col-5 text-end border-bottom';

            const copyButton = document.createElement('button');
            copyButton.className = 'btn btn-light btn-sm';
            copyButton.id = 'iq-tweaks-ai-test-copy-button';
            copyButton.textContent = 'Copy info';
            newDd.appendChild(copyButton);

            // The <dt> holds only the info text span, with no button to push it onto a second line.
            const newDt = document.createElement('dt');
            newDt.className = 'col-lg-8 col-7 border-bottom';

            const spanElement = document.createElement('span');
            spanElement.className = 'no-tel';
            spanElement.textContent = AITestInfo;
            newDt.appendChild(spanElement);

            lastDtElement.after(newDd);
            newDd.after(newDt);

            copyButton.addEventListener('click', () => {
                navigator.clipboard.writeText(spanElement.textContent).then(() => {
                    showTemporaryMessage('Gekopieerd naar klembord!');
                }).catch(err => {
                    console.error('Failed to copy text: ', err);
                    showTemporaryMessage('Kopiëren mislukt.');
                });
            });
        }
        // else: no usable product info found on this page — feature silently skipped.
    }

    function replaceFavicon() {
        const CUSTOM_FAVICON =
        'https://raw.githubusercontent.com/miniGiovanni/IQ--Tweaks/main/favicon.ico';

                    document.querySelectorAll('link[rel*="icon"]').forEach(el => el.remove());

                    const link = document.createElement('link');
                    link.rel = 'icon';
                    link.type = 'image/x-icon';
                    link.href = CUSTOM_FAVICON;

                    document.head.appendChild(link);
    }

    /**
     * Adds the attribute name to each attribute in the filter panel
     * @param {boolean} enable - If true, the attribute names are added to the target tags.
     * If false, any previously added attribute names are removed.
     */
    function toggleAttributeNameDisplay(enable) {
        const filterArticles = document.querySelectorAll('article.filter-group');
        if (filterArticles.length === 0) return;

        filterArticles.forEach(article => {
            const checkbox = article.querySelector('input.form-check-input[type="checkbox"]');
            const targetElement = article.querySelector('h6') || article.querySelector('p.h6');
            if (!checkbox || !targetElement) return;

            const existingSpan = targetElement.querySelector('.iq-tweaks-attribute-name');

            if (!enable) {
                existingSpan?.remove();
                return;
            }

            if (existingSpan) return;

            const span = document.createElement('span');
            span.classList.add('iq-tweaks-attribute-name');
            span.textContent = ` (${checkbox.name.replace(/^at/i, '')})`;

            const firstITag = targetElement.querySelector('i');
            firstITag ? targetElement.insertBefore(span, firstITag) : targetElement.appendChild(span);
        });
    }


    ///     --- BEGIN SLIDER ---    ///
    /**
     * Adds a slider to some attributes, to more easily select multiple values
     * (i.e. selecting 144Hz, 165Hz, 240Hz, etc.).
     */
    function sliderFilters() {

        if (!currentSettings.enableSliderFilters.value) {
            removeSliderFilters();
            return;
        }

        SLIDER_FILTERS.forEach(createSliderFilter);
    }

    function createSliderFilter(filterId) {
        const firstCheckbox =
        document.querySelector(
            `input[name="at${filterId}"]`
        );

        if (!firstCheckbox) {
            return;
        }

        const article =
        firstCheckbox.closest(
            'article.filter-group'
        );

        if (!article) {
            return;
        }

        const cardBody =
        article.querySelector('.card-body.pe-3');

        if (cardBody) {
            cardBody.style.paddingTop = '0px';
        }

        if (
            article.querySelector('.iq-slider-filter')
        ) {
            return;
        }

        const values = [
            ...article.querySelectorAll(
                `input[name="at${filterId}"]`
            )
        ]
        .map(cb => {

            const text =
            cb.closest('label')
            ?.querySelector('.form-check-label')
            ?.textContent
            ?.trim();

            const value =
            parseFloat(text);

            const unit =
            text.replace(
                /^[\d., ]+/,
                ''
            ).trim();

            if (Number.isNaN(value)) {
                return null;
            }

            const count =
            parseInt(
                cb.closest('label')
                ?.querySelector('.badge')
                ?.textContent?.trim() || '0',
                     10
            );

            return {
                value,
                unit,
                count,
                checkbox: cb
            };

        })
        .filter(Boolean)
        .sort((a, b) => a.value - b.value);

        if (values.length < 2) {
            return;
        }

        const selectedValues =
            values
            .filter(entry =>
            entry.checkbox.checked
            )
            .map(entry =>
            entry.value
            );

        const startMin =
            selectedValues.length
            ? values.findIndex(
                v => v.value ===
                Math.min(...selectedValues)
            )
            : 0;

        const startMax =
            selectedValues.length
            ? values.findIndex(
                v => v.value ===
                Math.max(...selectedValues)
            )
            : values.length - 1;

        const container =
        document.createElement('div');

        container.className =
        'iq-slider-filter mb-3';

        container.innerHTML = `

                <div class="iq-slider-values">

                <span class="iq-slider-min-label">
                ${values[startMin].value} ${values[startMin].unit}
                </span>

                <span class="iq-slider-count-wrapper">
                <span class="iq-slider-count">
                Alle producten
                </span>

                <span
                class="iq-slider-clear"
                style="display:none;"
                >
                ✕
                </span>
                </span>

                <span class="iq-slider-max-label">
                ${values[startMax].value} ${values[startMax].unit}
                </span>

                </div>

                <div class="iq-slider-range"></div>

                <div class="iq-slider-marks"></div>
                `;

                const marks =
                container.querySelector(
                    '.iq-slider-marks'
                );

                marks.innerHTML =
                values.map(v => {

                    const opacity =
                    Math.min(
                        1,
                        v.count / 20
                    );

                    return `
                    <span
                    class="iq-slider-mark"
                    style="opacity:${opacity}"
                    ></span>
                    `;

                }).join('');

            article
            .querySelector('.card-body')
            ?.prepend(container);

            const slider =
            container.querySelector(
                '.iq-slider-range'
            );

            const minLabel =
            container.querySelector(
                '.iq-slider-min-label'
            );

            const maxLabel =
            container.querySelector(
                '.iq-slider-max-label'
            );
            const countLabel =
            container.querySelector(
                '.iq-slider-count'
            );

            const clearButton =
            container.querySelector(
                '.iq-slider-clear'
            );

            let armed =
            selectedValues.length > 0;
            let clearingSelection = false;

            noUiSlider.create(slider, {
                start: [startMin, startMax],
                step: 0.01,
                connect: true,

                tooltips: [
                    {
                        to: value => {
                            const idx = Math.round(value);
                            return `${values[idx].value} ${values[idx].unit}`;
                        }
                    },
                    {
                        to: value => {
                            const idx = Math.round(value);
                            return `${values[idx].value} ${values[idx].unit}`;
                        }
                    }
                ],

                range: {
                    min: 0,
                    max: values.length - 1
                }
            });

            slider.noUiSlider.on('start', () => {
                slider.classList.add('iq-slider-dragging');
            });

            slider.noUiSlider.on(
                'start',
                () => {
                    armed = true;
                }
            );

            slider.noUiSlider.on('end', (valuesRaw) => {
                slider.classList.remove('iq-slider-dragging');

                slider.noUiSlider.set([
                    Math.round(valuesRaw[0]),
                                      Math.round(valuesRaw[1])
                ]);
            });

            slider.noUiSlider.on(
                'update',
                ([min, max]) => {

                    const minIndex =
                    Math.round(min);

                    const maxIndex =
                    Math.round(max);

                    if (clearingSelection) {
                        return;
                    }

                    const totalProducts =
                    values
                    .filter((_, index) =>
                    index >= minIndex &&
                    index <= maxIndex
                    )
                    .reduce(
                        (sum, item) =>
                        sum + item.count,
                        0
                    );

                    countLabel.textContent =
                    `${totalProducts} producten`;

                    minLabel.textContent =
                    `${values[minIndex].value} ${
                        values[minIndex].unit
                    }`;

                    maxLabel.textContent =
                    `${values[maxIndex].value} ${
                        values[maxIndex].unit
                    }`;

                    if (!armed) {
                        countLabel.textContent =
                        'Alle producten';
                        return;
                    }

                    values.forEach(
                        (entry, index) => {

                            entry.checkbox.checked =
                            index >= minIndex &&
                            index <= maxIndex;

                        }
                    );

                    document
                    .getElementById(
                        'iq-tweaks-apply-button'
                    )
                    ?.classList.add(
                        'needs-refresh'
                    );

                    clearButton.style.display =
                    (minIndex === 0 &&
                    maxIndex === values.length - 1)
                    ? 'none'
                    : 'block';
                }
            );

            clearButton.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                clearingSelection = true;

                values.forEach(entry => {
                    entry.checkbox.checked = false;
                });

                armed = false;

                slider.noUiSlider.set([
                    0,
                    values.length - 1
                ]);

                countLabel.textContent = 'Alle producten';

                document
                .getElementById('iq-tweaks-apply-button')
                ?.classList.add('needs-refresh');

                clearButton.style.display = 'none';

                clearingSelection = false;
            });

    }

    function removeSliderFilters() {
        document
        .querySelectorAll('.iq-slider-filter')
        .forEach(el => el.remove());
    }
    ///     --- END SLIDER ---    ///

    function pricePerCapacity() {
        if (!currentSettings.enablePricePerCapacity.value) {
            return;
        }

        const groupId = getCurrentGroupId();

        if (!groupId) {
            return;
        }

        if (!PRICE_PER_CAPACITY_GROUPS.includes(groupId)) {
            return;
        }

        // Productpagina
        const productPriceElement =
            document.querySelector('var.price.h1');

        const productTitleElement =
            document.querySelector('h1');

        if (productPriceElement && productTitleElement) {
            const title =
                productTitleElement.textContent.trim();

            const priceText =
                productPriceElement.textContent.trim();

            const price =
                parsePrice(priceText);

            const capacity =
                extractCapacity(title);

            if (!capacity) {
                return;
            }

            const pricePerGb =
                price / capacity;

            let text =
                `€${pricePerGb.toLocaleString('nl-NL', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })}/GB`;

            if (capacity >= 480) {
                const pricePerTb =
                    price / (capacity / 1000);

                text =
                    `€${Math.round(pricePerTb)}/TB · ${text}`;
            }

            const existing =
                document.querySelector(
                    '.iq-price-per-capacity-product'
                );

            if (existing) {
                existing.remove();
            }

            const info =
                document.createElement('span');

            info.className =
                'iq-price-per-capacity-product';

            info.textContent =
                formatPricePerCapacity(
                    price,
                    capacity
                );

            productPriceElement.insertAdjacentElement(
                'beforebegin',
                info
            );

            console.log({
                pageType: 'product',
                title,
                groupId,
                price,
                capacity,
                pricePerGb
            });

            return;
        }

        // Categoriepagina
        const productCards = document.querySelectorAll(
            '.card-product-grid, .card-product-list'
        );

        productCards.forEach(card => {
            const priceElement =
                card.querySelector('.price');

            if (!priceElement) {
                return;
            }

            const priceText =
                priceElement.textContent.trim();

            const price =
                parsePrice(priceText);

            const title =
                card.querySelector('.title')
                    ?.textContent
                    ?.trim();

            if (!title) {
                return;
            }

            const capacity =
                extractCapacity(title);

            if (!capacity) {
                return;
            }

            const pricePerGb =
                price / capacity;

            let text =
                `€${pricePerGb.toLocaleString('nl-NL', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })}/GB`;

            if (capacity >= 480) {
                const pricePerTb =
                    price / (capacity / 1000);

                text = formatPricePerCapacity(price, capacity);
            }

            const existing =
                card.querySelector(
                    '.iq-price-per-capacity'
                );

            if (existing) {
                existing.remove();
            }

            const info =
                document.createElement('div');

            info.className =
                'iq-price-per-capacity';

            info.textContent =
                formatPricePerCapacity(
                    price,
                    capacity
                );

            priceElement.insertAdjacentElement(
                'beforebegin',
                info
            );

            console.log({
                pageType: 'category',
                title,
                groupId,
                price,
                capacity,
                pricePerGb
            });
        });
    }

    function getCurrentGroupId() {
        const breadcrumbLinks =
            document.querySelectorAll(
                'ol.breadcrumb a[href*="g="]'
            );

        const lastLink =
            [...breadcrumbLinks].at(-1);

        if (!lastLink) {
            return null;
        }

        const match =
            lastLink.href.match(
                /[?&]g=(\d+)/
            );

        return match
            ? Number(match[1])
            : null;
    }

    function extractCapacity(title) {
        const match = title.match(
            /(\d+(?:[.,]\d+)?)\s*(TB|GB)/i
        );

        if (!match) {
            return null;
        }

        let value =
            parseFloat(
                match[1].replace(',', '.')
            );

        if (
            match[2].toUpperCase() === 'TB'
        ) {
            value *= 1000;
        }

        return value;
    }

    function parsePrice(priceText) {
        return Number(
            priceText
                .replace('€', '')
                .replace(/\s/g, '')
                .replace(/\./g, '')
                .replace(',', '.')
        );
    }

    function formatPricePerCapacity(price, capacity) {
        const pricePerGb =
            price / capacity;

        let text =
            `€${pricePerGb.toLocaleString('nl-NL', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}/GB`;

        if (capacity >= 480) {
            const pricePerTb =
                price / (capacity / 1000);

            text =
                `€${Math.round(pricePerTb)}/TB · ${text}`;
        }

        return text;
    }
})();
