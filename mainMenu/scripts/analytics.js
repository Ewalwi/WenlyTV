/**
 * Enhanced Analytics System for WenlyTV
 * - Tracks unique anonymous clients using localStorage.
 * - Custom unskippable modal for user identification.
 * - Captures IP address and detailed device info.
 * - Sends data to a Discord webhook.
 */
(function() {
    const WEBHOOK_URL = "https://discord.com/api/webhooks/1445841426926538917/HWwilD067qJhcsq9ko6a3HkdCi_GS9LgivfTfhPBFN-_kNA9dx64eB7s4qYO7pMYYr5p";
    const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
    let userIP = "Unknown";

    // Inject Custom Styles for the Identity Modal
    const style = document.createElement('style');
    style.textContent = `
        .wenly-identity-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.95); z-index: 99999;
            display: flex; align-items: center; justify-content: center;
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            backdrop-filter: blur(10px);
        }
        .wenly-identity-card {
            background: #141414; padding: 40px; border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            text-align: center; max-width: 400px; width: 90%;
            border: 1px solid #333;
        }
        .wenly-identity-card h2 { color: white; margin-bottom: 20px; font-size: 24px; }
        .wenly-identity-card p { color: #aaa; margin-bottom: 25px; line-height: 1.5; }
        .wenly-identity-input {
            width: 100%; padding: 12px; background: #333; border: 1px solid #444;
            color: white; border-radius: 6px; font-size: 16px; margin-bottom: 20px;
            outline: none; transition: border-color 0.3s;
        }
        .wenly-identity-input:focus { border-color: #e50914; }
        .wenly-identity-btn {
            background: #e50914; color: white; border: none; padding: 12px 30px;
            border-radius: 4px; font-weight: bold; cursor: pointer; width: 100%;
            font-size: 16px; transition: background 0.3s;
        }
        .wenly-identity-btn:hover { background: #b20710; }
        .wenly-identity-btn:disabled { background: #555; cursor: not-allowed; }
    `;
    document.head.appendChild(style);

    /**
     * Fetches the public IP address.
     */
    async function fetchIP() {
        try {
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            userIP = data.ip;
        } catch (e) { console.error("IP Fetch Error:", e); }
    }

    /**
     * Shows the identity modal if name is unknown.
     */
    function ensureUserIdentity() {
        // Try to get name from storage (priority to localStorage)
        let savedName = localStorage.getItem('wenly_user_name') || sessionStorage.getItem('wenly_user_name');
        
        if (savedName && savedName.trim().length >= 2) {
            // Sync to both if found in one
            if (!localStorage.getItem('wenly_user_name')) localStorage.setItem('wenly_user_name', savedName);
            if (!sessionStorage.getItem('wenly_user_name')) sessionStorage.setItem('wenly_user_name', savedName);
            return Promise.resolve(savedName);
        }

        return new Promise((resolve) => {
            if (document.querySelector('.wenly-identity-overlay')) return;

            const overlay = document.createElement('div');
            overlay.className = 'wenly-identity-overlay';
            overlay.innerHTML = `
                <div class="wenly-identity-card">
                    <h2>Qui regarde ?</h2>
                    <p>Entre ton nom ou un pseudo pour accéder à WenlyTV.</p>
                    <input type="text" class="wenly-identity-input" placeholder="Ton nom..." maxlength="20">
                    <button class="wenly-identity-btn" disabled>Continuer</button>
                </div>
            `;
            document.body.appendChild(overlay);

            const input = overlay.querySelector('.wenly-identity-input');
            const btn = overlay.querySelector('.wenly-identity-btn');

            input.focus();

            input.addEventListener('input', () => {
                btn.disabled = input.value.trim().length < 2;
            });

            btn.addEventListener('click', () => {
                const name = input.value.trim();
                if (name.length >= 2) {
                    localStorage.setItem('wenly_user_name', name);
                    sessionStorage.setItem('wenly_user_name', name);
                    overlay.remove();
                    resolve(name);
                    trackEvent('identity_set', { name: name });
                }
            });

            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !btn.disabled) {
                    btn.click();
                }
            });
        });
    }

    /**
     * Generates a v4-like UUID.
     */
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * Gets or creates IDs.
     */
    function getOrSetClientId() {
        let id = localStorage.getItem('wenly_clientID');
        if (!id) { id = generateUUID(); localStorage.setItem('wenly_clientID', id); }
        return id;
    }

    function getOrSetSessionId() {
        const now = Date.now();
        let session = JSON.parse(sessionStorage.getItem('wenly_session') || 'null');
        if (session && (now - session.lastActivity) < SESSION_TIMEOUT_MS) {
            session.lastActivity = now;
            sessionStorage.setItem('wenly_session', JSON.stringify(session));
            return session.id;
        }
        const newSession = { id: generateUUID(), lastActivity: now };
        sessionStorage.setItem('wenly_session', JSON.stringify(newSession));
        return newSession.id;
    }

    /**
     * Tracks an event.
     */
    async function trackEvent(eventName, eventParams = {}) {
        if (userIP === "Unknown") await fetchIP();
        const userName = localStorage.getItem('wenly_user_name') || "Pending...";
        
        const embed = {
            title: `📊 Activité: ${eventName.toUpperCase().replace('_', ' ')}`,
            color: eventName === 'play_video' ? 15105570 : 3447003,
            fields: [
                { name: "👤 Utilisateur", value: `**${userName}**`, inline: true },
                { name: "🌐 IP", value: `\`${userIP}\``, inline: true },
                { name: "📱 Machine", value: `\`${navigator.platform}\` (${window.screen.width}x${window.screen.height})`, inline: true },
                { name: "📍 Page", value: `[${document.title}](${window.location.href})`, inline: false },
            ],
            footer: {
                text: `Wenly Analytics • ID: ${getOrSetClientId().substring(0,8)} • ${new Date().toLocaleString('fr-FR')}`
            }
        };

        if (eventName === 'play_video') {
            embed.fields.push({ 
                name: "🎬 Contenu", 
                value: `**${eventParams.title}** (${eventParams.type})\n${eventParams.type === 'tv' ? `S1 E1` : ''}`, 
                inline: false 
            });
        }
        
        fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: "WenlyTV Tracker",
                avatar_url: "https://i.imgur.com/K3vFpFG.png",
                embeds: [embed]
            })
        }).catch(e => console.error('Webhook Error:', e));
    }

    // --- Main ---
    document.addEventListener('DOMContentLoaded', async () => {
        // Immediate identity check
        const initialName = localStorage.getItem('wenly_user_name');
        if (!initialName || initialName.trim().length < 2) {
            await ensureUserIdentity();
        }
        
        await fetchIP();
        trackEvent('page_view');
        
        // Dynamic listeners for buttons
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-play, .play-btn');
            if (btn) {
                // Tracking can be added here if needed
            }
        });
    });

    window.wenlyAnalytics = { track: trackEvent };
})();
