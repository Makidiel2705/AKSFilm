// 1. CONFIGURATION: Tự động nhận diện host phù hợp cho cả Localhost, LiveServer & Nginx Proxy
const isDirectPort = window.location.port === '3000';
const isLocalOrigin = window.location.protocol === 'file:' || window.location.port === '5500' || window.location.port === '5501';

// Khi chạy qua Nginx Reverse Proxy (Cổng 80) thì API_BASE = '' (cùng host)
// Khi mở file qua Live Server thì gọi trực tiếp backend 'http://localhost:3000'
const API_BASE = isLocalOrigin ? 'http://localhost:3000' : '';

// 2. STATE MANAGEMENT (Quản lý trạng thái ứng dụng)
const state = {
    activeTab: 'movies',
    movies: {
        page: 1,
        limit: 12,
        genre: '',
        sort: '-imdb.rating',
        search: '',
        isLoading: false,
        items: []
    },
    theaters: {
        page: 1,
        limit: 9,
        city: '',
        isLoading: false,
        items: []
    },
    currentMovieId: null
};

// INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    setupTabNavigation(); // thiết lập chức năng chuyển tab
    setupMovieFilters(); // thiết lập chức năng lọc phim
    setupTheaterFilters(); // thiết lập chức năng lọc rạp
    setupModalEvents(); // thiết lập chức năng modal

    // Tải dữ liệu ban đầu
    loadTop5Movies();
    loadMovies();
});

// TAB NAVIGATION
function setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.nav-tab');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab; // get attribute data-tab
            if (targetTab === state.activeTab) return; // return if active tab is same as target tab

            // change active button when click to other tab-button
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // change content when click to other tab-button
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            const targetPane = document.getElementById(`pane-${targetTab}`);
            if (targetPane) targetPane.classList.add('active');

            state.activeTab = targetTab; // update active tab state

            // load data based on active tab
            if (targetTab === 'theaters' && state.theaters.items.length === 0) { // not GET data when data has already get before
                loadTheaters();
            } else if (targetTab === 'health') {
                loadHealthCheck();
            }
        });
    });

    // Refresh button in Health tab
    const btnRefreshHealth = document.getElementById('btn-refresh-health');
    if (btnRefreshHealth) {
        btnRefreshHealth.addEventListener('click', () => {
            loadHealthCheck(true);
        });
    }

    // Logo click về tab phim
    document.getElementById('brand-logo').addEventListener('click', () => {
        document.getElementById('tab-btn-movies').click();
    });
}

// TOP 5 SPOTLIGHT (HERO BANNER)
async function loadTop5Movies() {
    const slider = document.getElementById('hero-slider');
    try {
        // fetch data
        const res = await fetch(`${API_BASE}/api/v1/movies/top-5-rated`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const topMovies = data.data?.movies || [];

        if (topMovies.length === 0) {
            slider.innerHTML = `<div style="color: var(--text-muted); padding: 12px;">Chưa có dữ liệu phim nổi bật.</div>`;
            return;
        }
        // render top 5 movies
        slider.innerHTML = topMovies.map(movie => `
            <div class="top-movie-mini-card" onclick="openMovieModal('${movie._id}')">
                <img class="top-movie-thumb" 
                     src="${movie.poster || ''}" 
                     alt="${escapeHtml(movie.title)}" 
                     onerror="this.onerror=null; this.src='https://placehold.co/120x168/1e293b/f59e0b?text=Movie';">
                <div class="top-movie-info">
                    <div class="top-movie-title" title="${escapeHtml(movie.title)}">${escapeHtml(movie.title)}</div>
                    <div class="top-movie-rating">
                        <i class="fa-solid fa-star"></i> ${movie.imdb?.rating ? movie.imdb.rating.toFixed(1) : 'N/A'}
                    </div>
                    <div class="top-movie-year">${movie.year || 'N/A'}</div>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.warn('[Top Movies] Lỗi tải top 5 phim:', err);
        slider.innerHTML = `<div style="color: var(--text-muted); font-size: 13px;">Không thể tải Top 5 (Server offline hoặc CORS)</div>`;
    }
}

// MOVIES EXPLORER & FILTERS
function setupMovieFilters() {
    const searchInput = document.getElementById('movie-search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const sortSelect = document.getElementById('movie-sort-select');
    const limitSelect = document.getElementById('movie-limit-select');
    const genrePills = document.querySelectorAll('.genre-pill');
    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');

    // Debounce tìm kiếm
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        btnClearSearch.style.display = val ? 'block' : 'none';

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            state.movies.search = val;
            state.movies.page = 1;
            loadMovies();
        }, 1200);
    });

    // Clear search button
    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        btnClearSearch.style.display = 'none';
        state.movies.search = '';
        state.movies.page = 1;
        loadMovies();
    });

    // Sorting
    sortSelect.addEventListener('change', (e) => {
        state.movies.sort = e.target.value; // get value of 'value' attribute 
        // console.log(e); 
        // console.log(e.target); 
        // console.log(e.target.value); 
        state.movies.page = 1;
        loadMovies();
    });

    // Number of movies per page
    limitSelect.addEventListener('change', (e) => {
        state.movies.limit = parseInt(e.target.value, 10); // convert to int
        state.movies.page = 1;
        loadMovies();
    });

    // Genre sort
    genrePills.forEach(pill => {
        pill.addEventListener('click', () => {
            // change active tab
            genrePills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            // set state genre
            state.movies.genre = pill.dataset.genre || '';
            state.movies.page = 1;
            loadMovies();
        });
    });

    // Prev + Next btn
    btnPrev.addEventListener('click', () => {
        if (state.movies.page > 1) {
            state.movies.page--;
            loadMovies();
        }
    });

    btnNext.addEventListener('click', () => {
        state.movies.page++;
        loadMovies();
    });
}

// load movies by value in states
async function loadMovies() {
    const grid = document.getElementById('movies-grid');
    const pageNumBadge = document.getElementById('current-page-num');
    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');

    state.movies.isLoading = true;
    pageNumBadge.textContent = state.movies.page;
    btnPrev.disabled = state.movies.page <= 1;

    // loading
    grid.innerHTML = Array(state.movies.limit).fill(0).map(() => `
        <div class="card-skeleton" style="height: 380px;"></div>
    `).join('');

    // set param by API URLSearchParams
    const params = new URLSearchParams({
        page: state.movies.page,
        limit: state.movies.limit,
        sort: state.movies.sort
    });

    if (state.movies.genre) {
        params.append('genres', state.movies.genre);
    }

    if (state.movies.search) {
        params.append('title', state.movies.search);
    }
    // console.log(params.toString()); // page=1&limit=12&sort=title&genres=Comedy
    try {
        const res = await fetch(`${API_BASE}/api/v1/movies?${params.toString()}`); //fetch
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        // console.log(data.data?.movies);
        const movies = data.data?.movies || [];
        state.movies.items = movies; // update movie list

        if (movies.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
                    <i class="fa-solid fa-film" style="font-size: 48px; margin-bottom: 16px; opacity: 0.4;"></i>
                    <h3 style="color: var(--text-secondary); margin-bottom: 8px;">Không tìm thấy bộ phim nào</h3>
                    <p>Hãy thử tìm kiếm với từ khóa khác hoặc bỏ chọn bộ lọc thể loại.</p>
                </div>
            `;
            btnNext.disabled = true;
            return;
        }

        // disable next btn
        btnNext.disabled = movies.length < state.movies.limit;

        // Render movies
        grid.innerHTML = movies.map(movie => {
            const rating = movie.imdb.rating; // round value rating
            const genresHtml = (movie.genres || []).slice(0, 3).map(g => `<span class="genre-tag">${escapeHtml(g)}</span>`).join(''); // get first 3 genre

            return `
                <div class="movie-card" onclick="openMovieModal('${movie._id}')">
                    <div class="movie-poster-wrap">
                        ${movie.poster
                    ? `<img class="movie-poster" src="${movie.poster}" alt="${escapeHtml(movie.title)}" loading="lazy" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'poster-fallback\\'><i class=\\'fa-solid fa-film\\'></i><span>Không có poster</span></div>'">`
                    : `<div class="poster-fallback"><i class="fa-solid fa-film"></i><span>Không có poster</span></div>`
                }
                        ${rating ? `<div class="rating-badge"><i class="fa-solid fa-star"></i> ${rating}</div>` : ''}
                        <div class="year-badge">${movie.year || 'N/A'}</div>
                    </div>
                    <div class="movie-card-body">
                        <div class="movie-card-title" title="${escapeHtml(movie.title)}">${escapeHtml(movie.title)}</div>
                        <div class="movie-card-genres">${genresHtml}</div>
                        <div class="movie-card-plot">${escapeHtml(movie.plot || movie.fullplot || 'Chưa có thông tin tóm tắt cốt truyện.')}</div>
                    </div>
                </div>
            `;
        }).join('');

        // scroll to top
        window.scrollTo({ top: document.querySelector('.filter-toolbar').offsetTop - 90, behavior: 'smooth' });

    } catch (err) { // show err
        console.error('[Movies] Lỗi tải phim:', err);
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 48px; color: var(--accent-red);">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 40px; margin-bottom: 12px;"></i>
                <h3>Lỗi kết nối tới Server API!</h3>
                <p style="color: var(--text-muted); font-size: 13px; margin-top: 6px;">Vui lòng kiểm tra xem Backend Express trên cổng 3000 đã được bật chưa.</p>
            </div>
        `;
        showToast('Không thể kết nối tới Backend API!', 'error');
    } finally {
        state.movies.isLoading = false;
    }
}

// MODAL CHI TIẾT PHIM & BÌNH LUẬN (COMMENTS)
function setupModalEvents() {
    const overlay = document.getElementById('movie-modal-overlay');
    const closeBtn = document.getElementById('btn-modal-close');

    // Close modal event
    closeBtn.addEventListener('click', closeMovieModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeMovieModal();
    });

    // key event
    // document.addEventListener('keydown', (e) => {
    //     if (e.key === 'Escape' && overlay.classList.contains('active')) {
    //         closeMovieModal();
    //     }
    // });
}

// open modal movie 
async function openMovieModal(movieId) {
    state.currentMovieId = movieId;
    const overlay = document.getElementById('movie-modal-overlay');
    const bodyContent = document.getElementById('modal-body-content');

    overlay.classList.add('active');
    document.body.style.overflow = 'hidden'; // Block scroll

    bodyContent.innerHTML = `
        <div class="loading-state">
            <i class="fa-solid fa-circle-notch fa-spin"></i> Đang tải thông tin phim và bình luận...
        </div>
    `;

    try {
        // Load movie and cmt
        const [movieRes, commentsRes] = await Promise.all([
            fetch(`${API_BASE}/api/v1/movies/${movieId}`),
            fetch(`${API_BASE}/api/v1/comments/movie/${movieId}`)
        ]);

        if (!movieRes.ok) throw new Error('Không tìm thấy phim');
        // to JS object
        const movieData = await movieRes.json();
        const commentsData = commentsRes.ok ? await commentsRes.json() : { data: { comments: [] } };

        const movie = movieData.data?.movie;
        const comments = commentsData.data?.comments || [];

        renderMovieModalContent(movie, comments);

    } catch (err) {
        console.error('[Modal] Lỗi mở chi tiết phim:', err);
        bodyContent.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--accent-red);">
                <i class="fa-solid fa-circle-xmark" style="font-size: 36px; margin-bottom: 12px;"></i>
                <h3>Không thể tải thông tin bộ phim!</h3>
                <p style="color: var(--text-muted); font-size: 14px;">${err.message}</p>
            </div>
        `;
    }
}

// close movie modal
function closeMovieModal() {
    const overlay = document.getElementById('movie-modal-overlay');
    overlay.classList.remove('active');
    document.body.style.overflow = ''; // allow scroll page
    state.currentMovieId = null;
}

// render movie modal content
function renderMovieModalContent(movie, comments) {
    const bodyContent = document.getElementById('modal-body-content');

    const genresPills = (movie.genres || []).map(g => `<span class="genre-tag">${escapeHtml(g)}</span>`).join('');
    const directors = (movie.directors || []).join(', ') || 'Đang cập nhật';
    const cast = (movie.cast || []).join(', ') || 'Đang cập nhật';
    const awards = movie.awards?.text || 'Chưa ghi nhận giải thưởng';
    const rating = movie.imdb?.rating ? movie.imdb.rating.toFixed(1) : 'Chưa chấm';
    const votes = movie.imdb?.votes ? movie.imdb.votes.toLocaleString() : '0';

    // render content
    bodyContent.innerHTML = `
        <!-- HERO THÔNG TIN PHIM -->
        <div class="modal-movie-hero">
            <img class="modal-poster" 
                 src="${movie.poster || ''}" 
                 alt="${escapeHtml(movie.title)}" 
                 onerror="this.onerror=null; this.src='https://placehold.co/180x260/1e293b/f59e0b?text=Poster';">
            
            <div class="modal-movie-info">
                <h2 class="modal-movie-title">${escapeHtml(movie.title)}</h2>
                
                <div class="modal-meta-row">
                    <span class="badge-imdb"><i class="fa-solid fa-star"></i> ${rating} (${votes} lượt)</span>
                    <span><i class="fa-solid fa-calendar"></i> ${movie.year || 'N/A'}</span>
                    ${movie.runtime ? `<span><i class="fa-solid fa-clock"></i> ${movie.runtime} phút</span>` : ''}
                    <span><i class="fa-solid fa-shield"></i> ${movie.rated || 'UNRATED'}</span>
                </div>

                <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px;">
                    ${genresPills}
                </div>

                <p class="modal-plot">${escapeHtml(movie.fullplot || movie.plot || 'Chưa có tóm tắt chi tiết.')}</p>

                <div class="modal-credits">
                    <div><strong>Đạo diễn:</strong> ${escapeHtml(directors)}</div>
                    <div><strong>Diễn viên:</strong> ${escapeHtml(cast)}</div>
                    <div><strong>Giải thưởng:</strong> <i class="fa-solid fa-trophy text-accent"></i> ${escapeHtml(awards)}</div>
                </div>
            </div>
        </div>

        <!-- PHẦN BÌNH LUẬN (COMMENTS) -->
        <div class="modal-comments-section">
            <h3><i class="fa-solid fa-comments"></i> Bình luận & Đánh giá (${comments.length})</h3>

            <!-- FORM GỬI BÌNH LUẬN MỚI -->
            <form class="comment-form" id="comment-form" onsubmit="handleCommentSubmit(event)">
                <div class="form-row">
                    <input type="text" id="comment-name" class="form-input" placeholder="Tên của bạn *" required>
                    <input type="email" id="comment-email" class="form-input" placeholder="Email của bạn *" required>
                </div>
                <textarea id="comment-text" class="form-textarea" placeholder="Chia sẻ cảm nghĩ về bộ phim này... *" required></textarea>
                <button type="submit" class="btn-submit-comment" id="btn-submit-comment">
                    <i class="fa-solid fa-paper-plane"></i> Gửi bình luận
                </button>
            </form>

            <!-- DANH SÁCH BÌNH LUẬN -->
            <div class="comments-list" id="comments-list-container">
                ${renderCommentsList(comments)}
            </div>
        </div>
    `;
}

// render comment list
function renderCommentsList(comments) {
    if (!comments || comments.length === 0) {
        return `<div class="empty-comments"><i class="fa-regular fa-comment-dots"></i> Chưa có bình luận nào cho phim này. Hãy là người đầu tiên để lại ý kiến!</div>`;
    }

    return comments.map(c => {
        const initials = (c.name || 'User').substring(0, 2).toUpperCase();
        const formattedDate = c.date ? new Date(c.date).toLocaleDateString('vi-VN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Vừa xong';

        return `
            <div class="comment-item">
                <div class="comment-avatar">${escapeHtml(initials)}</div>
                <div class="comment-content">
                    <div class="comment-meta">
                        <span class="comment-author">${escapeHtml(c.name)}</span>
                        <span class="comment-date">${formattedDate}</span>
                    </div>
                    <div class="comment-text">${escapeHtml(c.text)}</div>
                </div>
            </div>
        `;
    }).join('');
}

// handle POST comment
async function handleCommentSubmit(event) {
    event.preventDefault(); // prevent reload page
    if (!state.currentMovieId) return;

    const btnSubmit = document.getElementById('btn-submit-comment');
    const nameInput = document.getElementById('comment-name');
    const emailInput = document.getElementById('comment-email');
    const textInput = document.getElementById('comment-text');

    // remove whitespace
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const text = textInput.value.trim();

    if (!name || !email || !text) {
        showToast('Vui lòng điền đầy đủ thông tin!', 'error');
        return;
    }

    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Đang gửi...`;

    try {
        // POST request
        const res = await fetch(`${API_BASE}/api/v1/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name,
                email,
                text,
                movie_id: state.currentMovieId
            })
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.message || 'Lỗi khi gửi bình luận');
        }

        const resData = await res.json();
        // console.log(resData);
        const newComment = resData.data?.comment || { name, text, date: new Date().toISOString() };

        // Reset form input
        textInput.value = '';

        // Render new comment at top
        const container = document.getElementById('comments-list-container');
        const emptyState = container.querySelector('.empty-comments');
        if (emptyState) emptyState.remove();

        // Make ava by 2 letter of name
        const initials = name.substring(0, 2).toUpperCase();
        // Create new comment HTML
        const newCommentHtml = `
            <div class="comment-item" style="animation: fadeIn 0.4s ease-out; border-color: rgba(245, 158, 11, 0.4);">
                <div class="comment-avatar">${escapeHtml(initials)}</div>
                <div class="comment-content">
                    <div class="comment-meta">
                        <span class="comment-author">${escapeHtml(name)}</span>
                        <span class="comment-date">Vừa xong</span>
                    </div>
                    <div class="comment-text">${escapeHtml(text)}</div>
                </div>
            </div>
        `;
        // Add new comment at top
        container.insertAdjacentHTML('afterbegin', newCommentHtml);

        showToast('Đã gửi bình luận thành công!', 'success');

    } catch (err) {
        console.error('[Comment] Lỗi:', err);
        showToast(err.message || 'Không thể gửi bình luận', 'error');
    } finally {
        // enable Submit again
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Gửi bình luận`;
    }
}

// THEATERS EXPLORER
function setupTheaterFilters() {
    const searchInput = document.getElementById('theater-city-input');
    const searchBtn = document.getElementById('btn-search-theater');
    const btnPrev = document.getElementById('btn-theaters-prev');
    const btnNext = document.getElementById('btn-theaters-next');

    // search theater
    searchBtn.addEventListener('click', () => {
        state.theaters.city = searchInput.value.trim();
        state.theaters.page = 1;
        loadTheaters();
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') searchBtn.click();
    });

    //Next/Prev btn
    btnPrev.addEventListener('click', () => {
        if (state.theaters.page > 1) {
            state.theaters.page--;
            loadTheaters();
        }
    });

    btnNext.addEventListener('click', () => {
        state.theaters.page++;
        loadTheaters();
    });
}

async function loadTheaters() {
    const grid = document.getElementById('theaters-grid');
    const pageNum = document.getElementById('theaters-page-num');
    const btnPrev = document.getElementById('btn-theaters-prev');
    const btnNext = document.getElementById('btn-theaters-next');

    state.theaters.isLoading = true;
    pageNum.textContent = state.theaters.page;
    btnPrev.disabled = state.theaters.page <= 1;

    // show loading tab when loading data
    grid.innerHTML = Array(6).fill(0).map(() => `
        <div class="card-skeleton" style="height: 160px;"></div>
    `).join('');

    // load data and render
    try {
        // create url
        let url = `${API_BASE}/api/v1/theaters?page=${state.theaters.page}&limit=${state.theaters.limit}`;
        //sort city
        if (state.theaters.city) {
            url = `${API_BASE}/api/v1/theaters/city/${encodeURIComponent(state.theaters.city)}`;
        }

        // Fetch data
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`); // throw an error if the response is not ok
        const data = await res.json(); // parse JSON data to JavaScript object
        const theaters = data.data?.theaters || []; // get theaters from response data
        state.theaters.items = theaters; // update state with theaters data

        if (theaters.length === 0) { // if no theaters found, show message "No theaters found"
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 48px; color: var(--text-muted);">
                    <i class="fa-solid fa-map-pin" style="font-size: 36px; margin-bottom: 12px; opacity: 0.4;"></i>
                    <h3>Không tìm thấy cụm rạp nào phù hợp</h3>
                </div>
            `;
            btnNext.disabled = true;
            return;
        }

        // if  this is last page then disable the next button
        btnNext.disabled = theaters.length < state.theaters.limit;

        // render info
        grid.innerHTML = theaters.map(t => {
            const loc = t.location || {}; // 
            const addr = loc.address || {};
            const street = addr.street1 || 'Địa chỉ đang cập nhật';
            const city = addr.city || 'Chưa rõ thành phố';
            const stateCode = addr.state || '';
            const zipcode = addr.zipcode || '';
            const coords = loc.geo?.coordinates ? `[${loc.geo.coordinates.join(', ')}]` : 'N/A';

            return `
                <div class="theater-card">
                    <span class="theater-badge-id">Theater #${t.theaterId || 'N/A'}</span>
                    <div class="theater-city">${escapeHtml(city)}, ${escapeHtml(stateCode)}</div>
                    <div class="theater-address">
                        <i class="fa-solid fa-location-dot" style="color: var(--accent-red); margin-top: 3px;"></i>
                        <span>${escapeHtml(street)} ${zipcode ? `(Zip: ${zipcode})` : ''}</span>
                    </div>
                    <div class="theater-geo">
                        <i class="fa-solid fa-compass"></i> GeoJSON Point: ${coords}
                    </div>
                </div>
            `;
        }).join('');

        // catch err
    } catch (err) {
        console.error('[Theaters] Lỗi:', err);
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--accent-red);">
                <h3>Lỗi kết nối tới endpoint /api/v1/theaters</h3>
            </div>
        `;
    } finally {
        state.theaters.isLoading = false;
    }
}

// DEVOPS SYSTEM HEALTH 
async function loadHealthCheck(isManualRefresh = false) {
    const statusBadge = document.getElementById('health-status-badge');
    const timestampEl = document.getElementById('health-timestamp');
    const dbStatusEl = document.getElementById('health-db-status');
    const dbReadyEl = document.getElementById('health-db-ready');
    const uptimeEl = document.getElementById('health-uptime');
    const nodeVerEl = document.getElementById('health-node-version');
    const nodeEnvEl = document.getElementById('health-node-env');
    const memRss = document.getElementById('mem-rss');
    const memHeapTot = document.getElementById('mem-heap-total');
    const memHeapUsed = document.getElementById('mem-heap-used');
    const memExt = document.getElementById('mem-external');
    const rawBox = document.getElementById('health-raw-json');

    statusBadge.textContent = 'Đang kiểm tra...';

    try {
        const res = await fetch(`${API_BASE}/health`);
        const data = await res.json();

        // 1. Status Badge
        const isUp = data.status === 'UP';
        statusBadge.textContent = data.status || 'UNKNOWN';
        statusBadge.className = `health-value ${isUp ? 'status-up' : 'status-degraded'}`;
        timestampEl.textContent = `Cập nhật: ${new Date(data.timestamp || Date.now()).toLocaleTimeString()}`;

        // 2. Database
        dbStatusEl.textContent = data.database?.status || 'Unknown';
        dbReadyEl.textContent = data.database?.readyState ?? 'N/A';

        // 3. Uptime
        const uptimeSec = data.uptimeSeconds || 0;
        uptimeEl.textContent = formatUptime(uptimeSec);

        // 4. System & Env
        nodeVerEl.textContent = data.system?.nodeVersion || 'Node.js';
        nodeEnvEl.textContent = data.system?.environment || 'DEV';

        // 5. Memory breakdown (MB)
        if (data.system?.memoryUsage) {
            const mem = data.system.memoryUsage;
            memRss.textContent = `${(mem.rss / 1024 / 1024).toFixed(1)} MB`;
            memHeapTot.textContent = `${(mem.heapTotal / 1024 / 1024).toFixed(1)} MB`;
            memHeapUsed.textContent = `${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB`;
            memExt.textContent = `${(mem.external / 1024 / 1024).toFixed(1)} MB`;
        }

        // 6. Raw JSON
        rawBox.textContent = JSON.stringify(data, null, 2);

        if (isManualRefresh) {
            showToast('Đã làm mới thông số sức khỏe hệ thống!', 'success');
        }

    } catch (err) {
        console.error('[Health] Lỗi:', err);
        statusBadge.textContent = 'OFFLINE';
        statusBadge.className = 'health-value status-degraded';
        timestampEl.textContent = 'Không thể kết nối';
        rawBox.textContent = JSON.stringify({ error: err.message, status: 'CANNOT_REACH_BACKEND' }, null, 2);
        showToast('Không thể kết nối tới endpoint /health!', 'error');
    }
}

// UTILITIES
// Format seconds to human-readable string
function formatUptime(seconds) {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const parts = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    parts.push(`${s}s`);
    return parts.join(' ');
}

// Avoid XSS
function escapeHtml(str) {
    if (typeof str !== 'string') return str || '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// show toast mess
function showToast(message, type = 'success') {
    if (typeof Toastify !== 'undefined') {
        Toastify({
            text: message,
            duration: 3000,
            gravity: 'top',
            position: 'right',
            stopOnFocus: true,
            style: {
                background: type === 'success'
                    ? 'linear-gradient(to right, #10b981, #059669)'
                    : 'linear-gradient(to right, #ef4444, #dc2626)',
                borderRadius: '8px',
                fontFamily: 'Inter, sans-serif',
                fontSize: '14px',
                fontWeight: '600',
                boxShadow: '0 8px 20px rgba(0,0,0,0.4)'
            }
        }).showToast();
    } else {
        alert(message);
    }
}
