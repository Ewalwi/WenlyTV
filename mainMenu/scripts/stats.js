// morereflix/mainMenu/scripts/stats.js

document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

    const loadingSpinner = document.getElementById('loading-spinner');
    const statsContent = document.getElementById('stats-content');
    const ctaSection = document.getElementById('cta-section');

    const calculateAndRenderStats = async () => {
        loadingSpinner.style.display = 'flex';
        statsContent.style.display = 'none';

        const favorites = JSON.parse(localStorage.getItem('myList') || '[]');
        const watchHistory = JSON.parse(localStorage.getItem('wenlyWatchHistory') || '[]');
        
        let joinDate = localStorage.getItem('wenly_join_date');
        if (!joinDate) {
            joinDate = new Date().toISOString().split('T')[0];
            localStorage.setItem('wenly_join_date', joinDate);
        }
        
        document.getElementById('join-date').textContent = `Membre depuis le ${new Date(joinDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;

        if (watchHistory.length === 0) {
            loadingSpinner.style.display = 'none';
            statsContent.style.display = 'none';
            ctaSection.style.display = 'block';
            return;
        }
        
        const uniqueFavorites = [...new Set(favorites)];
        const favoriteDetails = await Promise.all(
            uniqueFavorites.map(id => 
                Promise.all([
                    fetch(`${base_url}/movie/${id}?api_key=${api_key}&language=fr-FR`).then(res => res.json()),
                    fetch(`${base_url}/tv/${id}?api_key=${api_key}&language=fr-FR`).then(res => res.json())
                ]).then(([movieRes, tvRes]) => {
                    if (movieRes.success !== false && movieRes.id) return {...movieRes, media_type: 'movie'};
                    if (tvRes.success !== false && tvRes.id) return {...tvRes, media_type: 'tv'};
                    return null;
                }).catch(() => null)
            )
        );

        const validFavorites = favoriteDetails.filter(Boolean);

        // --- REAL CALCULATIONS ---
        const totalWatched = watchHistory.length;
        const totalFavorites = validFavorites.length;
        const moviesCount = validFavorites.filter(item => item.media_type === 'movie').length;
        const seriesCount = validFavorites.filter(item => item.media_type === 'tv').length;
        const totalMinutes = totalWatched * 120; // Estimate 120 min per watched item
        const totalHours = Math.floor(totalMinutes / 60);
        const totalDays = Math.floor(totalHours / 24);
        const avgRating = totalFavorites > 0 ? (validFavorites.reduce((sum, item) => sum + (item.vote_average || 0), 0) / totalFavorites).toFixed(1) : 0;
        
        const genreCounts = {};
        validFavorites.forEach(item => {
            item.genres?.forEach(genre => {
                genreCounts[genre.name] = (genreCounts[genre.name] || 0) + 1;
            });
        });
        const topGenres = Object.entries(genreCounts).sort(([,a],[,b]) => b-a).slice(0, 5);
        
        const yearlyContent = {};
        watchHistory.forEach(item => {
            const year = new Date(item.watchedAt).getFullYear();
            yearlyContent[year] = (yearlyContent[year] || 0) + 1;
        });

        const stats = { totalWatched, totalFavorites, moviesCount, seriesCount, totalHours, totalDays, avgRating, topGenres, topRated };

        renderPage(stats);

        if (loadingSpinner) loadingSpinner.style.display = 'none';
        statsContent.style.display = 'block';
    };

    const renderPage = (stats) => {
        const statsGrid = document.querySelector('.stats-grid');
        statsGrid.innerHTML = `
            <div class="stat-card-sm glass"><h3>Vus</h3><p class="stat-value">${stats.totalWatched}</p><p class="stat-subtitle">Films & Séries</p></div>
            <div class="stat-card-sm glass"><h3>Temps</h3><p class="stat-value">${stats.totalHours}h</p><p class="stat-subtitle">${stats.totalDays} jours cumulés</p></div>
            <div class="stat-card-sm glass"><h3>Favoris</h3><p class="stat-value">${stats.totalFavorites}</p><p class="stat-subtitle">${stats.moviesCount} F • ${stats.seriesCount} S</p></div>
            <div class="stat-card-sm glass"><h3>Goût</h3><p class="stat-value">${stats.avgRating}</p><p class="stat-subtitle">Note moyenne</p></div>
        `;

        const topGenresContainer = document.getElementById('top-genres-container');
        topGenresContainer.innerHTML = stats.topGenres.length > 0 ? stats.topGenres.map(([genre, count], index) => {
            const percentage = (count / stats.topGenres[0][1]) * 100;
            return `
                <div class="progress-item">
                    <div class="progress-info">
                        <div class="flex items-center"><span class="text-red font-bold" style="margin-right: 0.75rem;">0${index + 1}</span><span>${genre}</span></div>
                        <span class="text-secondary">${count} favoris</span>
                    </div>
                    <div class="progress-bar-container"><div class="progress-bar-fill" style="width: ${percentage}%;"></div></div>
                </div>`;
        }).join('') : '<p class="text-secondary">Ajoutez des favoris pour voir vos genres préférés.</p>';
        
        if (stats.topRated.length > 0) {
            document.getElementById('top-rated-section').style.display = 'block';
            const topRatedContainer = document.getElementById('top-rated-container');
            topRatedContainer.innerHTML = stats.topRated.map((item, index) => `
                <a href="${item.media_type === 'tv' ? 'tv-series-details.html' : 'movie-details.html'}?id=${item.id}" class="top-rated-item">
                    <img src="${item.poster_path ? TMDB_POSTER_BASE + item.poster_path : '../ressources/Wenly TV_logo.png'}" alt="${item.title || item.name}" />
                    <div class="movie-card-overlay" style="opacity: 1; background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);">
                        <div class="movie-card-rating">
                            <i class="fas fa-star"></i>
                            <span>${(item.vote_average || 0).toFixed(1)}</span>
                        </div>
                    </div>
                </a>
            `).join('');
        }
        
        const achievements = [
            { title: 'Débutant', req: 10, icon: '🎬', desc: 'Regarder 10 contenus', unlocked: stats.totalWatched >= 10 },
            { title: 'Cinéphile', req: 50, icon: '🍿', desc: 'Regarder 50 contenus', unlocked: stats.totalWatched >= 50 },
            { title: 'Expert', req: 100, icon: '🏆', desc: 'Regarder 100 contenus', unlocked: stats.totalWatched >= 100 },
            { title: 'Collectionneur', req: 20, icon: '❤️', desc: '20 favoris', unlocked: stats.totalFavorites >= 20 },
            { title: 'Marathon', req: 7, icon: '⏰', desc: '7 jours de visionnage', unlocked: stats.totalDays >= 7 },
            { title: 'Addict Séries', req: 5, icon: '📺', desc: '5 séries en favoris', unlocked: stats.seriesCount >= 5 },
        ];
        const achievementsContainer = document.getElementById('achievements-container');
        if (achievementsContainer) {
            achievementsContainer.innerHTML = achievements.map(ach => `
                <div class="achievement-card ${ach.unlocked ? 'unlocked' : ''}">
                    <div class="icon">${ach.icon}</div>
                    <h3>${ach.title}</h3>
                    <p>${ach.desc}</p>
                </div>
            `).join('');
        }
    };

    calculateAndRenderStats();

    // Burger menu functionality
    const burgerMenu = document.querySelector('.burger-menu');
    const navPrimary = document.querySelector('.nav-primary');

    if (burgerMenu && navPrimary) {
        burgerMenu.addEventListener('click', () => {
            navPrimary.classList.toggle('active');
        });
    }
});
