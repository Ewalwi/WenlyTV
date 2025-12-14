// morereflix/mainMenu/scripts/tv-series-details.js

document.addEventListener('DOMContentLoaded', () => {
    const api_key = "a52f6108185b562ee1c073ed022fba44";
    const base_url = "https://api.themoviedb.org/3";
    const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/original';
    const TMDB_POSTER_BASE = 'https://image.tmdb.org/t/p/w500';

    const params = new URLSearchParams(window.location.search);
    const seriesId = params.get('id');

    const loadingSpinner = document.getElementById('loading-spinner');
    const detailsContent = document.getElementById('movie-details-content');

    const backgroundContainer = document.getElementById('background-container');
    const poster = document.getElementById('movie-poster');
    const title = document.getElementById('movie-title');
    const tagline = document.getElementById('movie-tagline');
    const rating = document.getElementById('movie-rating');
    const voteCount = document.getElementById('movie-vote-count');
    const releaseYear = document.getElementById('movie-release-year');
    const seasonsEpisodes = document.getElementById('series-seasons-episodes');
    const genres = document.getElementById('movie-genres');
    const overview = document.getElementById('movie-overview');
    
    const trailerButton = document.getElementById('trailer-button'); // Added
    const favoriteButton = document.getElementById('favorite-button');
    const favoriteIcon = document.getElementById('favorite-icon');
    const favoriteText = document.getElementById('favorite-text');
    
    const seasonSelect = document.getElementById('season-select');
    const episodesList = document.getElementById('episodes-list');

    const backButton = document.getElementById('back-button');

    backButton.addEventListener('click', () => {
        window.history.back();
    });

    let currentSeries = null;

    if (!seriesId) {
        detailsContent.innerHTML = '<p class="text-xl text-secondary" style="text-align: center; width: 100%;">Série non trouvée.</p>';
        loadingSpinner.style.display = 'none';
        detailsContent.style.display = 'block';
        return;
    }

    const fetchSeriesDetails = async () => {
        try {
            const response = await fetch(`${base_url}/tv/${seriesId}?api_key=${api_key}&append_to_response=videos`);
            const series = await response.json();
            currentSeries = series;

            renderSeriesDetails(series);
            checkIfFavorite();
            await fetchSeasonDetails(series.seasons[0].season_number); // Fetch first season by default

            loadingSpinner.style.display = 'none';
            detailsContent.style.display = 'flex';
        } catch (error) {
            console.error('Error fetching series details:', error);
            loadingSpinner.style.display = 'none';
            detailsContent.innerHTML = '<p class="text-xl text-secondary" style="text-align: center; width: 100%;">Erreur lors du chargement des détails.</p>';
            detailsContent.style.display = 'block';
        }
    };
    
    const fetchSeasonDetails = async (seasonNumber) => {
        try {
            const response = await fetch(`${base_url}/tv/${seriesId}/season/${seasonNumber}?api_key=${api_key}`);
            const season = await response.json();
            renderEpisodes(season.episodes);
        } catch (error) {
            console.error(`Error fetching season ${seasonNumber} details:`, error);
            episodesList.innerHTML = '<p class="text-secondary">Impossible de charger les épisodes.</p>';
        }
    };

    const renderSeriesDetails = (series) => {
        document.title = `${series.name} - Wenly TV`;
        backgroundContainer.style.backgroundImage = `url(${TMDB_IMAGE_BASE}${series.backdrop_path})`;
        poster.src = series.poster_path ? `${TMDB_POSTER_BASE}${series.poster_path}` : '../ressources/Wenly TV_logo.png';
        title.textContent = series.name;
        tagline.textContent = series.tagline || '';
        rating.textContent = series.vote_average.toFixed(1);
        voteCount.textContent = `(${series.vote_count} votes)`;
        releaseYear.textContent = new Date(series.first_air_date).getFullYear();
        seasonsEpisodes.textContent = `${series.number_of_seasons} Saisons • ${series.number_of_episodes} Épisodes`;

        genres.innerHTML = '';
        series.genres.forEach(genre => {
            const genreEl = document.createElement('span');
            genreEl.textContent = genre.name;
            genres.appendChild(genreEl);
        });

        overview.textContent = series.overview;

        // Populate season dropdown
        seasonSelect.innerHTML = '';
        series.seasons.forEach(season => {
            if (season.season_number > 0) { // Often season 0 is "Specials"
                const option = document.createElement('option');
                option.value = season.season_number;
                option.textContent = `Saison ${season.season_number}`;
                seasonSelect.appendChild(option);
            }
        });
        
        seasonSelect.addEventListener('change', () => {
            fetchSeasonDetails(seasonSelect.value);
        });

        // Trailer Button
        const trailer = series.videos && series.videos.results.find(vid => vid.type === 'Trailer' && vid.site === 'YouTube');
        if (trailer) {
            trailerButton.style.display = 'inline-block'; // Show button
            trailerButton.addEventListener('click', () => {
                window.open(`https://www.youtube.com/watch?v=${trailer.key}`, '_blank');
            });
        } else {
            trailerButton.style.display = 'none'; // Hide button if no trailer
        }

        favoriteButton.addEventListener('click', toggleFavorite);
    };

    const renderEpisodes = (episodes) => {
        episodesList.innerHTML = '';
        episodes.forEach(episode => {
            const episodeEl = document.createElement('div');
            episodeEl.className = 'episode-item';
            episodeEl.dataset.episodeNumber = episode.episode_number;
            episodeEl.innerHTML = `
                ${episode.still_path ? `<img src="${TMDB_POSTER_BASE}${episode.still_path}" alt="${episode.name}">` : '<div class="w-32 h-20 bg-cinema-dark rounded flex items-center justify-center"><i class="fas fa-image fa-2x text-secondary"></i></div>'}
                <div class="episode-details">
                    <div class="episode-header">
                        <h3>${episode.episode_number}. ${episode.name}</h3>
                        <span class="episode-runtime">${episode.runtime || '-'} min</span>
                    </div>
                    <p class="episode-overview">${episode.overview || 'Pas de description disponible.'}</p>
                </div>
            `;
            episodeEl.addEventListener('click', () => {
                if (typeof window.openVideoModal === 'function') {
                    window.openVideoModal({
                        id: currentSeries.id,
                        type: 'tv',
                        title: `${currentSeries.name} - S${seasonSelect.value} E${episode.episode_number}`,
                        season: seasonSelect.value,
                        episode: episode.episode_number
                    });
                }
            });
            episodesList.appendChild(episodeEl);
        });
    };

    const checkIfFavorite = () => {
        // In morereflix, favorites are just an array of IDs. This needs to be adapted.
        const favorites = JSON.parse(localStorage.getItem('myList') || '[]');
        const isFav = favorites.includes(currentSeries.id);
        updateFavoriteButton(isFav);
    };

    const toggleFavorite = () => {
        let favorites = JSON.parse(localStorage.getItem('myList') || '[]');
        const isFav = favorites.includes(currentSeries.id);
        
        if (isFav) {
            favorites = favorites.filter(id => id !== currentSeries.id);
        } else {
            favorites.push(currentSeries.id);
        }
        
        localStorage.setItem('myList', JSON.stringify(favorites));
        updateFavoriteButton(!isFav);
    };

    const updateFavoriteButton = (isFavorite) => {
        favoriteButton.classList.toggle('is-favorite', isFavorite);
        favoriteIcon.classList.toggle('fas', isFavorite); // solid
        favoriteIcon.classList.toggle('far', !isFavorite); // regular
        favoriteText.textContent = isFavorite ? 'Dans les favoris' : 'Ajouter aux favoris';
    };

    fetchSeriesDetails();
});
