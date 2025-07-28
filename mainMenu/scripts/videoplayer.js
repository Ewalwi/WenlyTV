let isPlaying = false;
let videoLoadTimeoutId = null;

document.addEventListener("DOMContentLoaded", () => {
  const videoModal = document.getElementById("videoModal");
  const videoContainer = videoModal.querySelector(".video-container");
  const videoTitle = videoModal.querySelector(".video-title .currentTitle");
  const closeBtn = videoModal.querySelector(".close-modal");
  const videoPlayer = videoModal.querySelector(".video-player");

  function showMorereflixIntro() {
    // Supprime l'ancien introContainer s'il existe
    const oldIntro = document.getElementById("introContainer");
    if (oldIntro) oldIntro.remove();

    // Crée un nouvel introContainer
    const introHTML = `
      <div class="intro-container" id="introContainer">
        <div class="film-grain"></div>
        <div class="background-animation"></div>
        <div class="sound-wave">
          <div class="wave" style="animation-delay: 0s;"></div>
          <div class="wave" style="animation-delay: 0.3s;"></div>
          <div class="wave" style="animation-delay: 0.6s;"></div>
        </div>
        <div class="particles" id="particles"></div>
        <div class="morereflix-logo">MOREREFLIX</div>
        <div class="audio-bars">
          <div class="bar"></div>
          <div class="bar"></div>
          <div class="bar"></div>
          <div class="bar"></div>
          <div class="bar"></div>
        </div>
      </div>
    `;
    videoContainer.insertAdjacentHTML("afterbegin", introHTML);

    // Lance l'animation et le son
    if (typeof startMorereflixIntro === "function") startMorereflixIntro();

    // Supprime l'intro après 5s
    setTimeout(() => {
      const intro = document.getElementById("introContainer");
      if (intro) intro.classList.add("fade-out");
      setTimeout(() => {
        if (intro) intro.remove();
      }, 500);
    }, 5000);
  }

  function openVideoModal({ src, title }) {
    // Affiche l'intro à chaque ouverture
    showMorereflixIntro();

    // Annule le timeout précédent si existant
    if (videoLoadTimeoutId) {
      clearTimeout(videoLoadTimeoutId);
      videoLoadTimeoutId = null;
    }

    // Charge la vidéo après l'intro (5s)
    videoLoadTimeoutId = setTimeout(() => {
      videoPlayer.innerHTML = `
        <iframe 
          src="${src}" 
          class="video-player custom-iframe" 
          frameborder="0" 
          allowfullscreen
          allow="autoplay; encrypted-media"
          style="width:100%;height:100%;border:none;"
        ></iframe>
      `;
      videoTitle.textContent = title;
      videoPlayer.currentTime = 0;
      updateProgress();
      updateVolumeBar(videoPlayer.volume);
      updatePlayPauseIcon();
      videoPlayer.play();
      isPlaying = true;
      videoLoadTimeoutId = null;
    }, 5000);
  }

  document.addEventListener("click", (e) => {
    const card = e.target.closest(".movie-card");
    if (card) {
      videoModal.style.display = "flex";
      openVideoModal({
        src: `https://vidsrc.icu/embed/movie/${card.id}`,
        title: card.querySelector("h3")?.textContent || "Unloaded Video",
      });
    }
  });

  // Fermer le modal
  closeBtn.addEventListener("click", () => {
    videoModal.style.display = "none";
    isPlaying = false;
    videoPlayer.innerHTML = "";
    if (videoLoadTimeoutId) {
      clearTimeout(videoLoadTimeoutId);
      videoLoadTimeoutId = null;
    }
  });

  // Fermer le modal avec Échap
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && videoModal.classList.contains("active")) {
      closeBtn.click();
    }
  });
});
