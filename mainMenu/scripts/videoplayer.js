function showIntroAnimation(onComplete) {
    const introContainer = document.createElement('div');
    introContainer.className = 'intro-animation-container';
    
    introContainer.innerHTML = `
        <div class="main-content">
            <div class="logo-wrapper">
                <div class="icon-container">
                    <i class="fas fa-film film-icon"></i>
                </div>
            </div>
            <div class="title-wrapper">
                <h1 class="title">WENLY TV</h1>
            </div>
            <div class="loader-bar-wrapper">
                <div class="loader-bar">
                    <div class="loader-fill"></div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(introContainer);

    const audio = new Audio('../ressources/jingleWenly.mp3');
    audio.volume = 0.75;
    audio.play().catch(e => console.log('Audio play failed:', e));

    const logoWrapper = introContainer.querySelector('.logo-wrapper');
    const titleWrapper = introContainer.querySelector('.title-wrapper');
    const loaderWrapper = introContainer.querySelector('.loader-bar-wrapper');

    // Staggered fade-in animation over 12 seconds
    setTimeout(() => logoWrapper.classList.add('stage-1'), 500);       // Logo appears
    setTimeout(() => titleWrapper.classList.add('stage-2'), 4000);     // Title appears
    setTimeout(() => loaderWrapper.classList.add('stage-3'), 8000);     // Loader appears and starts filling

    setTimeout(() => {
        introContainer.style.transition = 'opacity 0.5s ease-out';
        introContainer.style.opacity = 0;
        setTimeout(() => {
            document.body.removeChild(introContainer);
            if (onComplete) onComplete();
        }, 500);
    }, 12000);
}

document.addEventListener("DOMContentLoaded", () => {
    const videoModal = document.getElementById("videoModal");
    if (!videoModal) return;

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

    function setVideoSource(itemId, itemType, season, episode) {
        const provider = currentProviders[currentProviderIndex];
        let url = provider.url;

        if (itemType === 'tv') {
            url = url.replace('{id}', itemId).replace('{season}', season).replace('{episode}', episode);
        } else {
            url = url.replace('{id}', itemId);
        }
        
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
            console.error("Video provider failed to load:", iframe.src);
            loadingSpinner.style.display = "none";
        };
    }

    if (providerAlertClose) {
        providerAlertClose.addEventListener('click', () => {
            if(providerAlert) providerAlert.classList.remove('show');
        });
    }

    window.openVideoModal = function({ id, type, title, season = 1, episode = 1 }) {
        showIntroAnimation(() => {
            // Add to watch history
            try {
                const watchHistory = JSON.parse(localStorage.getItem('wenlyWatchHistory') || '[]');
                const watchRecord = { id, type, title, watchedAt: new Date().toISOString() };
                watchHistory.push(watchRecord);
                localStorage.setItem('wenlyWatchHistory', JSON.stringify(watchHistory));
            } catch (e) {
                console.error("Failed to save watch history:", e);
            }

            currentItem = { id, type, season, episode };
            currentProviderIndex = 0;
            
            if (type === 'tv') {
                currentProviders = [
                    { name: 'VidSrc.to', url: `https://vidsrc.to/embed/tv/${id}/${season}/${episode}` },
                    { name: 'VidSrc.cc', url: `https://v2.vidsrc.cc/embed/${id}/${season}-${episode}` },
                    { name: 'SuperEmbed', url: `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${season}&e=${episode}` },
                    { name: 'ShowBox', url: `https://showbox.lat/embed/tv/${id}/${season}/${episode}` }
                ];
            } else { // movie
                currentProviders = [
                    { name: 'VidSrc.to', url: `https://vidsrc.to/embed/movie/${id}` },
                    { name: 'VidSrc.cc', url: `https://v2.vidsrc.cc/embed/${id}` },
                    { name: 'SuperEmbed', url: `https://multiembed.mov/?video_id=${id}&tmdb=1` },
                    { name: 'ShowBox', url: `https://showbox.lat/embed/movie/${id}` }
                ];
            }

            videoModalTitle.textContent = title;
            videoModalProviderInfo.textContent = `Provider: ${currentProviders[0].name}`;
            loadingSpinner.style.display = "block";
            videoPlayerContainer.innerHTML = "";
            
            setVideoSource(id, type, season, episode);

            videoModal.classList.add("active");

            if (!sessionStorage.getItem('providerAlertDismissed')) {
                setTimeout(() => {
                    if(providerAlert) providerAlert.classList.add('show');
                    sessionStorage.setItem('providerAlertDismissed', 'true');
                }, 1000);
            }
        });
    }

    function closeVideoModal() {
        videoModal.classList.remove("active");
        videoPlayerContainer.innerHTML = "";
    }

    function switchProvider() {
        currentProviderIndex = (currentProviderIndex + 1) % currentProviders.length;
        const provider = currentProviders[currentProviderIndex];

        videoModalProviderInfo.textContent = `Provider: ${provider.name}`;
        loadingSpinner.style.display = "block";
        
        setVideoSource(currentItem.id, currentItem.type, currentItem.season, currentItem.episode);
    }

    closeBtn.addEventListener("click", closeVideoModal);
    switchProviderBtn.addEventListener("click", switchProvider);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && videoModal.classList.contains("active")) {
            closeVideoModal();
        }
    });
});