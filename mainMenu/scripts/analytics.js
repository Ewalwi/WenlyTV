/**
 * Mini Analytics System inspired by Google Analytics Measurement Protocol
 * - Tracks unique anonymous clients using localStorage.
 * - Tracks sessions using sessionStorage with a 30-minute timeout.
 * - Sends event-based data to a webhook.
 */
(function() {
    const WEBHOOK_URL = "https://discord.com/api/webhooks/1445841426926538917/HWwilD067qJhcsq9ko6a3HkdCi_GS9LgivfTfhPBFN-_kNA9dx64eB7s4qYO7pMYYr5p";
    const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

    /**
     * Generates a v4-like UUID.
     * @returns {string} A random UUID.
     */
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * Gets or creates a unique anonymous client ID.
     * @returns {string} The client ID.
     */
    function getOrSetClientId() {
        let clientId = localStorage.getItem('wenly_clientID');
        if (!clientId) {
            clientId = generateUUID();
            localStorage.setItem('wenly_clientID', clientId);
        }
        return clientId;
    }

    /**
     * Gets or creates a session ID, handling timeouts.
     * @returns {string} The session ID.
     */
    function getOrSetSessionId() {
        const now = new Date().getTime();
        let sessionData = JSON.parse(sessionStorage.getItem('wenly_session'));

        if (sessionData && (now - sessionData.lastActivity) < SESSION_TIMEOUT_MS) {
            sessionData.lastActivity = now;
            sessionStorage.setItem('wenly_session', JSON.stringify(sessionData));
            return sessionData.id;
        } else {
            const newSession = {
                id: generateUUID(),
                lastActivity: now
            };
            sessionStorage.setItem('wenly_session', JSON.stringify(newSession));
            return newSession.id;
        }
    }

    /**
     * Tracks an event and sends it to the webhook.
     * @param {string} eventName - The name of the event (e.g., 'page_view').
     * @param {object} [eventParams={}] - Optional parameters for the event.
     */
    function trackEvent(eventName, eventParams = {}) {
        const clientId = getOrSetClientId();
        const sessionId = getOrSetSessionId();

        // Basic anonymous data collection
        const data = {
            client_id: clientId,
            session_id: sessionId,
            user_agent: navigator.userAgent,
            screen_resolution: `${window.screen.width}x${window.screen.height}`,
            language: navigator.language,
            timestamp: new Date().toISOString()
        };

        // Combine default params with event-specific params
        const params = {
            page_location: window.location.href,
            page_title: document.title,
            ...eventParams
        };

        console.log(`Tracking Event: ${eventName}`, params);

        // Prepare Discord embed
        const embed = {
            title: `📥 Event: ${eventName}`,
            color: eventName === 'page_view' ? 3447003 : 5763719, // Blue for page_view, Green for others
            fields: [
                { name: "Page", value: `[${params.page_title}](${params.page_location})`, inline: false },
                { name: "Client ID", value: `\`${clientId}\``, inline: true },
                { name: "Session ID", value: `\`${sessionId}\``, inline: true }
            ],
            footer: {
                text: `Wenly Analytics • ${new Date(data.timestamp).toLocaleString('fr-FR')}`
            }
        };

        // Add optional event params to the embed
        if (Object.keys(eventParams).length > 0) {
            embed.fields.push({ name: "Event Parameters", value: `\`\`\`json\n${JSON.stringify(eventParams, null, 2)}\n\`\`\``, inline: false });
        }
        
        // Send to webhook
        fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: "WenlyTV Analytics",
                avatar_url: "https://i.imgur.com/K3vFpFG.png",
                embeds: [embed]
            })
        }).catch(error => console.error('Analytics Error:', error));
    }

    /**
     * Attaches event listeners to key elements for tracking.
     */
    function attachEventListeners() {
        // Track Hero button clicks
        const heroPlayButton = document.querySelector('.hero .btn-play');
        if (heroPlayButton) {
            heroPlayButton.addEventListener('click', () => {
                trackEvent('engagement', { type: 'click', element_id: 'hero_play_button' });
            });
        }

        const heroInfoButton = document.querySelector('.hero .btn-more-info');
        if (heroInfoButton) {
            heroInfoButton.addEventListener('click', () => {
                trackEvent('engagement', { type: 'click', element_id: 'hero_more_info_button' });
            });
        }

        // Track navigation clicks
        const navLinks = document.querySelectorAll('.nav-primary .nav-item');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const target = e.currentTarget.href.split('/').pop();
                trackEvent('navigation_click', { target: target || 'index.html' });
            });
        });
    }

    // --- Main ---
    document.addEventListener('DOMContentLoaded', () => {
        // Track the initial page view when the DOM is ready
        trackEvent('page_view');
        
        // Attach listeners for other events
        attachEventListeners();
    });

    // Make the trackEvent function globally available if needed for manual tracking
    window.wenlyAnalytics = { track: trackEvent };

})();
