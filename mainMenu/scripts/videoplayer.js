function showIntroAnimation(onComplete) {
    const introContainer = document.createElement('div');
    introContainer.className = 'intro-animation-container';
    
    let filmStripHTML = '<div class="film-strip-inner">';
    for (let i = 0; i < 10; i++) {
        filmStripHTML += `<div class="strip" style="animation-duration: ${1 + i * 0.1}s;"></div>`;
    }
    filmStripHTML += '</div>';

    introContainer.innerHTML = `
        <div class="animated-background">
            <div class="pulse-gradient"></div>
            <div class="film-strip-effect">${filmStripHTML}</div>
        </div>
        <div class="main-content">
            <div class="logo-wrapper">
                <div class="icon-container">
                    <div class="relative">
                        <i class="fas fa-film film-icon"></i>
                        <div class="radiating-circles"></div>
                    </div>
                </div>
                <div class="title-wrapper">
                    <h1 class="title">WENLY TV</h1>
                </div>
                <div class="subtitle-wrapper">
                    <p class="subtitle">VOTRE EXPÉRIENCE CINÉMA</p>
                </div>
                <div class="loader-bar-wrapper">
                    <div class="loader-bar">
                        <div class="loader-fill"></div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(introContainer);

    const audio = new Audio('../ressources/jingleWenly.mp3');
    audio.volume = 0.75;
    audio.play().catch(e => console.log('Audio play failed:', e));

    const logoWrapper = introContainer.querySelector('.logo-wrapper');
    const filmIcon = introContainer.querySelector('.film-icon');
    const radiatingCircles = introContainer.querySelector('.radiating-circles');
    const titleWrapper = introContainer.querySelector('.title-wrapper');
    const title = introContainer.querySelector('.title');
    const subtitleWrapper = introContainer.querySelector('.subtitle-wrapper');
    const loaderWrapper = introContainer.querySelector('.loader-bar-wrapper');

    setTimeout(() => logoWrapper.classList.add('stage-1'), 1333);
    setTimeout(() => {
        filmIcon.classList.add('stage-2');
        radiatingCircles.innerHTML = '<div class="circle-ping"></div><div class="circle-pulse"></div>';
        titleWrapper.classList.add('stage-2');
    }, 3000);
    setTimeout(() => {
        title.classList.add('stage-3');
        subtitleWrapper.classList.add('stage-3');
    }, 5666);
    setTimeout(() => {
        loaderWrapper.classList.add('stage-3');
    }, 8333);
    setTimeout(() => {
        introContainer.style.transition = 'opacity 0.5s ease-out';
        introContainer.style.opacity = 0;
        setTimeout(() => {
            document.body.removeChild(introContainer);
            if (onComplete) onComplete();
        }, 500);
    }, 10000);
}

document.addEventListener("DOMContentLoaded", () => {
    const videoModal = document.getElementById("videoModal");
    if (!videoModal) return;
    videoModal.requestFullscreen();

    const videoModalTitle = videoModal.querySelector(".video-modal-title-info .video-title");
    const videoModalProviderInfo = videoModal.querySelector(".video-modal-title-info .video-provider-info");
    const closeBtn = videoModal.querySelector(".close-modal");
    const switchProviderBtn = videoModal.querySelector(".switch-provider-btn");
    const loadingSpinner = videoModal.querySelector(".video-modal-spinner");
    const videoPlayerContainer = videoModal.querySelector(".video-player");
    const providerAlert = document.getElementById('providerAlert');
    const providerAlertClose = document.getElementById('providerAlertClose');

    let currentProviders = [];
    let currentProviderIndex = 0;
    let currentItem = {};
    window.currentHlsInstance = null;
    let switchingProviderTimeout = null;

    function switchToNextProvider() {
        // Clear any pending auto-switch to prevent multiple triggers
        if (switchingProviderTimeout) {
            clearTimeout(switchingProviderTimeout);
            switchingProviderTimeout = null;
        }
        switchProvider();
    }

    function playWithIframe(url) {
        loadingSpinner.style.display = "block";
        const iframe = document.createElement("iframe");
        iframe.src = url;
        iframe.className = "video-player custom-iframe";
        iframe.frameBorder = "0";
        iframe.allowFullscreen = true;
        iframe.allow = "autoplay; encrypted-media";
        iframe.style.width = "100%";
        iframe.style.height = "100%";
        iframe.style.border = "none";

        videoPlayerContainer.innerHTML = "";
        videoPlayerContainer.appendChild(iframe);

        iframe.onload = () => {
            loadingSpinner.style.display = "none";
        };
        iframe.onerror = () => {
            console.error("Video provider iframe failed to load:", iframe.src);
            videoModalProviderInfo.textContent = `Erreur Iframe. Essai du prochain...`;
            switchingProviderTimeout = setTimeout(switchToNextProvider, 2000);
        };
    }

    function playStream(url) {
        videoModalProviderInfo.textContent += ' (Lecture direct)';
        loadingSpinner.style.display = "block";
        const video = document.createElement('video');
        video.className = 'video-player';
        video.controls = true;
        video.autoplay = true;
        video.style.width = '100%';
        video.style.height = '100%';
        video.style.backgroundColor = 'black';

        video.addEventListener('error', (e) => {
            console.error('Video Playback Error:', e);
            videoModalProviderInfo.textContent = `Erreur de lecture. Essai du prochain...`;
            switchingProviderTimeout = setTimeout(switchToNextProvider, 2000);
        });

        video.addEventListener('canplay', () => {
             loadingSpinner.style.display = "none";
        });

        if (url.includes('.m3u8') && Hls.isSupported()) {
            console.log("Playing HLS stream with hls.js");
            const hls = new Hls({
                // sensible defaults
                abrMaxInactivityTime: 20, // seconds
                lowLatencyMode: true,
            });
            hls.on(Hls.Events.ERROR, function (event, data) {
                if (data.fatal) {
                    console.error('HLS Fatal Error:', data);
                    videoModalProviderInfo.textContent = `Erreur HLS. Essai du prochain...`;
                    switchingProviderTimeout = setTimeout(switchToNextProvider, 2000);
                }
            });
            hls.loadSource(url);
            hls.attachMedia(video);
            window.currentHlsInstance = hls;
        } else {
            console.log("Playing direct video stream");
            video.src = url;
        }

        videoPlayerContainer.innerHTML = '';
        videoPlayerContainer.appendChild(video);
    }

    async function loadVideoSource(itemId, itemType, season, episode) {
        loadingSpinner.style.display = "block";
        videoPlayerContainer.innerHTML = "";
        // Stop any pending provider switch
        if (switchingProviderTimeout) clearTimeout(switchingProviderTimeout);


        const provider = currentProviders[currentProviderIndex];
        let providerUrl = provider.url;

        if (itemType === 'tv') {
            providerUrl = providerUrl.replace('{id}', itemId).replace('{season}', season).replace('{episode}', episode);
        } else {
            providerUrl = providerUrl.replace('{id}', itemId);
        }

        videoModalProviderInfo.textContent = `Provider: ${provider.name} (Analyse...)`;
        
        try {
            const proxyUrl = `https://cors-anywhere.herokuapp.com/${providerUrl}`;
            const response = await axios.get(proxyUrl, { 
                headers: { 'X-Requested-With': 'XMLHttpRequest' },
                timeout: 15000
            });
            const html = response.data;
            const $ = cheerio.load(html);

            let extractedLinks = [];

            const hubcloudLink = $('iframe[src*="hubcloud.lol"]').attr('src') || $('a[href*="hubcloud.lol"]').attr('href');
            if (hubcloudLink) {
                console.log("Found Hubcloud link:", hubcloudLink);
                videoModalProviderInfo.textContent = `Provider: ${provider.name} (Source: Hubcloud)`;
                extractedLinks = await window.streamExtractors.hubcloudExtracter(hubcloudLink);
            }
            
            if (!extractedLinks || extractedLinks.length === 0) {
                 const gdflixLink = $('iframe[src*="gdflix"]').attr('src') || $('a[href*="gdflix"]').attr('href');
                 if (gdflixLink) {
                    console.log("Found GDFlix link:", gdflixLink);
                    videoModalProviderInfo.textContent = `Provider: ${provider.name} (Source: GDFlix)`;
                    extractedLinks = await window.streamExtractors.gdFlixExtracter(gdflixLink);
                 }
            }

            if (!extractedLinks || extractedLinks.length === 0) {
                 console.log("No specific provider links found, searching for direct video files.");
                 $('a').each((i, el) => {
                    const href = $(el).attr('href');
                    if (href && (href.endsWith('.m3u8') || href.endsWith('.mkv') || href.endsWith('.mp4'))) {
                        extractedLinks.push({ server: 'Direct Link', link: href, type: href.split('.').pop() });
                    }
                });
            }

            if (extractedLinks && extractedLinks.length > 0) {
                console.log("Found stream links:", extractedLinks);
                playStream(extractedLinks[0].link);
            } else {
                console.log("No extractable stream found, falling back to iframe.");
                videoModalProviderInfo.textContent = `Provider: ${provider.name} (Mode Iframe)`;
                playWithIframe(providerUrl);
            }
        } catch (error) {
            console.error("Failed to fetch or extract from provider. Falling back to iframe.", error);
            videoModalProviderInfo.textContent = `Provider: ${provider.name} (Erreur, Mode Iframe)`;
            playWithIframe(providerUrl);
        }
    }


    if (providerAlertClose) {
        providerAlertClose.addEventListener('click', () => {
            if(providerAlert) providerAlert.classList.remove('show');
        });
    }

    window.openVideoModal = function({ id, type, title, season = 1, episode = 1 }) {
        // Track the play event
        if (window.wenlyAnalytics) {
            window.wenlyAnalytics.track('play_video', { id, type, title, season, episode });
        }

        showIntroAnimation(() => {
            try {
                const watchHistory = JSON.parse(localStorage.getItem('wenlyWatchHistory') || '[]');
                const watchRecord = { id, type, title, watchedAt: new Date().toISOString() };
                watchHistory.push(watchRecord);
                localStorage.setItem('wenlyWatchHistory', JSON.stringify(watchHistory));
            } catch (e) {
                console.error("Failed to save watch history:", e);
            }

            currentItem = { id, type, title, season, episode };
            currentProviderIndex = 0;

            const startAt = 0; // startAt is not available in this context, default to 0
            let providers = [];

            if (type === 'tv') {
                providers = [
                    { name: "VidLink", url: `https://vidlink.pro/tv/${id}/${season}/${episode}?player=jw&primaryColor=006fee&secondaryColor=a2a2a2&iconColor=eefdec&autoplay=false&startAt=${startAt || ""}` },
                    { name: "VidLink 2", url: `https://vidlink.pro/tv/${id}/${season}/${episode}?primaryColor=006fee&autoplay=false&startAt=${startAt}` },
                    { name: "VidKing", url: `https://www.vidking.net/embed/tv/${id}/${season}/${episode}?color=006fee&autoplay=false` },
                    { name: "<Embed>", url: `https://embed.su/embed/tv/${id}/${season}/${episode}` },
                    { name: "SuperEmbed", url: `https://multiembed.mov/directstream.php?video_id=${id}&tmdb=1&s=${season}&e=${episode}` },
                    { name: "FilmKu", url: `https://filmku.stream/embed/tv/${id}/${season}/${episode}` },
                    { name: "NontonGo", url: `https://www.nontongo.win/embed/tv/${id}/${season}/${episode}` },
                    { name: "AutoEmbed 1", url: `https://autoembed.co/tv/tmdb/${id}/${season}/${episode}` },
                    { name: "AutoEmbed 2", url: `https://player.autoembed.cc/embed/tv/${id}?s=${season}&e=${episode}` },
                    { name: "2Embed", url: `https://www.2embed.cc/embed/tv/${id}?s=${season}&e=${episode}` },
                    { name: "VidSrc 1", url: `https://vidsrc.xyz/embed/tv/${id}/${season}/${episode}` },
                    { name: "VidSrc 2", url: `https://vidsrc.to/embed/tv/${id}/${season}/${episode}` },
                    { name: "VidSrc 3", url: `https://vidsrc.icu/embed/tv/${id}/${season}/${episode}` },
                    { name: "VidSrc 4", url: `https://vidsrc.cc/v2/embed/tv/${id}/${season}-${episode}` },
                    { name: "VidSrc 5", url: `https://vidsrc.cc/v3/embed/tv/${id}/${season}-${episode}` },
                    { name: "MoviesAPI", url: `https://moviesapi.club/tv/${id}/${season}/${episode}` },
                ];
            } else { // movie
                providers = [
                    { name: "VidLink", url: `https://vidlink.pro/movie/${id}?player=jw&primaryColor=006fee&secondaryColor=a2a2a2&iconColor=eefdec&autoplay=false&startAt=${startAt || ""}` },
                    { name: "VidLink 2", url: `https://vidlink.pro/movie/${id}?primaryColor=006fee&autoplay=false&startAt=${startAt}` },
                    { name: "VidKing", url: `https://www.vidking.net/embed/movie/${id}?color=006fee&autoplay=false` },
                    { name: "<Embed>", url: `https://embed.su/embed/movie/${id}` },
                    { name: "SuperEmbed", url: `https://multiembed.mov/directstream.php?video_id=${id}&tmdb=1` },
                    { name: "FilmKu", url: `https://filmku.stream/embed/${id}` },
                    { name: "NontonGo", url: `https://www.nontongo.win/embed/movie/${id}` },
                    { name: "AutoEmbed 1", url: `https://autoembed.co/movie/tmdb/${id}` },
                    { name: "AutoEmbed 2", url: `https://player.autoembed.cc/embed/movie/${id}` },
                    { name: "2Embed", url: `https://www.2embed.cc/embed/${id}` },
                    { name: "VidSrc 1", url: `https://vidsrc.xyz/embed/movie/${id}` },
                    { name: "VidSrc 2", url: `https://vidsrc.to/embed/movie/${id}` },
                    { name: "VidSrc 3", url: `https://vidsrc.icu/embed/movie/${id}` },
                    { name: "VidSrc 4", url: `https://vidsrc.cc/v2/embed/movie/${id}?autoPlay=false` },
                    { name: "VidSrc 5", url: `https://vidsrc.cc/v3/embed/movie/${id}?autoPlay=false` },
                    { name: "MoviesAPI", url: `https://moviesapi.club/movie/${id}` },
                ];
            }
            
            currentProviders = providers;

            videoModalTitle.textContent = title;
            providerAlert.classList.add('show');
            
            loadVideoSource(id, type, season, episode);

            videoModal.classList.add("active");
        });
    }

    function closeVideoModal() {
        videoModal.classList.remove("active");
        videoPlayerContainer.innerHTML = "";
        if (window.currentHlsInstance) {
            window.currentHlsInstance.destroy();
            window.currentHlsInstance = null;
        }
        if (switchingProviderTimeout) {
            clearTimeout(switchingProviderTimeout);
            switchingProviderTimeout = null;
        }
    }

    function switchProvider() {
        // Don't switch if we are already at the last provider
        if (currentProviderIndex >= currentProviders.length - 1) {
            console.log("Reached end of providers list.");
            videoModalProviderInfo.textContent = `Toutes les sources ont été testées.`;
            return;
        }
        currentProviderIndex++;
        loadVideoSource(currentItem.id, currentItem.type, currentItem.season, currentItem.episode);
    }

    closeBtn.addEventListener("click", closeVideoModal);
    switchProviderBtn.addEventListener("click", switchToNextProvider);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && videoModal.classList.contains("active")) {
            closeVideoModal();
        }
    });
});