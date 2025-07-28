const api_key = "a52f6108185b562ee1c073ed022fba44";
const api_url = "https://api.themoviedb.org/3/discover/movie?sort_by=popularity.desc&api_key=" + api_key;

const trendsSection = document.querySelector("#trendingContent");

function fetchPopMovies() {
  fetch(api_url)
    .then(response => response.json())
    .then(data => {
      const movies = data.results.slice(0, 10);
      trendsSection.innerHTML = "";
      movies.forEach(movie => {
        const movieCard = document.createElement("div");
        movieCard.classList.add("movie-card");
        movieCard.id = movie.id;
        movieCard.innerHTML = `
          <img src="https://image.tmdb.org/t/p/w500/${movie.poster_path}" alt="${movie.title}">
          <h3>${movie.title}</h3>
          <p>${movie.overview.substring(0, 100)}...</p>
        `;
        trendsSection.appendChild(movieCard);
      });
    })
    .catch(error => console.error(error));
}

fetchPopMovies();